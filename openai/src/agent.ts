import { Agent, run, Usage, type ModelResponse } from '@openai/agents';
import { FlashcardDeck, flashcardJsonSchema } from './schema.js';
import { validateFlashcards } from './validator.js';
import { SYSTEM_PROMPT, buildUserPrompt } from './prompts.js';

type UsageSummary = {
  requests: number;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  input_tokens_details: Array<Record<string, number>>;
  output_tokens_details: Array<Record<string, number>>;
};

type ResponseUsageSummary = {
  response_index: number;
  response_id: string | null;
  usage: UsageSummary;
};

type AttemptUsageSummary = {
  attempt: 'initial' | 'repair';
  responses: ResponseUsageSummary[];
  aggregated: UsageSummary;
};

export type FlashcardGenerationResult = {
  deck: FlashcardDeck;
  usage: {
    total: UsageSummary;
    attempts: AttemptUsageSummary[];
  };
};

function usageToSummary(usage: Usage): UsageSummary {
  return {
    requests: usage.requests,
    input_tokens: usage.inputTokens,
    output_tokens: usage.outputTokens,
    total_tokens: usage.totalTokens,
    input_tokens_details: usage.inputTokensDetails.map(details => ({ ...details })),
    output_tokens_details: usage.outputTokensDetails.map(details => ({ ...details })),
  };
}

function collectUsage(
  attempt: AttemptUsageSummary['attempt'],
  responses: ModelResponse[],
  total: Usage
): AttemptUsageSummary {
  const attemptUsage = new Usage();
  const summaries: ResponseUsageSummary[] = responses.map((response, index) => {
    attemptUsage.add(response.usage);
    total.add(response.usage);
    return {
      response_index: index,
      response_id: response.responseId ?? null,
      usage: usageToSummary(response.usage),
    };
  });

  return {
    attempt,
    responses: summaries,
    aggregated: usageToSummary(attemptUsage),
  };
}

export async function generateFlashcards(
  inputText: string,
  level: string = 'B1',
  count: number = 10
): Promise<FlashcardGenerationResult> {
  const model = process.env.MODEL_OPENAI || 'gpt-5-mini';

  const agent = new Agent({
    name: 'FlashcardGenerator',
    instructions: SYSTEM_PROMPT,
    model: model,
    outputType: flashcardJsonSchema,
  });

  const userPrompt = buildUserPrompt(level, count, inputText);

  // First attempt
  const startTime = Date.now();
  console.error('Calling OpenAI agent...');
  let result = await run(agent, userPrompt);
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
  console.error(`Received response from agent (${elapsed}s)`);
  let deck = result.finalOutput as FlashcardDeck;
  const totalUsage = new Usage();
  const attempts: AttemptUsageSummary[] = [];
  attempts.push(collectUsage('initial', result.rawResponses ?? [], totalUsage));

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
    attempts.push(collectUsage('repair', result.rawResponses ?? [], totalUsage));

    // Validate again (but don't retry a second time)
    errors = validateFlashcards(deck, inputText, intextMin);
    if (errors.length > 0) {
      throw new Error(`Validation failed after repair: ${errors.map(e => e.message).join('; ')}`);
    }
  }

  return {
    deck,
    usage: {
      total: usageToSummary(totalUsage),
      attempts,
    },
  };
}
