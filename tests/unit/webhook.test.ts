import { expect, it } from 'vitest';
import { MockWhatsAppAdapter } from '../../src/adapters/whatsapp/mock.adapter.js';
import { BotService } from '../../src/application/BotService.js';
import { buildServer } from '../../src/infrastructure/server.js';

it('accepts a valid webhook payload and sends a reply', async () => {
  const whatsappClient = new MockWhatsAppAdapter();
  const app = await buildServer({
    botService: new BotService(whatsappClient),
  });

  const response = await app.inject({
    method: 'POST',
    url: '/webhook',
    payload: {
      from: '34600111222',
      body: 'ping',
      timestamp: 1712345678,
    },
  });

  expect(response.statusCode).toBe(202);
  expect(response.json()).toEqual({
    status: 'accepted',
    message: {
      to: '34600111222',
      text: 'Echo: ping',
    },
  });
  expect(whatsappClient.sentMessages).toEqual([
    {
      to: '34600111222',
      text: 'Echo: ping',
    },
  ]);

  await app.close();
});

it('rejects an invalid webhook payload', async () => {
  const app = await buildServer();

  const response = await app.inject({
    method: 'POST',
    url: '/webhook',
    payload: {
      from: '',
      body: 'ping',
      timestamp: -1,
    },
  });

  expect(response.statusCode).toBe(400);
  expect(response.json()).toEqual({
    error: 'Invalid webhook payload',
    details: {
      from: ['String must contain at least 1 character(s)'],
      timestamp: ['Number must be greater than or equal to 0'],
    },
  });

  await app.close();
});
