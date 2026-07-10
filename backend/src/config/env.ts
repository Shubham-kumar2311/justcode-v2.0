import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  MONGODB_URL: string;
  JWT_SECRET: string;
  JWT_ACCESS_EXPIRES_IN: string;
  JWT_REFRESH_EXPIRES_IN: string;
  AI_API_KEY: string;
  AI_API_HOST: string;
  OPENROUTER_API_KEY: string;
  OPENROUTER_MODEL: string;
  FRONTEND_URL: string;
  EXECUTION_PROVIDER: 'judge0' | 'docker';
  AI_PROVIDER: 'rapidapi' | 'openai' | 'openrouter';
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_CALLBACK_URL: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  GITHUB_CALLBACK_URL: string;
  REDIS_URL: string;
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_USER?: string;
  SMTP_PASS?: string;
  SMTP_FROM?: string;
}

function getEnvVar(key: string, fallback?: string): string {
  const value = process.env[key] || fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env: EnvConfig = {
  PORT: parseInt(getEnvVar('PORT', '8001'), 10),
  NODE_ENV: getEnvVar('NODE_ENV', 'development'),
  MONGODB_URL: getEnvVar('MONGODB_URL'),
  JWT_SECRET: getEnvVar('JWT_SECRET'),
  JWT_ACCESS_EXPIRES_IN: getEnvVar('JWT_ACCESS_EXPIRES_IN', process.env.JWT_EXPIRES_IN || '15m'),
  JWT_REFRESH_EXPIRES_IN: getEnvVar('JWT_REFRESH_EXPIRES_IN', '7d'),
  AI_API_KEY: getEnvVar('AI_API_KEY', ''),
  AI_API_HOST: getEnvVar('AI_API_HOST', 'chatgpt-42.p.rapidapi.com'),
  OPENROUTER_API_KEY: getEnvVar('OPENROUTER_API_KEY', ''),
  OPENROUTER_MODEL: getEnvVar('OPENROUTER_MODEL', 'openai/gpt-oss-120b:free'),
  FRONTEND_URL: getEnvVar('FRONTEND_URL', 'http://localhost:5173'),
  EXECUTION_PROVIDER: getEnvVar('EXECUTION_PROVIDER', 'judge0') as 'judge0' | 'docker',
  AI_PROVIDER: getEnvVar('AI_PROVIDER', 'openrouter') as 'rapidapi' | 'openai' | 'openrouter',
  GOOGLE_CLIENT_ID: getEnvVar('GOOGLE_CLIENT_ID', 'placeholder'),
  GOOGLE_CLIENT_SECRET: getEnvVar('GOOGLE_CLIENT_SECRET', 'placeholder'),
  GOOGLE_CALLBACK_URL: getEnvVar('GOOGLE_CALLBACK_URL', 'http://localhost:8001/api/auth/google/callback'),
  GITHUB_CLIENT_ID: getEnvVar('GITHUB_CLIENT_ID', 'placeholder'),
  GITHUB_CLIENT_SECRET: getEnvVar('GITHUB_CLIENT_SECRET', 'placeholder'),
  GITHUB_CALLBACK_URL: getEnvVar('GITHUB_CALLBACK_URL', 'http://localhost:8001/api/auth/github/callback'),
  REDIS_URL: getEnvVar('REDIS_URL', 'redis://localhost:6379'),
};
