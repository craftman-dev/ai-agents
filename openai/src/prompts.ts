export const SYSTEM_PROMPT = `Output ONLY JSON conforming to the FlashcardDeck schema.
Constraints: exactly 2 examples per card; definitions ≤ 25 words; no duplicate terms; each term must appear in the input text. No prose or markdown.`;

export function buildUserPrompt(level: string, count: number, inputText: string): string {
  return `Level: ${level} | Count: ${count}
Create flashcards from the following INPUT TEXT and return only FlashcardDeck JSON.

INPUT TEXT:
${inputText}`;
}
