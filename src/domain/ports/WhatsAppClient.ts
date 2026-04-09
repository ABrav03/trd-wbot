import type { IncomingMessage, OutgoingMessage } from '../entities/Message.js';

export type IncomingMessageHandler = (message: IncomingMessage) => Promise<void>;

export interface WhatsAppClient {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  onIncomingMessage(handler: IncomingMessageHandler): void;
  sendMessage(message: OutgoingMessage): Promise<void>;
}
