/**
 * Стеля витрат на рівні застосунку та Шар 2 обмеження частоти запитів (крок 06 Лабораторної 4).
 * - перевірка checkDailyBudget ПЕРЕД викликом моделі
 * - облік recordUsage(totalUsage) ПІСЛЯ виклику моделі (поля number | undefined -> ?? 0)
 * - зберігається у спільному JSON-сторі (або Upstash Redis у продакшні), а не в Map одного інстанса
 */
import type { LanguageModelUsage } from 'ai';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export interface DayCounters {
  readonly date: string;
  readonly requests: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface DayLimits {
  readonly requests: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
}

/**
 * Ліміти свідомо нижчі за добову квоту безкоштовного рівня Gemini API з AI Studio
 * (250 RPD / 250 000 TPM для gemini-2.5-flash станом на 2026-11-26), із запасом на запити в польоті.
 */
export const LIMITS: DayLimits = {
  requests: 200,
  inputTokens: 1_000_000,
  outputTokens: 200_000,
};

const DEFAULT_COUNTER_FILE =
  process.env.BUDGET_COUNTER_FILE ?? 'docs/lab4/traces/daily-counters.json';

export async function loadCounters(
  date: string,
  storePath = DEFAULT_COUNTER_FILE,
): Promise<DayCounters> {
  if (!existsSync(/*turbopackIgnore: true*/ storePath)) {
    return { date, requests: 0, inputTokens: 0, outputTokens: 0 };
  }
  try {
    const all = JSON.parse(
      readFileSync(/*turbopackIgnore: true*/ storePath, 'utf8'),
    ) as Record<string, DayCounters>;
    return all[date] ?? { date, requests: 0, inputTokens: 0, outputTokens: 0 };
  } catch {
    return { date, requests: 0, inputTokens: 0, outputTokens: 0 };
  }
}

export async function saveCounters(
  c: DayCounters,
  storePath = DEFAULT_COUNTER_FILE,
): Promise<void> {
  mkdirSync(/*turbopackIgnore: true*/ dirname(storePath), { recursive: true });
  let all: Record<string, DayCounters> = {};
  if (existsSync(/*turbopackIgnore: true*/ storePath)) {
    try {
      all = JSON.parse(
        readFileSync(/*turbopackIgnore: true*/ storePath, 'utf8'),
      ) as Record<string, DayCounters>;
    } catch {
      all = {};
    }
  }
  all[c.date] = c;
  writeFileSync(/*turbopackIgnore: true*/ storePath, `${JSON.stringify(all, null, 2)}\n`, 'utf8');
}

export async function checkDailyBudget(
  limits: DayLimits = LIMITS,
  opts: { date?: string; storePath?: string } = {},
): Promise<{ ok: boolean; reason?: 'requests' | 'input_tokens' | 'output_tokens'; counters: DayCounters }> {
  const date = opts.date ?? new Date().toISOString().slice(0, 10);
  const c = await loadCounters(date, opts.storePath);
  if (c.requests >= limits.requests) return { ok: false, reason: 'requests', counters: c };
  if (c.inputTokens >= limits.inputTokens) return { ok: false, reason: 'input_tokens', counters: c };
  if (c.outputTokens >= limits.outputTokens) return { ok: false, reason: 'output_tokens', counters: c };
  return { ok: true, counters: c };
}

/** Після прогону: агентний цикл звітує totalUsage, а не usage одного кроку. */
export async function recordUsage(
  u: Pick<LanguageModelUsage, 'inputTokens' | 'outputTokens'>,
  opts: { date?: string; storePath?: string } = {},
): Promise<DayCounters> {
  const date = opts.date ?? new Date().toISOString().slice(0, 10);
  const c = await loadCounters(date, opts.storePath);
  const updated: DayCounters = {
    date,
    requests: c.requests + 1,
    // Кожне поле usage оголошене як number | undefined — звідси ?? 0
    inputTokens: c.inputTokens + (u.inputTokens ?? 0),
    outputTokens: c.outputTokens + (u.outputTokens ?? 0),
  };
  await saveCounters(updated, opts.storePath);
  return updated;
}
