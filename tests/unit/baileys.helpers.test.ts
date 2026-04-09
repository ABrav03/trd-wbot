import { DisconnectReason, type WAMessage } from '@whiskeysockets/baileys';
import { expect, it } from 'vitest';
import {
  getDisconnectStatusCode,
  mapBaileysMessageToIncoming,
  shouldReconnect,
} from '../../src/adapters/whatsapp/baileys.helpers.js';

it('maps a plain text Baileys message into an incoming message', () => {
  const result = mapBaileysMessageToIncoming({
    key: {
      fromMe: false,
      remoteJid: '34600111222@s.whatsapp.net',
    },
    message: {
      conversation: 'hola',
    },
    messageTimestamp: 1712345678,
  } as WAMessage);

  expect(result).toEqual({
    from: '34600111222@s.whatsapp.net',
    body: 'hola',
    timestamp: 1712345678,
  });
});

it('maps nested ephemeral messages into an incoming message', () => {
  const result = mapBaileysMessageToIncoming({
    key: {
      fromMe: false,
      remoteJid: '34600111222@s.whatsapp.net',
    },
    message: {
      ephemeralMessage: {
        message: {
          extendedTextMessage: {
            text: 'hola desde ephemeral',
          },
        },
      },
    },
    messageTimestamp: 1712345678,
  } as WAMessage);

  expect(result).toEqual({
    from: '34600111222@s.whatsapp.net',
    body: 'hola desde ephemeral',
    timestamp: 1712345678,
  });
});

it('ignores messages sent by the current account', () => {
  const result = mapBaileysMessageToIncoming({
    key: {
      fromMe: true,
      remoteJid: '34600111222@s.whatsapp.net',
    },
    message: {
      conversation: 'hola',
    },
    messageTimestamp: 1712345678,
  } as WAMessage);

  expect(result).toBeNull();
});

it('extracts the disconnect status code from Boom-like errors', () => {
  const result = getDisconnectStatusCode({
    output: {
      statusCode: DisconnectReason.loggedOut,
    },
  });

  expect(result).toBe(DisconnectReason.loggedOut);
});

it('reconnects for transient disconnects', () => {
  expect(shouldReconnect(DisconnectReason.connectionClosed)).toBe(true);
});

it('does not reconnect after logout', () => {
  expect(shouldReconnect(DisconnectReason.loggedOut)).toBe(false);
});
