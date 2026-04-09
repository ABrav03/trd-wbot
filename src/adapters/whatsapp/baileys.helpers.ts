import { DisconnectReason, type WAMessage, type WAMessageContent } from '@whiskeysockets/baileys';
import type { IncomingMessage } from '../../domain/entities/Message.js';

type DisconnectErrorLike = {
  data?: {
    statusCode?: number;
  };
  output?: {
    statusCode?: number;
  };
  statusCode?: number;
};

function unwrapMessageContent(
  content: WAMessageContent | null | undefined
): WAMessageContent | null {
  if (!content) {
    return null;
  }

  if (content.ephemeralMessage?.message) {
    return unwrapMessageContent(content.ephemeralMessage.message);
  }

  if (content.viewOnceMessage?.message) {
    return unwrapMessageContent(content.viewOnceMessage.message);
  }

  if (content.viewOnceMessageV2?.message) {
    return unwrapMessageContent(content.viewOnceMessageV2.message);
  }

  if (content.viewOnceMessageV2Extension?.message) {
    return unwrapMessageContent(content.viewOnceMessageV2Extension.message);
  }

  if (content.documentWithCaptionMessage?.message) {
    return unwrapMessageContent(content.documentWithCaptionMessage.message);
  }

  return content;
}

function extractText(content: WAMessageContent | null): string | null {
  if (!content) {
    return null;
  }

  return (
    content.conversation ??
    content.extendedTextMessage?.text ??
    content.imageMessage?.caption ??
    content.videoMessage?.caption ??
    null
  );
}

function normalizeTimestamp(value: WAMessage['messageTimestamp']): number {
  if (typeof value === 'number') {
    return value;
  }

  if (
    value &&
    typeof value === 'object' &&
    'toNumber' in value &&
    typeof value.toNumber === 'function'
  ) {
    return value.toNumber();
  }

  if (
    value &&
    typeof value === 'object' &&
    'toString' in value &&
    typeof value.toString === 'function'
  ) {
    const parsed = Number(value.toString());

    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }

  return Math.floor(Date.now() / 1000);
}

export function mapBaileysMessageToIncoming(message: WAMessage): IncomingMessage | null {
  if (message.key.fromMe) {
    return null;
  }

  if (!message.key.remoteJid || message.key.remoteJid === 'status@broadcast') {
    return null;
  }

  const body = extractText(unwrapMessageContent(message.message));

  if (!body) {
    return null;
  }

  return {
    from: message.key.remoteJid,
    body,
    timestamp: normalizeTimestamp(message.messageTimestamp),
  };
}

export function getDisconnectStatusCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') {
    return undefined;
  }

  const disconnectError = error as DisconnectErrorLike;

  return (
    disconnectError.output?.statusCode ??
    disconnectError.data?.statusCode ??
    disconnectError.statusCode
  );
}

export function shouldReconnect(statusCode: number | undefined): boolean {
  return statusCode !== DisconnectReason.loggedOut;
}
