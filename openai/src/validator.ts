import { FlashcardDeck } from './schema.js';

export interface ValidationError {
  type: 'DEFINITION_TOO_LONG' | 'DUPLICATE_TERMS' | 'INTEXT_FAIL';
  message: string;
}

export function validateFlashcards(
  deck: FlashcardDeck,
  inputText: string,
  intextMin: number = 0.7
): ValidationError[] {
  const errors: ValidationError[] = [];

  // 1. Check definition length (≤ 25 words)
  for (const card of deck.cards) {
    const wordCount = card.definition.split(/\s+/).length;
    if (wordCount > 25) {
      errors.push({
        type: 'DEFINITION_TOO_LONG',
        message: `Definition too long: "${card.term}" has ${wordCount} words (max 25)`,
      });
    }
  }

  // 2. Check for duplicate terms (case-insensitive)
  const terms = deck.cards.map(c => c.term.toLowerCase());
  const duplicates = terms.filter((term, index) => terms.indexOf(term) !== index);
  if (duplicates.length > 0) {
    errors.push({
      type: 'DUPLICATE_TERMS',
      message: `Duplicate terms found: ${[...new Set(duplicates)].join(', ')}`,
    });
  }

  // 3. Check in-text coverage (≥ 70%)
  const lowerText = inputText.toLowerCase();
  const termsNotInText = deck.cards
    .filter(card => !lowerText.includes(card.term.toLowerCase()))
    .map(card => card.term);

  const coverage = (deck.cards.length - termsNotInText.length) / deck.cards.length;
  if (coverage < intextMin) {
    errors.push({
      type: 'INTEXT_FAIL',
      message: `Terms not in text: ${termsNotInText.join(', ')} (coverage: ${Math.round(coverage * 100)}%, min: ${Math.round(intextMin * 100)}%)`,
    });
  }

  return errors;
}
