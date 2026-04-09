import type { IncomingMessage, OutgoingMessage } from '../domain/entities/Message.js';
import type { WhatsAppClient } from '../domain/ports/WhatsAppClient.js';

export class BotService {
  constructor(private readonly whatsappClient: WhatsAppClient) {}

  async handleIncomingMessage(message: IncomingMessage) {
    const outgoingMessage: OutgoingMessage = {
      to: message.from,
      text: `Echo: ${message.body}`,
    };

    await this.whatsappClient.sendMessage(outgoingMessage);

    return outgoingMessage;
  }
}
