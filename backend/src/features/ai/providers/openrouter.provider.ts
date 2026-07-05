import { AIProvider } from '../ai.types';
import { env } from '../../../config/env';
import { logger } from '../../../utils/logger';

/**
 * OpenRouter AI Provider
 *
 * Uses the OpenAI-compatible API at https://openrouter.ai/api/v1/chat/completions
 * Automatically falls back to alternative free models if the primary is rate-limited (429).
 */

const FREE_MODEL_FALLBACKS = [
  'openai/gpt-oss-120b:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'meta-llama/llama-3.2-3b-instruct:free',
];

export class OpenRouterProvider implements AIProvider {
  name = 'OpenRouter';

  private async callModel(prompt: string, model: string, apiKey: string): Promise<string> {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': env.FRONTEND_URL || 'https://justcode.dev',
        'X-Title': 'JUSTCODE',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
        max_tokens: 1024,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      // Parse status for caller to decide if fallback should be tried
      const err = new Error(`OpenRouter API error ${response.status}: ${errorText.slice(0, 200)}`) as any;
      err.status = response.status;
      throw err;
    }

    const data = (await response.json()) as {
      choices: Array<{ message: { content: string }; finish_reason: string }>;
      error?: { message: string };
    };

    if (data.error) {
      throw new Error(`OpenRouter error: ${data.error.message}`);
    }

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('OpenRouter returned empty response');
    }

    return content;
  }

  public async chat(prompt: string): Promise<string> {
    const apiKey = env.OPENROUTER_API_KEY;

    if (!apiKey) {
      throw new Error('OPENROUTER_API_KEY is not configured. Add it to your .env file.');
    }

    // Build fallback list: primary model first, then the rest (deduplicated)
    const primaryModel = env.OPENROUTER_MODEL;
    const modelsToTry = [
      primaryModel,
      ...FREE_MODEL_FALLBACKS.filter((m) => m !== primaryModel),
    ];

    let lastError: Error | null = null;

    for (const model of modelsToTry) {
      try {
        const result = await this.callModel(prompt, model, apiKey);
        if (model !== primaryModel) {
          logger.warn(`OpenRouter: primary model "${primaryModel}" unavailable, used fallback "${model}"`);
        }
        return result;
      } catch (err: any) {
        lastError = err;
        // Only continue to next model on rate-limit (429) or not-found (404)
        if (err.status === 429 || err.status === 404) {
          logger.warn(`OpenRouter: model "${model}" returned ${err.status}, trying next fallback...`);
          continue;
        }
        // For any other error (auth, bad request, etc.), fail immediately
        throw err;
      }
    }

    logger.error('OpenRouter: all models exhausted', { lastError: lastError?.message });
    throw new Error(`All OpenRouter models are currently unavailable. Last error: ${lastError?.message}`);
  }
}
