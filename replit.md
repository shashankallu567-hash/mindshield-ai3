# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI via Replit AI Integrations (for emotion detection)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── mindshield/         # MindShield AI frontend (React + Vite)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── integrations-openai-ai-server/ # OpenAI integration server lib
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, scripts)
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## MindShield AI App

### Features
- **Mind Chat** (`/`): Chatbot interface with real-time emotion detection and burnout risk
- **Analytics** (`/dashboard`): Dashboard with stability score, emotion charts, history table
- **Stress Relief** (`/games`): 3 mini games — Breathing Bubble, Calm Pop, Focus Dot

### Emotion Detection
- Uses OpenAI GPT-5-mini via Replit AI Integrations for primary detection
- Falls back to keyword-based detection if AI is unavailable
- Detects: joy, sadness, anger, fear, love, surprise, neutral
- Hidden emotion detection for stress keywords

### Burnout Risk
- HIGH: fear, sadness, anger
- MEDIUM: neutral
- LOW: joy, love, surprise

### API Endpoints
- `POST /api/mindshield/analyze` — analyze message, returns emotion + burnout risk
- `GET /api/mindshield/dashboard` — returns emotion history and analytics

### Database Schema
- `emotion_records` table: id, message, emotion, hidden_emotion, burnout_risk, confidence, timestamp

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- Run codegen: `pnpm --filter @workspace/api-spec run codegen`
- Push DB schema: `pnpm --filter @workspace/db run push`

## Packages

### `artifacts/mindshield` (`@workspace/mindshield`)
React + Vite frontend. Routes: `/` (chat), `/dashboard`, `/games`. Uses recharts for charts, framer-motion for animations.

### `artifacts/api-server` (`@workspace/api-server`)
Express 5 API server. Routes in `src/routes/`. Uses `@workspace/api-zod` for validation and `@workspace/db` for persistence.

### `lib/db` (`@workspace/db`)
Database layer using Drizzle ORM with PostgreSQL.

### `lib/integrations-openai-ai-server` (`@workspace/integrations-openai-ai-server`)
OpenAI client configured for Replit AI Integrations proxy.
