/**
 * Strip leading log lines from `openclaw ... --json` output.
 *
 * OpenClaw CLI may emit log lines (with or without ANSI colors / timestamps)
 * before the actual JSON payload:
 *
 *   11:40:09 [plugins] echo: registered /clawly_echo command
 *   \x1b[35m[plugins] tool: registered clawly_send_app_push agent tool
 *   [{"id":"clawly-plugins", ...}]
 *
 * It may also emit a "Config warnings" box using box-drawing characters
 * (│, ◇, ├, ─, ╮, ╯) between log lines and the JSON body.
 *
 * This function strips ANSI escape sequences, drops every leading line that
 * is not JSON (log prefixes, warning boxes, blank lines), and returns the
 * remaining text (the JSON body).
 */

const ANSI_RE = /\x1b\[[0-9;]*m/g
const JSON_START_RE = /^\{|^\[$|^\[[\s\][{"]/

export function stripCliLogs(output: string): string {
  const cleaned = output.replace(ANSI_RE, '')
  const lines = cleaned.split('\n')
  const firstJson = lines.findIndex((line) => JSON_START_RE.test(line))
  if (firstJson === -1) return ''
  return lines.slice(firstJson).join('\n').trim()
}
