# trd-wbot

WhatsApp bot backend — containerized, portable, ready for development and production.

## Quick start

### Prerequisites

- Docker Desktop (Windows) or Docker Engine (Linux)
- `make` (via Git Bash, WSL, or native on Linux/Mac)
- Node.js 20+ (only for local development without Docker)

### Setup

```bash
# 1. Clone and enter the repo
git clone <repo-url> && cd trd-wbot

# 2. Create your environment file
cp .env.example .env
# Edit .env as needed

# 3. Start with Docker (development mode with hot reload)
make up
```

### Verify it's working

```bash
# Health check
curl http://localhost:3000/health
# Expected: {"status":"ok","uptime":N,"timestamp":"..."}

# Or use make
make health
```

## Available commands

```bash
make help         # List all commands
make up           # Start dev environment
make up-prod      # Start production environment
make down         # Stop containers
make logs         # Follow logs
make test         # Run tests
make lint         # Lint code
make typecheck    # TypeScript type check
make shell        # Shell into running container
```

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | Runtime environment |
| `PORT` | `3000` | HTTP server port |
| `LOG_LEVEL` | `info` | Log level (trace/debug/info/warn/error/fatal) |
| `WHATSAPP_PROVIDER` | `mock` | WhatsApp backend: `mock` or `baileys` |
| `SESSION_DIR` | `/app/sessions` | Session persistence directory |

## Architecture

```
src/
├── domain/          # Pure business logic, entities, ports (interfaces)
├── application/     # Use case orchestration
├── adapters/        # Concrete implementations (HTTP, WhatsApp)
└── infrastructure/  # Config, logger, server bootstrap
```

The WhatsApp provider is abstracted behind an interface (`IWhatsAppProvider`).
Switch from `mock` to `baileys` (or Meta Cloud API) via `WHATSAPP_PROVIDER` env var.

## Development

```bash
# Install dependencies locally
make install

# Run tests
make test

# Type check
make typecheck

# Lint
make lint
```

## Docker

```bash
# Build production image
make docker-build

# Production mode (no hot reload, no source mount)
make up-prod

# View logs
make logs

# Restart
make restart
```

## Migrating to Linux server

1. Copy the repo to the server
2. Copy your `.env` file (never commit it)
3. `docker compose -f docker-compose.yml up -d`

No changes required — the image is Linux-native (Alpine).
