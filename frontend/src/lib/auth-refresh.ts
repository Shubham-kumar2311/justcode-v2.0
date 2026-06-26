import axios from 'axios';

let refreshPromise: Promise<boolean> | null = null;

/**
 * Attempts to rotate auth cookies via the refresh endpoint.
 * Deduplicates concurrent refresh calls across the app.
 */
export async function tryRefreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post('/api/auth/refresh', {}, { withCredentials: true })
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}
