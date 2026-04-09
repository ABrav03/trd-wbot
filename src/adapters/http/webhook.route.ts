import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { BotService } from '../../application/BotService.js';

const incomingMessageSchema = z.object({
  from: z.string().min(1),
  body: z.string().min(1),
  timestamp: z.number().int().nonnegative(),
});

export function createWebhookRoutes(botService: BotService) {
  return async function webhookRoutes(app: FastifyInstance) {
    app.post('/webhook', async (request, reply) => {
      const parsed = incomingMessageSchema.safeParse(request.body);

      if (!parsed.success) {
        return reply.status(400).send({
          error: 'Invalid webhook payload',
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const outgoingMessage = await botService.handleIncomingMessage(parsed.data);

      return reply.status(202).send({
        status: 'accepted',
        message: outgoingMessage,
      });
    });
  };
}
