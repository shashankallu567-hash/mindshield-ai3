# MindShield AI — Emotional Wellness App

## Overview
Full-stack emotional wellness platform with AI chat, voice input, video-based facial emotion detection, Spotify music recommendations by mood, burnout risk analysis, dashboard analytics, and stress relief games.

## Architecture

### Frontend: `artifacts/mindshield/`
- React + Vite + TypeScript
- Routing: Wouter
- State: TanStack Query
- Animation: Framer Motion
- Charts: Recharts
- Dark theme with vibrant gradients (violet, cyan, pink)

### Backend: `artifacts/api-server/`
- Express + TypeScript
- OpenAI via Replit AI Integrations (`@workspace/integrations-openai-ai-server`)
- Model: `gpt-4o-mini` for chat, emotion analysis, video frame analysis
- Model: `gpt-4o-mini-transcribe` for audio transcription

### Database
- PostgreSQL via Drizzle ORM
- Table: `emotion_records` (id, message, emotion, hiddenEmotion, burnoutRisk, confidence, timestamp)

## API Routes (all at `/api/mindshield/`)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/analyze` | Analyze text message for emotion |
| POST | `/chat` | Conversational AI with emotion analysis |
| POST | `/analyze-frame` | Facial emotion from base64 video frame |
| GET | `/spotify-playlist?emotion=<e>` | Get Spotify playlist for emotion |
| GET | `/dashboard` | Full emotional analytics & history |
| POST | `/transcribe` | Audio transcription via Whisper |

## Pages

- `/chat` — AI Voice Companion: text/voice input, emotion analysis, Spotify embed, conversational AI
- `/video` — Video Emotion Detection: live camera feed, AI frame analysis every 4s
- `/dashboard` — Analytics: stability score, burnout level, emotion charts, history
- `/games` — Stress Relief: Breathing exercise, Calm Pop, Focus Dot

## Key Features

### AI Voice Chat (`Chat.tsx`)
- Voice input via browser SpeechRecognition API
- Conversational AI that actually answers user questions (not just detects emotion)
- Emotion badges with confidence %, burnout risk indicator
- Spotify playlist auto-suggested based on detected emotion
- Read-aloud button for AI responses (browser TTS)

### Video Emotion Detection (`VideoDetect.tsx`)
- Live camera feed via `getUserMedia`
- Frame captured every 4s → base64 JPEG → backend GPT-4o-mini vision
- Scanning overlay animation with corner brackets
- Real-time emotion overlay on video
- Detection history panel

### Dashboard (`Dashboard.tsx`)
- Stability score with radial chart
- Dominant emotion display
- Burnout risk level (HIGH/MEDIUM/LOW)
- 7-day wellness bar chart
- Emotion distribution pie chart
- Confidence timeline (line chart)
- Sortable history table

### Spotify Integration
- No OAuth needed — public playlist iframes
- Playlists mapped per emotion in `mindshield.ts`
- Emotions: joy, sadness, anger, fear, love, surprise, neutral

## Generated Code (do not edit manually)
- `lib/api-spec/openapi.yaml` — API schema
- `lib/api-zod/src/generated/` — Zod validation schemas
- `lib/api-client-react/src/generated/` — React Query hooks

## Environment Variables
- `DATABASE_URL` — PostgreSQL connection
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — Replit AI proxy URL
- `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI key
