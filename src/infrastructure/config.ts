import 'dotenv/config';
import { z } from 'zod';

export const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  WHATSAPP_PROVIDER: z.enum(['baileys', 'mock']).default('mock'),
  SESSION_DIR: z.string().default('/app/sessions'),
});

export function parseConfig(env: NodeJS.ProcessEnv) {
  const parsed = configSchema.safeParse(env);

  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`
    );
  }

  return parsed.data;
}

export const config = parseConfig(process.env);
export type Config = typeof config;
