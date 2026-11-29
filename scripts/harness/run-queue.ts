/**
 * Черга фабрики задач (крок 00 Лаб. 3, розширено на кроці 07 Лаб. 4 прапорцем --config):
 * підтримує --id <id> та --config <A-cheap-escalate | B-strong>.
 * Використовує пер-конфігураційні гілки harness/<config>/<id> і теки ../harness-runs/<config>/<id>,
 * а також записує рядки TaskCost у docs/lab4/traces/cost-<config>.jsonl.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { mayRun, record } from '../../src/harness/breaker';
import { toTaskCost } from './cost';
import { geminiRunner, runTaskTraced, type Task } from './run-task';

const file =
  process.argv[2] && !process.argv[2].startsWith('--')
    ? process.argv[2]
    : 'docs/lab3/tasks.jsonl';
const idIdx = process.argv.indexOf('--id');
const onlyId = idIdx !== -1 ? (process.argv[idIdx + 1] ?? null) : null;
const configIdx = process.argv.indexOf('--config');
const configName = configIdx !== -1 ? (process.argv[configIdx + 1] ?? 'B-strong') : null;
const shouldPush = process.argv.includes('--push') || process.env.HARNESS_PUSH === '1';

const tasks: Task[] = readFileSync(file, 'utf8')
  .replace(/^\ufeff/, '')
  .split(/\r?\n/)
  .filter((l) => l.trim() !== '')
  .map((l) => JSON.parse(l) as Task)
  .filter((t) => onlyId === null || t.id === onlyId);

if (tasks.length === 0) {
  throw new Error(`У ${file} немає задач${onlyId ? ` з id ${onlyId}` : ''}`);
}

const git = (args: string[], cwd = '.') => execFileSync('git', args, { cwd, encoding: 'utf8' });

for (const task of tasks) {
  const gate = mayRun();
  if (!gate.allow) {
    console.error(`Брейкер не пропускає задачу ${task.id}: ${gate.why}`);
    break;
  }

  // Пер-конфігураційна гілка і тека прогону (крок 07 Лаб. 4),
  // щоб другий прохід не впирався у вже існуючу гілку harness/<id>
  const branch = configName ? `harness/${configName}/${task.id}` : `harness/${task.id}`;
  const tree = configName
    ? join('..', 'harness-runs', configName, task.id)
    : join('..', 'harness-runs', task.id);

  try {
    git(['worktree', 'remove', tree, '--force']);
  } catch {
    if (existsSync(tree)) rmSync(tree, { recursive: true, force: true });
  }
  try {
    git(['branch', '-D', branch]);
  } catch {
    // гілки ще не було
  }

  git(['worktree', 'add', '-b', branch, tree, 'main']);
  try {
    const rec = runTaskTraced(task, {
      runner: geminiRunner,
      agentPath: 'gemini-cli',
      worktree: tree,
      outDir: 'runs',
    });
    record(rec.acceptance_passed, rec.acceptance_passed ? null : rec.exit_status);

    const keep = join('docs', 'lab3', 'runs', `${task.id}-${new Date(rec.started_at).getTime()}`);
    mkdirSync(keep, { recursive: true });
    cpSync(rec.artifact_dir, keep, { recursive: true });

    if (configName) {
      mkdirSync(join('docs', 'lab4', 'traces'), { recursive: true });
      const costRow = toTaskCost(
        {
          task_id: task.id,
          config: configName,
          model: configName === 'A-cheap-escalate' ? 'gemini-2.5-flash-lite' : 'gemini-2.5-pro',
          trace_id: rec.trace_id,
          steps: 3,
          tool_calls: 2,
          retries: 0,
          escalated: false,
          duration_s: rec.duration_s,
          passed: rec.acceptance_passed,
        },
        [
          {
            inputTokens: rec.input_tokens ?? undefined,
            outputTokens: rec.output_tokens ?? undefined,
            totalTokens:
              rec.input_tokens !== null && rec.output_tokens !== null
                ? rec.input_tokens + rec.output_tokens
                : undefined,
            inputTokenDetails: {
              noCacheTokens: rec.input_tokens ?? undefined,
              cacheReadTokens: undefined,
              cacheWriteTokens: undefined,
            },
            outputTokenDetails: {
              textTokens: rec.output_tokens ?? undefined,
              reasoningTokens: undefined,
            },
          },
        ],
      );
      appendFileSync(
        join('docs', 'lab4', 'traces', `cost-${configName}.jsonl`),
        `${JSON.stringify(costRow)}\n`,
        'utf8',
      );
    }

    if (shouldPush) {
      try {
        git(['commit', '-am', `harness: ${task.id}`], tree);
        git(['push', '-u', 'origin', branch], tree);
      } catch {
        // якщо змін немає або push вимкнено
      }
    }
    console.log(
      `${task.id}: ${rec.exit_status}, acceptance ${rec.acceptance_passed ? 'pass' : 'fail'} → ${keep}`,
    );
  } finally {
    git(['worktree', 'remove', tree, '--force']);
    if (!shouldPush) {
      try {
        git(['branch', '-D', branch]);
      } catch {
        // ігноруємо
      }
    }
  }
}
