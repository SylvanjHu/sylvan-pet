#!/usr/bin/env node
/**
 * Sylvan Pet Hook & CLI Notifier
 * Works with:
 *   1. Direct CLI:   node notify.mjs working "Claude Code · 编写代码"
 *   2. Claude Code:  node notify.mjs --claude-hook  (reads Hook JSON from stdin)
 *   3. Codex CLI:    node notify.mjs --codex-hook '<json>'
 * Fails silently (exit 0) if local hub is not running, so it never blocks your tools.
 */
const PORT = Number(process.env.SYLVAN_PET_PORT || 47921);
const ENDPOINT = `http://127.0.0.1:${PORT}/state`;

async function send(state, label, source) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 600);
    await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state, label, source }),
      signal: controller.signal
    });
    clearTimeout(timer);
  } catch {
    // Silent no-op when hub is offline
  }
}

async function readStdin() {
  if (process.stdin.isTTY) return '';
  let data = '';
  for await (const chunk of process.stdin) data += chunk;
  return data.trim();
}

async function main() {
  const args = process.argv.slice(2);

  if (args[0] === '--claude-hook') {
    const raw = await readStdin();
    let ev = {};
    try { ev = JSON.parse(raw || '{}'); } catch {}
    const name = ev.hook_event_name || args[1] || '';
    const tool = ev.tool_name ? ` (${ev.tool_name})` : '';
    if (name === 'UserPromptSubmit' || name === 'PreToolUse') {
      await send('working', `Claude Code · 执行中${tool}`, 'Claude Code');
    } else if (name === 'Stop' || name === 'SubagentStop') {
      await send('done', 'Claude Code · 任务完成', 'Claude Code');
    } else if (name === 'PostToolUseFailure') {
      await send('error', `Claude Code · 出错啦${tool}`, 'Claude Code');
    } else if (name === 'Notification') {
      await send('typing', 'Claude Code · 等你回复', 'Claude Code');
    }
    return;
  }

  if (args[0] === '--codex-hook') {
    let ev = {};
    try { ev = JSON.parse(args[1] || '{}'); } catch {}
    const type = ev.type || 'agent-turn-complete';
    if (type === 'agent-turn-complete') {
      await send('done', 'Codex · 回合完成', 'Codex');
    } else {
      await send('working', `Codex · ${type}`, 'Codex');
    }
    return;
  }

  const state = args[0] || 'idle';
  const label = args[1] || '';
  const source = args[2] || 'Terminal';
  await send(state, label, source);
}

main();
