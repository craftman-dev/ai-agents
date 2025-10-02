# OpenAI Agent Setup Plan

## File Structure
```
openai/
├── package.json           # Dependencies: @openai/agents, zod, commander, dotenv
├── tsconfig.json          # TypeScript config for Node
├── .env.example           # Environment template
├── src/
│   ├── run-openai.ts      # CLI entry point
│   ├── agent.ts           # OpenAI agent logic with Zod schema
│   ├── schema.ts          # Zod schema for FlashcardDeck
│   ├── validator.ts       # Extra validation (duplicates, in-text)
│   └── prompts.ts         # System/user prompt templates
└── dist/                  # Compiled JS output
```

## Implementation Steps

### 1. Setup package.json
- Dependencies: `@openai/agents`, `zod`, `commander`, `dotenv`
- DevDependencies: `typescript`, `@types/node`
- Scripts: `build`, `start`
- Use `pnpm install`

**Note:** SDK uses Zod for structured output validation automatically

### 2. Create tsconfig.json
- Target: ES2023
- Module: ES2022
- OutDir: `./dist`
- Strict mode enabled

### 3. Add .env.example
```
OPENAI_API_KEY=
MODEL_OPENAI=gpt-5
COUNT_DEFAULT=10
COUNT_MIN=5
COUNT_MAX=20
INTEXT_MIN=0.7
```

### 4. Zod Schema (schema.ts)
```typescript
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
```

### 5. Extra Validation (validator.ts)
- Definition ≤ 25 words
- No duplicate terms (case-insensitive)
- In-text coverage ≥ 70%
- Return error messages for repair

### 6. Prompts (prompts.ts)
- `SYSTEM_PROMPT`: Schema constraints from shared-spec
- `buildUserPrompt(level, count, text)`: Template with slots

### 7. Agent Logic (agent.ts)
```typescript
import { Agent, run } from '@openai/agents';
import { flashcardSchema } from './schema';

async function generateFlashcards(text: string, level: string, count: number, model: string) {
  const agent = new Agent({
    name: 'FlashcardGenerator',
    instructions: SYSTEM_PROMPT,
    model: model,
    outputType: flashcardSchema,  // Zod validates structure automatically
  });

  const userPrompt = buildUserPrompt(level, count, text);
  const result = await run(agent, userPrompt);
  // SDK ensures result.finalOutput matches flashcardSchema
  // Run extra validation (word count, duplicates, in-text)
  // If fails, retry once with error feedback
  return result.finalOutput;
}
```

**Note:** Temperature removed (not supported in Agent constructor)

### 8. CLI Entrypoint (run-openai.ts)
- Parse args: `-f/--file`, `--level`, `--count`, `--model`
- Read stdin or file
- Call agent
- Output JSON to stdout, errors to stderr
- Exit 0 on success, 1 on fail

### 9. Build Script
- `pnpm build` → Compile TS to `dist/`
- `pnpm start` → Run compiled CLI

## Usage
```bash
pnpm install
pnpm build
cat article.txt | node dist/run-openai.js --level B1 --count 10
```
