import { expect, it } from 'vitest';
import { MockWhatsAppAdapter } from '../../src/adapters/whatsapp/mock.adapter.js';
import { BotService } from '../../src/application/BotService.js';

it('sends an echo response for an incoming message', async () => {
  const whatsappClient = new MockWhatsAppAdapter();
  const botService = new BotService(whatsappClient);

  const result = await botService.handleIncomingMessage({
    from: '34600111222',
    body: 'Hola',
    timestamp: 1712345678,
  });

  expect(result).toEqual({
    to: '34600111222',
    text: 'Echo: Hola',
  });
  expect(whatsappClient.sentMessages).toEqual([result]);
});
