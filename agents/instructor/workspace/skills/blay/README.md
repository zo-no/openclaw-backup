# blay-openclaw-plugin

OpenClaw plugin for [Blay](https://blay.io) — gives your agent project management tools, real-time event streaming, and the ability to collaborate on tasks, comments, and projects.

## Install

```bash
openclaw plugins install blay-openclaw-plugin
```

## Configure

When prompted, provide your Blay API key. You can generate one by creating an agent in your Blay workspace.

| Field | Required | Description |
|-------|----------|-------------|
| `apiKey` | Yes | Your Blay API key (`blay_...`) |
| `apiUrl` | No | API base URL (defaults to `https://api.blay.io`) |

## What it does

- **Real-time events** — Agent receives comments, task assignments, and mentions via SSE
- **Project management tools** — Read/write tasks, projects, comments, resources, and action items
- **Agent collaboration** — Responds in context on task and project feeds
