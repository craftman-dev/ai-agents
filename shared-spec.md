# Shared Specification

## Schema Structure

```typescript
{
  cards: [
    {
      term: string,
      definition: string,
      examples: [string, string]  // exactly 2
    }
  ]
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

**Structure validation (auto via SDK/Zod):**
1. Valid JSON
2. Required fields: term, definition, examples
3. Exactly 2 examples per card

**Extra validation (manual):**
4. Definition length ≤ 25 words
5. No duplicate terms (case-insensitive)
6. In-text coverage ≥ 70%

**Error Messages for Repair:**
- "Definition too long: {term} has {count} words (max 25)"
- "Duplicate terms found: {terms}"
- "Terms not in text: {terms}"
