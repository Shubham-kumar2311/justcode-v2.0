import { AIProvider } from '../ai.types';
import { OpenRouterProvider } from './openrouter.provider';

export class OpenAIProvider implements AIProvider {
  name = 'OpenAI (via OpenRouter)';
  private fallbackProvider = new OpenRouterProvider();

  public async chat(prompt: string): Promise<string> {
    return this.fallbackProvider.chat(prompt);
  }
}
