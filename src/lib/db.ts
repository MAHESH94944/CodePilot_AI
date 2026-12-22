import { Pool } from 'pg';
import { getEnv } from './env';

declare global {
  // `var` is required for a global augmentation (let/const are not allowed here).
  var codepilotPool: Pool | undefined;
}

export function db() {
  if (!global.codepilotPool) {
    global.codepilotPool = new Pool({
      connectionString: getEnv().DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }
  return global.codepilotPool;
}