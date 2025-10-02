import { Agent, run } from '@openai/agents';
import { flashcardSchema, FlashcardDeck } from './schema.js';
import { validateFlashcards, ValidationError } from './validator.js';
import { SYSTEM_PROMPT, buildUserPrompt } from './prompts.js';

export async function generateFlashcards(
  inputText: string,
  level: string = 'B1',
  count: number = 10
): Promise<FlashcardDeck> {
  const model = process.env.MODEL_OPENAI || 'gpt-5-mini';

  const agent = new Agent({
    name: 'FlashcardGenerator',
    instructions: SYSTEM_PROMPT,
    model: model,
    outputType: flashcardSchema,
  });

  const userPrompt = buildUserPrompt(level, count, inputText);

  // First attempt
  let result = await run(agent, userPrompt);
  let deck = result.finalOutput as FlashcardDeck;

  // Validate extra rules
  const intextMin = parseFloat(process.env.INTEXT_MIN || '0.7');
  let errors = validateFlashcards(deck, inputText, intextMin);

  // Retry once if validation fails
  if (errors.length > 0) {
    const errorMessages = errors.map(e => e.message).join('\n');
    const repairPrompt = `${userPrompt}

PREVIOUS ATTEMPT HAD ERRORS:
${errorMessages}

Please fix these errors and regenerate the flashcards.`;

    result = await run(agent, repairPrompt);
    deck = result.finalOutput as FlashcardDeck;

    // Validate again (but don't retry a second time)
    errors = validateFlashcards(deck, inputText, intextMin);
    if (errors.length > 0) {
      throw new Error(`Validation failed after repair: ${errors.map(e => e.message).join('; ')}`);
    }
  }

  return deck;
}
