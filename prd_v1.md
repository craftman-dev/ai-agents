Perfect—let’s keep isolation. Below is:

1. the **/shared** spec (schema + prompt + validator contract),
2. the **PRD for the OpenAI-only CLI** (no Anthropic/LangGraph), fully self-contained.

No code—just what your dev needs to implement next.

---

# 1) `/shared` (reusable across all variants)

## 1.1 Files

* `shared/flashcard.schema.json` — authoritative JSON Schema.
* `shared/prompt.txt` — system+user template with {{slots}}.
* `shared/validate.md` — validator contract (what to check, how to report errors).

## 1.2 JSON Schema (authoritative)

```
title: FlashcardDeck
type: object
required: [cards]
properties:
  cards:
    type: array
    minItems: 1
    items:
      type: object
      required: [term, definition, examples]
      additionalProperties: false
      properties:
        term: { type: string, minLength: 1 }
        definition: { type: string, minLength: 1 }
        examples:
          type: array
          minItems: 2
          maxItems: 2
          items: { type: string, minLength: 1 }
additionalProperties: false
```

## 1.3 Prompt (template)

**System (locked):**

```
Output ONLY JSON conforming to the FlashcardDeck schema.
Constraints: exactly 2 examples per card; definitions ≤ 25 words; no duplicate terms; each term must appear in the input text. No prose or markdown.
```

**User (templated):**

```
Level: {{level}} | Count: {{count}}
Create flashcards from the following INPUT TEXT and return only FlashcardDeck JSON.

INPUT TEXT:
{{input_text}}
```

Slots (default values):

* `level`: `B1`
* `count`: `10` (clamp 5–20)

## 1.4 Validator contract (what every variant must pass)

Input to validator:

* `input_text` (string)
* `json_output` (string → parsed to object)

Checks (in order):

1. JSON parseable.
2. JSON Schema pass.
3. Definition length ≤ **25 words** (per card).
4. Exactly **2 examples** per card.
5. **No duplicate** `term` (case-insensitive).
6. **In-text coverage ≥ 70%**: `% of terms` that appear as substrings in `input_text`.

Return shape (conceptual):

```
{ ok: boolean, errors: string[], stats: { totalCards, dupCount, inTextRate } }
```

Standard error codes (emit to stderr in CLI if failing):

* `JSON_PARSE_FAIL`
* `SCHEMA_FAIL`
* `DEFINITION_TOO_LONG`
* `EXAMPLES_COUNT_INVALID`
* `DUPLICATE_TERMS`
* `INTEXT_FAIL_RATE`
* `REPAIR_FAIL` (if post-failure self-repair also fails)

Self-repair policy: **one** re-ask with error messages; if still failing → fail.

---

# 2) PRD — OpenAI CLI (isolated)

## 2.1 Scope

A **single** CLI tool that reads text (stdin or file), calls OpenAI to generate a flashcard deck, validates it against `/shared`, optionally tries **one** self-repair, then:

* prints **JSON only** to stdout on success,
* prints human-readable errors to stderr on failure,
* exits **0** on success, **1** on failure.

Path: `/openai/run-openai` (script entry).

## 2.2 User Stories (CLI UX)

* “As a user, I can run:”

  * `cat article.txt | ./openai/run-openai --level B1 --count 10 > deck.json`
  * `./openai/run-openai -f article.txt --count 8 | jq .`
* I see **only JSON** on stdout when it succeeds.
* If something breaks, I see a clear error on stderr and non-zero exit.

## 2.3 CLI Interface

**Inputs**

* Source: **stdin** or `-f/--file <path>`
* Flags:

  * `--level <A1|A2|B1|B2|C1|C2>` (default `B1`)
  * `--count <int>` (default `10`, **clamp to 5–20**)
  * (optional) `--temp <float>` default `0.2` (clamp 0–0.5)

**Outputs**

* **stdout**: valid FlashcardDeck JSON (no extra text)
* **stderr**: errors (see codes above)
* Exit code: `0` success, `1` failure

## 2.4 Behavior & Rules

* Compose prompt using `/shared/prompt.txt` and slots.
* Enforce **temperature** (default 0.2).
* Ask OpenAI for a JSON-only reply (use response format if available).
* Run `/shared` validator:

  * On failure, assemble a **single repair prompt** that includes the validator error messages and re-ask once.
  * If still failing → emit `REPAIR_FAIL` and exit `1`.

## 2.5 Model & API

* Default model: `gpt-4o-mini` (override via env `MODEL_OPENAI`).
* API key from env: `OPENAI_API_KEY`.
* Timeouts: 30s request timeout; retry network error once (exponential backoff).

## 2.6 Observability (lightweight)

* Measure latency (ms) for the model call.
* If SDK exposes token counts, capture `tokens_in` / `tokens_out`.
* On **stderr**, after success or fail, print a one-line summary:

  ```
  RESULT=OK provider=openai latency_ms=NNNN tokens_in=AAA tokens_out=BBB retries=0
  ```

  or

  ```
  RESULT=FAIL provider=openai reason=SCHEMA_FAIL latency_ms=NNNN
  ```

## 2.7 Environment & Config

`.env.example`

```
OPENAI_API_KEY=
MODEL_OPENAI=gpt-4o-mini
TEMP=0.2
COUNT_DEFAULT=10
COUNT_MIN=5
COUNT_MAX=20
INTEXT_MIN=0.7
```

* CLI flags override env; env overrides defaults.

## 2.8 Acceptance Criteria (OpenAI CLI)

For 3 smoke inputs (you will prepare them locally):

* **Stdout** is **only** valid JSON (schema pass).
* Definitions ≤ 25 words; examples exactly 2.
* Duplicate terms = 0.
* In-text coverage ≥ 70%.
* Self-repair path triggers and succeeds if the first pass fails.
* Works with **stdin** and with `-f`.
* Exit codes correct (0 on pass, 1 on fail).

## 2.9 Risks & Mitigations

* **JSON leakage** → strict system prompt, ask for JSON-only, validator + single repair.
* **Hallucinated terms** → in-text coverage rule (raise threshold later if stable).
* **Cost/latency variance** → default to `gpt-4o-mini`, low temp, log metrics.

## 2.10 Deliverables

* `/openai/run-openai` (executable script)
* Reads `/shared/flashcard.schema.json` and `/shared/prompt.txt`
* Uses the validator spec in `/shared/validate.md`
* `README_openai.md` with:

  * Setup (`OPENAI_API_KEY`, `.env`)
  * Usage examples (stdin and `-f`)
  * Notes on exit codes & troubleshooting

---

### Next steps (what your dev does now)

1. Create `/shared` with **schema**, **prompt**, and **validator contract** (no code needed yet if you prefer).
2. Implement `/openai/run-openai` to:

   * read input text, compose prompt, call OpenAI,
   * run validations per `/shared/validate.md`,
   * do one repair attempt if needed,
   * manage stdout/stderr/exit codes.
3. Add 2–3 local test files and manually verify success/failure paths.

When OpenAI CLI is done and validated, you can copy the same `/shared` folder and write **independent** CLIs for Anthropic and LangGraph without any cross-dependency or mess.
