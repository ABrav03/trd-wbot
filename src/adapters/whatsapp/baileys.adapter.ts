import { mkdir } from 'node:fs/promises';
import {
  Browsers,
  type ConnectionState,
  DisconnectReason,
  type WAMessage,
  type WASocket,
  default as makeWASocket,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import type { Logger } from 'pino';
import qrcode from 'qrcode-terminal';
import type { OutgoingMessage } from '../../domain/entities/Message.js';
import type { IncomingMessageHandler, WhatsAppClient } from '../../domain/ports/WhatsAppClient.js';
import {
  getDisconnectStatusCode,
  mapBaileysMessageToIncoming,
  shouldReconnect,
} from './baileys.helpers.js';

type BaileysWhatsAppAdapterOptions = {
  logger: Logger;
  sessionDir: string;
  reconnectDelayMs?: number;
};

export class BaileysWhatsAppAdapter implements WhatsAppClient {
  private readonly logger: Logger;
  private readonly reconnectDelayMs: number;
  private readonly sessionDir: string;
  private incomingMessageHandler: IncomingMessageHandler = async () => {};
  private reconnectTimer: NodeJS.Timeout | null = null;
  private socket: WASocket | null = null;
  private started = false;
  private stopped = false;

  constructor(options: BaileysWhatsAppAdapterOptions) {
    this.logger = options.logger;
    this.reconnectDelayMs = options.reconnectDelayMs ?? 5_000;
    this.sessionDir = options.sessionDir;
  }

  onIncomingMessage(handler: IncomingMessageHandler) {
    this.incomingMessageHandler = handler;
  }

  async connect() {
    this.started = true;
    this.stopped = false;
    await this.connectSocket();
  }

  async disconnect() {
    this.stopped = true;
    this.clearReconnectTimer();

    if (this.socket) {
      this.socket.ws.close();
      this.socket = null;
    }
  }

  async sendMessage(message: OutgoingMessage) {
    if (!this.socket) {
      throw new Error('WhatsApp client is not connected');
    }

    await this.socket.sendMessage(message.to, { text: message.text });
  }

  private async connectSocket() {
    if (this.socket || this.stopped) {
      return;
    }

    await mkdir(this.sessionDir, { recursive: true });

    const { state, saveCreds } = await useMultiFileAuthState(this.sessionDir);
    const { version } = await fetchLatestBaileysVersion();
    const socket = makeWASocket({
      version,
      auth: state,
      browser: Browsers.windows('trd-wbot'),
      logger: pino({ level: 'silent' }),
      markOnlineOnConnect: false,
    });

    this.socket = socket;

    socket.ev.on('creds.update', () => {
      void saveCreds();
    });
    socket.ev.on('connection.update', (update) => {
      void this.handleConnectionUpdate(update);
    });
    socket.ev.on('messages.upsert', ({ messages, type }) => {
      if (type !== 'notify') {
        return;
      }

      void this.handleMessages(messages);
    });
  }

  private clearReconnectTimer() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private async handleConnectionUpdate(update: Partial<ConnectionState>) {
    if (update.qr) {
      this.logger.info('WhatsApp QR received. Scan it from the terminal to link the session.');
      qrcode.generate(update.qr, { small: true });
    }

    if (update.connection === 'open') {
      this.logger.info({ sessionDir: this.sessionDir }, 'WhatsApp connection established');
      this.clearReconnectTimer();
      return;
    }

    if (update.connection !== 'close') {
      return;
    }

    const statusCode = getDisconnectStatusCode(update.lastDisconnect?.error);
    this.logger.warn({ statusCode }, 'WhatsApp connection closed');
    this.socket = null;

    if (this.stopped) {
      return;
    }

    if (statusCode === DisconnectReason.restartRequired) {
      await this.connectSocket();
      return;
    }

    if (!shouldReconnect(statusCode)) {
      this.logger.error(
        { statusCode },
        'WhatsApp session logged out. Delete the session directory to relink.'
      );
      return;
    }

    this.scheduleReconnect();
  }

  private async handleMessages(messages: WAMessage[]) {
    for (const message of messages) {
      const incomingMessage = mapBaileysMessageToIncoming(message);

      if (!incomingMessage) {
        continue;
      }

      await this.incomingMessageHandler(incomingMessage);
    }
  }

  private scheduleReconnect() {
    if (!this.started || this.reconnectTimer) {
      return;
    }

    this.logger.info(
      { reconnectDelayMs: this.reconnectDelayMs },
      'Scheduling WhatsApp reconnection'
    );

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      void this.connectSocket();
    }, this.reconnectDelayMs);
  }
}
