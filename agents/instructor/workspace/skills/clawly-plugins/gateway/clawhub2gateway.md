# clawhub2gateway

OpenClaw plugin that wraps the **ClawHub CLI** as **Gateway WebSocket RPC methods**.

## What you get

Gateway methods (call via WS RPC):

- `clawhub2gateway.search`
- `clawhub2gateway.explore`
- `clawhub2gateway.install`
- `clawhub2gateway.update`
- `clawhub2gateway.list`
- `clawhub2gateway.inspect`
- `clawhub2gateway.star`
- `clawhub2gateway.unstar`

## Install on a gateway host

1) Install the ClawHub CLI (must be on PATH for the OpenClaw process):

```bash
npm i -g clawhub
```

2) Put this plugin on the gateway host and make it discoverable. Common options:

- **Workspace plugin**: copy this folder to `<workspace>/.openclaw/extensions/clawhub2gateway/`
  with `index.ts` + `openclaw.plugin.json`
- **Config path**: set `plugins.load.paths` to the plugin folder path

3) Enable the plugin in your `openclaw.json`:

```json5
{
  "plugins": {
    "enabled": true,
    "entries": {
      "clawhub2gateway": { "enabled": true, "config": {} }
    }
  }
}
```

## Plugin config

Configured under `plugins.entries.clawhub2gateway.config`:

- `bin` (string, default: `"clawhub"`): command to execute
- `defaultDir` (string, default: `"skills"`): default `--dir`
- `defaultNoInput` (boolean, default: `true`): default `--no-input`
- `defaultTimeoutMs` (number, default: `60000`)
- `configPath` (string, optional): sets `CLAWHUB_CONFIG_PATH`. Defaults to
  `<OPENCLAW_STATE_DIR>/clawhub/config.json` when state dir is known.

## Call examples (RPC params)

Install:

```json
{ "method": "clawhub2gateway.install", "params": { "slug": "my-skill-pack" } }
```

Explore:

```json
{ "method": "clawhub2gateway.explore", "params": { "limit": 50, "sort": "trending", "json": true } }
```
