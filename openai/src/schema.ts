import type { JsonSchemaDefinition } from '@openai/agents';
import { z } from 'zod';

export const flashcardSchema = z.object({
  cards: z
    .array(
      z.object({
        term: z.string().min(1),
        definition: z.string().min(1),
        examples: z.array(z.string().min(1)).length(2),
      })
    )
    .min(1),
});

export type FlashcardDeck = z.infer<typeof flashcardSchema>;

export const flashcardJsonSchema: JsonSchemaDefinition = {
  type: 'json_schema',
  name: 'FlashcardDeck',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['cards'],
    properties: {
      cards: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['term', 'definition', 'examples'],
          properties: {
            term: { type: 'string', minLength: 1 },
            definition: { type: 'string', minLength: 1 },
            examples: {
              type: 'array',
              minItems: 2,
              maxItems: 2,
              items: { type: 'string', minLength: 1 },
            },
          },
        },
      },
    },
  },
};
