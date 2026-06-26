import { redisClient } from '../config/redis';

export class Cache {
  static async get<T>(key: string): Promise<T | null> {
    const data = await redisClient.get(key);
    if (!data) return null;
    try {
      return JSON.parse(data) as T;
    } catch {
      return data as unknown as T;
    }
  }

  static async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
    if (ttlSeconds) {
      await redisClient.set(key, stringValue, 'EX', ttlSeconds);
    } else {
      await redisClient.set(key, stringValue);
    }
  }

  static async del(key: string): Promise<void> {
    await redisClient.del(key);
  }

  static async flush(pattern: string): Promise<void> {
    let cursor = '0';
    do {
      const result = await redisClient.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = result[0];
      const keys = result[1];
      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
    } while (cursor !== '0');
  }
}
