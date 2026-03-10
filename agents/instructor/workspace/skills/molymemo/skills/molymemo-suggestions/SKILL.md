---
name: molymemo-suggestions
description: "Use when preparing a MolyMemo push message, or when the user wants to act on a MolyMemo suggestion. Reads the original AI chat sessions to gather concrete context — specific details, user preferences, and quality bar — so the output matches what the user actually discussed."
globs:
  - "molymemo/molymemo-suggestions.json"
  - "molymemo/chat-data/**"
  - "memory/molymemo/**"
---

# MolyMemo Suggestions Skill

MolyMemo syncs the user's AI chat sessions (ChatGPT, Gemini, DeepSeek, etc.) and generates proactive suggestions for what OpenClaw can do next.

## When to Use

- **Before composing a MolyMemo push message** — read the original sessions to include concrete details, not just summaries
- **When the user acts on a suggestion** — e.g. "yes, let's do that", "tell me more", "start the monitoring"
- **When the user references a topic** that may have come from a MolyMemo suggestion

## How to Act on a Suggestion

1. **Read** `molymemo/molymemo-suggestions.json` — find the matching suggestion by name, keywords, or topic
2. **Use** `context[].summary` as your primary background — it's designed to be self-sufficient
3. **Read the original conversation** at `molymemo/chat-data/{context[].sessionPath}` — extract the user's implicit preferences:
   - **Format**: tables, bullet points, structured reports, or plain prose?
   - **Style**: concise vs detailed, casual vs formal, Chinese vs English?
   - **Quality bar**: did they push for specifics, request data, or reject vague answers?
   - **Scope**: broad overview or narrow deep dive?
4. **Search memory**: use `memory_search` for related insights from `memory/molymemo/`
5. **Execute** matching those preferences — don't ask the user to re-explain what they already discussed in their AI chat
