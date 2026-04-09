import { describe, expect, it } from 'vitest';
import { buildServer } from '../../src/infrastructure/server.js';

describe('GET /health', () => {
  it('returns 200 with status ok', async () => {
    const app = await buildServer();
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.status).toBe('ok');
    expect(typeof body.uptime).toBe('number');
    expect(typeof body.timestamp).toBe('string');
    await app.close();
  });
});
