# OpenClaw Web UI Proxy Sample

Minimal example for using a custom browser UI with your local OpenClaw gateway without exposing the gateway token to client-side JavaScript.

## What this does

- Serves a tiny web UI at `/`
- Accepts browser requests at `POST /api/chat`
- Forwards to OpenClaw `POST /v1/chat/completions`
- Adds:
  - `Authorization: Bearer <token>`
  - `x-openclaw-session-key`

## Run

```bash
cd samples/openclaw-web-ui
cp .env.example .env
```

Set env vars (or export directly):

```bash
export PORT=3000
export OPENCLAW_BASE_URL=http://127.0.0.1:18789
export OPENCLAW_GATEWAY_TOKEN='YOUR_OPENCLAW_GATEWAY_TOKEN'
export OPENCLAW_SESSION_PREFIX=webui
```

Start server:

```bash
npm start
```

Open:

```text
http://localhost:3000
```

## API contract

Request:

```json
{
  "prompt": "Search for the best coffee shops near me",
  "sessionKey": "agent:main:webui:demo"
}
```

Response:

```json
{
  "sessionKey": "agent:main:webui:demo",
  "response": "...",
  "raw": {}
}
```

## Quick curl test against proxy

```bash
curl -sS -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Reply with exactly: proxy-ok"}'
```

# openclaw-web-ui

## Git Commit and Push Guide

Use this flow whenever you want to publish new changes safely.

```bash
# 1) See what changed
git status

# 2) Review diffs before committing
git diff

# 3) Stage files (all changes)
git add .

# 4) Create a commit
git commit -m "describe your change"

# 5) Push to GitHub
git push origin main
```

### Privacy checklist before push

- Keep real secrets only in `.env` (never commit `.env`).
- Use `.env.example` for placeholders only.
- Run `git status` and `git diff --staged` before every push.
- If you accidentally commit a secret, rotate it immediately.
