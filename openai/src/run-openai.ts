#!/usr/bin/env node

import { Command } from 'commander';
import { readFileSync } from 'fs';
import * as dotenv from 'dotenv';
import { generateFlashcards } from './agent.js';

// Load environment variables
dotenv.config();

const program = new Command();

program
  .name('run-openai')
  .description('Generate flashcards using OpenAI agent')
  .option('-f, --file <path>', 'Input file path (use stdin if not provided)')
  .option('--level <level>', 'Language level (A1, A2, B1, B2, C1, C2)', 'B1')
  .option('--count <number>', 'Number of flashcards', (val) => parseInt(val), 10)
  .parse(process.argv);

const options = program.opts();

async function main() {
  try {
    // Read input text
    let inputText: string;
    if (options.file) {
      inputText = readFileSync(options.file, 'utf-8');
    } else {
      // Read from stdin
      const chunks: Buffer[] = [];
      for await (const chunk of process.stdin) {
        chunks.push(chunk);
      }
      inputText = Buffer.concat(chunks).toString('utf-8');
    }

    if (!inputText.trim()) {
      throw new Error('Input text is empty');
    }

    // Clamp count between min and max
    const countMin = parseInt(process.env.COUNT_MIN || '5');
    const countMax = parseInt(process.env.COUNT_MAX || '20');
    const countDefault = parseInt(process.env.COUNT_DEFAULT || '10');
    const count = Math.min(Math.max(options.count || countDefault, countMin), countMax);

    // Generate flashcards
    const result = await generateFlashcards(inputText, options.level, count);

    // Output JSON to stdout (cards + usage breakdown)
    console.log(
      JSON.stringify(
        {
          ...result.deck,
          usage: result.usage,
        },
        null,
        2
      )
    );
    process.exit(0);
  } catch (error) {
    // Output errors to stderr
    console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

main();
