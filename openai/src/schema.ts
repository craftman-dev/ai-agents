import { z } from 'zod';

export const flashcardSchema = z.object({
  cards: z.array(
    z.object({
      term: z.string().min(1),
      definition: z.string().min(1),
      examples: z.array(z.string().min(1)).length(2),
    })
  ).min(1),
});

export type FlashcardDeck = z.infer<typeof flashcardSchema>;
