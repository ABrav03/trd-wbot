import helmet from '@fastify/helmet';
import Fastify from 'fastify';
import { healthRoutes } from '../adapters/http/health.route.js';
import { createWebhookRoutes } from '../adapters/http/webhook.route.js';
import { BaileysWhatsAppAdapter } from '../adapters/whatsapp/baileys.adapter.js';
import { MockWhatsAppAdapter } from '../adapters/whatsapp/mock.adapter.js';
import { BotService } from '../application/BotService.js';
import type { WhatsAppClient } from '../domain/ports/WhatsAppClient.js';
import { config } from './config.js';
import { logger } from './logger.js';

export type BuildServerOptions = {
  botService?: BotService;
  whatsappClient?: WhatsAppClient;
};

function createWhatsAppClient(): WhatsAppClient {
  switch (config.WHATSAPP_PROVIDER) {
    case 'mock':
      return new MockWhatsAppAdapter();
    case 'baileys':
      return new BaileysWhatsAppAdapter({
        logger: logger.child({ provider: 'baileys' }),
        sessionDir: config.SESSION_DIR,
      });
  }
}

async function createApplication(options: BuildServerOptions = {}) {
  const whatsappClient = options.whatsappClient ?? createWhatsAppClient();
  const botService = options.botService ?? new BotService(whatsappClient);
  whatsappClient.onIncomingMessage(async (message) => {
    logger.info({ from: message.from, body: message.body }, 'Message received');
    const outgoing = await botService.handleIncomingMessage(message);
    logger.info({ to: outgoing.to, text: outgoing.text }, 'Message sent');
  });

  const app = Fastify({
    loggerInstance: logger,
  });

  await app.register(helmet);
  await app.register(healthRoutes);
  await app.register(createWebhookRoutes(botService));

  return { app, whatsappClient };
}

export async function buildServer(options: BuildServerOptions = {}) {
  const { app } = await createApplication(options);

  return app;
}

export async function startServer(options: BuildServerOptions = {}) {
  const { app, whatsappClient } = await createApplication(options);

  try {
    await app.listen({ port: config.PORT, host: '0.0.0.0' });
    await whatsappClient.connect();
    logger.info({ port: config.PORT }, 'Server listening');
  } catch (err) {
    await whatsappClient.disconnect();
    await app.close();
    logger.fatal({ err }, 'Failed to start server');
    throw err;
  }

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down gracefully');
    await whatsappClient.disconnect();
    await app.close();
  };

  process.once('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
  process.once('SIGINT', () => {
    void shutdown('SIGINT');
  });

  return app;
}
