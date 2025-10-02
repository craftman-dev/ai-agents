# OpenAI Agent Setup Plan

## File Structure
```
openai/
├── package.json           # Dependencies: openai-agents, commander, dotenv
├── tsconfig.json          # TypeScript config for Node
├── .env.example           # Environment template
├── src/
│   ├── run-openai.ts      # CLI entry point
│   ├── agent.ts           # OpenAI agent logic
│   ├── validator.ts       # Schema validation
│   └── prompts.ts         # System/user prompt templates
└── dist/                  # Compiled JS output
```

## Implementation Steps

### 1. Setup package.json
- Dependencies: `openai-agents`, `commander`, `dotenv`
- DevDependencies: `typescript`, `@types/node`
- Scripts: `build`, `start`

### 2. Create tsconfig.json
- Target: ES2020
- Module: CommonJS
- OutDir: `./dist`
- Strict mode enabled

### 3. Add .env.example
```
OPENAI_API_KEY=
MODEL_OPENAI=gpt-4o-mini
TEMP=0.2
COUNT_DEFAULT=10
COUNT_MIN=5
COUNT_MAX=20
INTEXT_MIN=0.7
```

### 4. Schema & Validation (validator.ts)
- Load `../shared/flashcard.schema.json`
- Validate: JSON parse, schema, definition length, examples count, duplicates, in-text coverage
- Return error codes on failure

### 5. Prompts (prompts.ts)
- `SYSTEM_PROMPT`: Schema constraints from shared-spec
- `buildUserPrompt(level, count, text)`: Template with slots

### 6. Agent Logic (agent.ts)
- Initialize OpenAI agent with model, temp, system prompt
- `generateFlashcards(text, level, count)`: Call agent, parse response
- Repair loop: if validation fails, retry once with errors

### 7. CLI Entrypoint (run-openai.ts)
- Parse args: `-f/--file`, `--level`, `--count`, `--temp`
- Read stdin or file
- Call agent
- Output JSON to stdout, errors to stderr
- Exit 0 on success, 1 on fail

### 8. Build Script
- `npm run build` → Compile TS to `dist/`
- `npm start` → Run compiled CLI

## Usage
```bash
npm install
npm run build
cat article.txt | node dist/run-openai.js --level B1 --count 10
```
