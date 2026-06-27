import { AIProvider } from '../ai.types';
import { env } from '../../../config/env';
import { logger } from '../../../utils/logger';

/**
 * OpenRouter AI Provider
 *
 * Uses the OpenAI-compatible API at https://openrouter.ai/api/v1/chat/completions
 * Supports any model available on OpenRouter via OPENROUTER_MODEL env var.
 *
 * Required headers per OpenRouter docs:
 *   - Authorization: Bearer <key>
 *   - HTTP-Referer: <your-site-url>  (for model attribution)
 *   - X-Title: <your-app-name>       (optional, shows in dashboard)
 */
export class OpenRouterProvider implements AIProvider {
  name = 'OpenRouter';

  public async chat(prompt: string): Promise<string> {
    const apiKey = env.OPENROUTER_API_KEY;

    if (!apiKey) {
      throw new Error('OPENROUTER_API_KEY is not configured. Add it to your .env file.');
    }

    const model = env.OPENROUTER_MODEL;

    const requestBody = {
      model,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.4,
      max_tokens: 1024,
    };

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': env.FRONTEND_URL || 'https://justcode.dev',
        'X-Title': 'JUST-CODE',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error('OpenRouter API error', {
        status: response.status,
        model,
        body: errorText.slice(0, 500),
      });
      throw new Error(`OpenRouter API error ${response.status}: ${errorText.slice(0, 200)}`);
    }

    const data = (await response.json()) as {
      choices: Array<{
        message: { content: string };
        finish_reason: string;
      }>;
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
}
