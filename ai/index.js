import dotenv from 'dotenv';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

dotenv.config({ path: fileURLToPath(new URL('./.env', import.meta.url)) });

export function getAiConfig() {
  return {
    apiKey: process.env.GEMINI_API_KEY || '',
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  };
}

function createClient(apiKeyOverride) {
  const { apiKey } = getAiConfig();
  const key = apiKeyOverride || apiKey;
  if (!key) {
    throw new Error('GEMINI_API_KEY is missing in ai/.env');
  }
  return new GoogleGenAI({ apiKey: key });
}

/**
 * Send any general prompt to Gemini and return the text response.
 */
export async function askAI(prompt, options = {}) {
  const { model: defaultModel } = getAiConfig();
  const model = options.model || defaultModel;
  const ai = createClient(options.apiKey);

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });
  return response.text;
}

/**
 * Get general recommendations or suggestions for any topic or question.
 */
export async function getRecommendations(topic, options = {}) {
  const prompt = `Give 3 to 5 clear, actionable recommendations for: ${topic}`;
  return askAI(prompt, options);
}

// Allow running directly from CLI: node index.js "Your question or topic"
const isDirectRun = process.argv[1]?.endsWith('index.js');
if (isDirectRun) {
  const input = process.argv.slice(2).join(' ').trim();
  if (!input) {
    console.log('Usage: node index.js "Your prompt or topic"');
  } else {
    askAI(input)
      .then((output) => console.log(output))
      .catch((err) => {
        console.error('AI request failed:', err.message);
        process.exitCode = 1;
      });
  }
}
