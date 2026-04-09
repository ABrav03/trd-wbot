import helmet from '@fastify/helmet';
import Fastify from 'fastify';
import { healthRoutes } from '../adapters/http/health.route.js';
import { config } from './config.js';
import { logger } from './logger.js';

export async function buildServer() {
  const app = Fastify({
    loggerInstance: logger,
  });

  await app.register(helmet);
  await app.register(healthRoutes);

  return app;
}

export async function startServer() {
  const app = await buildServer();

  try {
    await app.listen({ port: config.PORT, host: '0.0.0.0' });
    logger.info({ port: config.PORT }, 'Server listening');
  } catch (err) {
    logger.fatal({ err }, 'Failed to start server');
    process.exit(1);
  }

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down gracefully');
    await app.close();
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  return app;
}
