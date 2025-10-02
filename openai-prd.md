# OpenAI Flashcard Agent - PRD

## Goal
Build a CLI that reads text and generates flashcard JSON using OpenAI Agents SDK.

## Usage
```bash
cat article.txt | ./openai/run-openai --level B1 --count 10 > deck.json
./openai/run-openai -f article.txt --count 8
```

## CLI Interface

**Input:**
- Source: stdin or `-f/--file <path>`
- `--level <A1|A2|B1|B2|C1|C2>` (default: `B1`)
- `--count <int>` (default: `10`, clamp 5–20)
- `--temp <float>` (default: `0.2`, clamp 0–0.5)

**Output:**
- **stdout:** FlashcardDeck JSON only
- **stderr:** errors
- Exit: `0` success, `1` fail

## Implementation (TypeScript + openai-agents-js)

**Setup:**
```typescript
// Use openai-agents-js SDK
import { Agent } from 'openai-agents';

const agent = new Agent({
  model: process.env.MODEL_OPENAI || 'gpt-4o-mini',
  temperature: 0.2,
  instructions: SYSTEM_PROMPT, // from shared-spec.md
});
```

**Flow:**
1. Read input text (stdin or file)
2. Build user prompt with level/count slots
3. Call agent with prompt
4. Parse and validate response
5. If validation fails → repair once with error messages
6. Output JSON to stdout or errors to stderr

**Validation:**
- Use shared schema and rules
- One retry on validation failure
- Log: `RESULT=OK provider=openai latency_ms=X tokens_in=Y tokens_out=Z`

## Environment
```
OPENAI_API_KEY=
MODEL_OPENAI=gpt-4o-mini
TEMP=0.2
COUNT_DEFAULT=10
COUNT_MIN=5
COUNT_MAX=20
INTEXT_MIN=0.7
```

## Acceptance
- Valid JSON output on success
- Definitions ≤ 25 words, exactly 2 examples
- No duplicate terms, ≥70% in-text coverage
- Self-repair works
- Correct exit codes
