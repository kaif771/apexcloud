/**
 * Manual live integration test for GroqCloud + LangGraph Gift Genie.
 * Usage:
 *   GROQ_API_KEY=gsk_... GROQ_MODEL=llama-3.3-70b-versatile node backend/tests/groqLive.manual.mjs
 */
import { listAvailableGroqModels } from '../src/services/groqService.mjs';
import { orchestrateGiftGenie } from '../src/services/giftGenieOrchestrator.mjs';

async function main() {
  if (!process.env.GROQ_API_KEY) {
    console.error('Missing GROQ_API_KEY environment variable.');
    process.exit(1);
  }

  console.log('1. Checking available Groq models for this account...');
  const models = await listAvailableGroqModels();
  console.log('Available models:', models);

  const selectedModel = process.env.GROQ_MODEL || models[0];
  if (!selectedModel) {
    console.error('No models available and GROQ_MODEL not specified.');
    process.exit(1);
  }
  process.env.GROQ_MODEL = selectedModel;
  console.log('2. Running LangGraph 4-agent Gift Genie with model:', selectedModel);

  const result = await orchestrateGiftGenie({
    eventCode: 'MANUAL-GROQ-TEST',
    budgetMax: 50,
    currency: 'USD',
    recipientSignals: {
      wishlist: [
        { title: 'Pour-over coffee dripper', notes: 'Loves morning artisan coffee' },
        { title: 'Winter mystery paperback', notes: 'Enjoys cozy fireside reading' },
      ],
      shippingNote: 'Prefers compact gifts.',
    },
    additionalInstructions: 'Keep it practical and cozy.',
  });

  console.log('Success! Model calls used:', result.modelCallsUsed);
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error('Manual Groq test failed:', err.code || err.name, err.message);
  process.exit(1);
});
