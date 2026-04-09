import { describe, expect, it } from 'vitest';
import { configSchema } from '../../src/infrastructure/config.js';

describe('configSchema', () => {
  it('applies default values when optional fields are absent', () => {
    const result = configSchema.parse({ NODE_ENV: 'test' });
    expect(result.PORT).toBe(3000);
    expect(result.LOG_LEVEL).toBe('info');
    expect(result.WHATSAPP_PROVIDER).toBe('mock');
    expect(result.SESSION_DIR).toBe('/app/sessions');
  });

  it('coerces PORT string to number', () => {
    const result = configSchema.parse({ NODE_ENV: 'test', PORT: '8080' });
    expect(result.PORT).toBe(8080);
    expect(typeof result.PORT).toBe('number');
  });

  it('rejects an invalid LOG_LEVEL', () => {
    expect(() => configSchema.parse({ NODE_ENV: 'test', LOG_LEVEL: 'verbose' })).toThrow();
  });

  it('rejects an unknown WHATSAPP_PROVIDER', () => {
    expect(() => configSchema.parse({ NODE_ENV: 'test', WHATSAPP_PROVIDER: 'twilio' })).toThrow();
  });
});
