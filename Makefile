.PHONY: help build up down logs restart test lint typecheck clean shell

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies
	npm ci

build: ## Build TypeScript
	npm run build

docker-build: ## Build Docker image
	docker compose build

up: ## Start containers (dev mode)
	docker compose up

up-prod: ## Start containers (production mode, no override)
	docker compose -f docker-compose.yml up -d

down: ## Stop containers
	docker compose down

logs: ## Follow container logs
	docker compose logs -f wbot

restart: ## Restart wbot container
	docker compose restart wbot

test: ## Run tests
	npm run test

lint: ## Run linter
	npm run lint

lint-fix: ## Fix linting issues
	npm run lint:fix

typecheck: ## Type check
	npm run typecheck

clean: ## Remove dist and node_modules
	rm -rf dist node_modules

shell: ## Open shell in running container
	docker compose exec wbot sh

health: ## Check health endpoint
	curl -s http://localhost:3000/health | python3 -m json.tool || curl -s http://localhost:3000/health
