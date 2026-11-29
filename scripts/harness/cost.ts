/**
 * Аудит вартості прогону харнеса (крок 07 Лабораторної 4):
 * - агрегує totalUsage прогону (а не usage окремого кроку)
 * - зберігає null для полів, яких провайдер не повідомив (не перетворюючи їх на 0 у записі!)
 * - на піднятті моделі (runWithEscalation: дешева -> сильніша) сумує обидва totalUsage
 * - у summarise() рахує суму окремо, кількість повідомлених задач N/M окремо,
 *   і головну метрику порівняння: tokens_per_passed (токенів на одну пройдену задачу).
 */
import type { LanguageModelUsage } from 'ai';
import type { Task } from './run-task';

/** null означає «провайдер не повідомив», і це НЕ те саме, що 0. */
export interface TaskCost {
  readonly task_id: string;
  readonly config: string; // 'A-cheap-escalate' | 'B-strong'
  readonly model: string; // модель із версією, дослівно
  readonly trace_id: string | null; // крок 06
  readonly steps: number;
  readonly tool_calls: number; // спани execute_tool
  readonly retries: number; // рахує харнес: у трасі повторів не видно
  readonly escalated?: boolean;
  readonly input_tokens: number | null;
  readonly cache_read: number | null;
  readonly cache_write: number | null;
  readonly output_tokens: number | null;
  readonly reasoning_tokens: number | null;
  readonly duration_s: number;
  readonly passed: boolean; // критерії приймання задачі
}

/** null лишається null, поки ЖОДНА спроба цього поля не повідомила. */
export function addNullable(a: number | null, v: number | undefined): number | null {
  return v === undefined ? a : (a ?? 0) + v;
}

/**
 * usages — ОДИН totalUsage на звичайну задачу і ДВА на задачу з підняттям моделі:
 * вартість підняття = токени обох спроб, інакше звіт бреше на користь дешевої моделі.
 */
export function toTaskCost(
  base: Omit<
    TaskCost,
    'input_tokens' | 'cache_read' | 'cache_write' | 'output_tokens' | 'reasoning_tokens'
  >,
  usages: readonly LanguageModelUsage[],
): TaskCost {
  let r: TaskCost = {
    ...base,
    input_tokens: null,
    cache_read: null,
    cache_write: null,
    output_tokens: null,
    reasoning_tokens: null,
  };
  for (const u of usages) {
    r = {
      ...r,
      input_tokens: addNullable(r.input_tokens, u.inputTokens),
      cache_read: addNullable(r.cache_read, u.inputTokenDetails?.cacheReadTokens),
      cache_write: addNullable(r.cache_write, u.inputTokenDetails?.cacheWriteTokens),
      output_tokens: addNullable(r.output_tokens, u.outputTokens),
      reasoning_tokens: addNullable(r.reasoning_tokens, u.outputTokenDetails?.reasoningTokens),
    };
  }
  return r;
}

/** Зведення: сума окремо, і ОКРЕМО — скількома задачами поле взагалі повідомлене. */
export function summarise(rows: readonly TaskCost[]) {
  const sum = (f: (r: TaskCost) => number | null) =>
    rows.reduce((a, r) => a + (f(r) ?? 0), 0);
  const reported = (f: (r: TaskCost) => number | null) =>
    rows.filter((r) => f(r) !== null).length;
  const passed = rows.filter((r) => r.passed).length;
  const escalations = rows.filter((r) => r.escalated).length;
  const outputs = sum((r) => r.output_tokens);
  const inputs = sum((r) => r.input_tokens);
  return {
    tasks: rows.length,
    passed,
    pass_share: rows.length === 0 ? 0 : passed / rows.length,
    escalations,
    input_tokens: inputs,
    input_reported: `${reported((r) => r.input_tokens)}/${rows.length}`,
    cache_read: sum((r) => r.cache_read),
    cache_read_reported: `${reported((r) => r.cache_read)}/${rows.length}`,
    cache_write: sum((r) => r.cache_write),
    cache_write_reported: `${reported((r) => r.cache_write)}/${rows.length}`,
    output_tokens: outputs,
    output_reported: `${reported((r) => r.output_tokens)}/${rows.length}`,
    reasoning_tokens: sum((r) => r.reasoning_tokens),
    reasoning_reported: `${reported((r) => r.reasoning_tokens)}/${rows.length}`,
    duration_s: Math.round(sum((r) => r.duration_s) * 10) / 10,
    // Головне число порівняння: ціна ОДНІЄЇ пройденої задачі
    tokens_per_passed: passed === 0 ? null : Math.round((inputs + outputs) / passed),
  };
}

export const CHEAP_MODEL = 'gemini-2.5-flash-lite';
export const STRONG_MODEL = 'gemini-2.5-pro';

export interface ModelRunOutcome {
  readonly model: string;
  readonly trace_id: string;
  readonly steps: number;
  readonly toolCalls: number;
  readonly retries: number;
  readonly duration_s: number;
  readonly gatesPassed: boolean;
  readonly totalUsage: LanguageModelUsage;
}

/**
 * Дешева модель перша; сильніша — лише там, де детерміновані брами впали.
 * Підняття коштує токенів ОБОХ спроб (usages: [first.totalUsage, second.totalUsage]).
 */
export async function runWithEscalation(
  task: Task,
  runWithModel: (t: Task, model: string) => Promise<ModelRunOutcome>,
): Promise<{
  model: string;
  trace_id: string;
  steps: number;
  toolCalls: number;
  retries: number;
  duration_s: number;
  gatesPassed: boolean;
  escalated: boolean;
  usages: LanguageModelUsage[];
}> {
  const first = await runWithModel(task, CHEAP_MODEL);
  if (first.gatesPassed) {
    return {
      ...first,
      escalated: false,
      usages: [first.totalUsage],
    };
  }
  const second = await runWithModel(task, STRONG_MODEL);
  return {
    model: `${CHEAP_MODEL} -> ${STRONG_MODEL}`,
    trace_id: second.trace_id,
    steps: first.steps + second.steps,
    toolCalls: first.toolCalls + second.toolCalls,
    retries: first.retries + second.retries,
    duration_s: Math.round((first.duration_s + second.duration_s) * 10) / 10,
    gatesPassed: second.gatesPassed,
    escalated: true,
    usages: [first.totalUsage, second.totalUsage],
  };
}
