# Shared Specification

## Schema

**File:** `shared/flashcard.schema.json`

```json
{
  "title": "FlashcardDeck",
  "type": "object",
  "required": ["cards"],
  "properties": {
    "cards": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": ["term", "definition", "examples"],
        "additionalProperties": false,
        "properties": {
          "term": { "type": "string", "minLength": 1 },
          "definition": { "type": "string", "minLength": 1 },
          "examples": {
            "type": "array",
            "minItems": 2,
            "maxItems": 2,
            "items": { "type": "string", "minLength": 1 }
          }
        }
      }
    }
  },
  "additionalProperties": false
}
```

## Prompt Template

**System:**
```
Output ONLY JSON conforming to the FlashcardDeck schema.
Constraints: exactly 2 examples per card; definitions ≤ 25 words; no duplicate terms; each term must appear in the input text. No prose or markdown.
```

**User:**
```
Level: {{level}} | Count: {{count}}
Create flashcards from the following INPUT TEXT and return only FlashcardDeck JSON.

INPUT TEXT:
{{input_text}}
```

**Defaults:**
- `level`: `B1`
- `count`: `10` (clamp 5–20)

## Validation Rules

1. JSON parseable
2. JSON Schema pass
3. Definition length ≤ 25 words
4. Exactly 2 examples per card
5. No duplicate terms (case-insensitive)
6. In-text coverage ≥ 70%

**Error Codes:**
- `JSON_PARSE_FAIL`
- `SCHEMA_FAIL`
- `DEFINITION_TOO_LONG`
- `EXAMPLES_COUNT_INVALID`
- `DUPLICATE_TERMS`
- `INTEXT_FAIL_RATE`
- `REPAIR_FAIL`
