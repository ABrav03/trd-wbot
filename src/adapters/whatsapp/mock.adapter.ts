import type { IncomingMessage, OutgoingMessage } from '../../domain/entities/Message.js';
import type { IncomingMessageHandler, WhatsAppClient } from '../../domain/ports/WhatsAppClient.js';

export class MockWhatsAppAdapter implements WhatsAppClient {
  private incomingMessageHandler: IncomingMessageHandler = async () => {};
  readonly sentMessages: OutgoingMessage[] = [];

  async connect() {}

  async disconnect() {}

  onIncomingMessage(handler: IncomingMessageHandler) {
    this.incomingMessageHandler = handler;
  }

  async simulateIncomingMessage(message: IncomingMessage) {
    await this.incomingMessageHandler(message);
  }

  async sendMessage(message: OutgoingMessage) {
    this.sentMessages.push(message);
  }
}
