/**
 * Оркестратор мультиагентного розгалуження (крок 03 Лабораторної 4):
 * - паралельні читальні гілки (Promise.allSettled + AbortController + isStepCount)
 * - подвійна перевірка бюджету: перед раундом і на fan-in
 * - верифікатор іншої родини моделей на fan-in через isBlocked із Лаб. 3
 * - єдина смуга запису (звідник) після проходження fan-in брами
 */
import { generateText, isStepCount } from 'ai';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

import { isBlocked } from '../verify/schema';
import { add, addLost, empty, tokensUsed, type Budget, type Spent, type Usage } from './budget';

type Model = Parameters<typeof generateText>[0]['model'];
export type VerificationReport = Parameters<typeof isBlocked>[0];

export type Branch = { lane: string; prompt: string };
export type BranchOut = { lane: string; text: string };
export type Stop = 'none' | 'token-ceiling' | 'turn-budget' | 'wall-clock';

export type BranchRunner = (args: {
  branch: Branch;
  taskId: string;
  stepsPerBranch: number;
  abortSignal: AbortSignal;
}) => Promise<{ text: string; usage: Usage }>;

export async function fanOut(opts: {
  model?: Model;
  readOnlyTools?: Parameters<typeof generateText>[0]['tools'];
  rounds: Branch[][];
  budget: Budget;
  taskId: string;
  runner?: BranchRunner;
  stopLogPath?: string;
}): Promise<{ out: BranchOut[]; spent: Spent; wallMs: number; stop: Stop; failed: string[] }> {
  const { budget } = opts;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), budget.wallClockMs);
  const wall0 = performance.now(); // ЧАС ДО ВІДПОВІДІ — лише звідси
  let spent = empty();
  const out: BranchOut[] = [];
  const failed: string[] = [];
  let stop: Stop = 'none';

  /**
   * Перевірка меж. Викликається і ПЕРЕД раундом, і ПІСЛЯ нього (на fan-in) —
   * інакше при одному раунді стеля токенів не спрацює ніколи.
   */
  const over = (next: number): Stop => {
    if (ac.signal.aborted) return 'wall-clock';
    if (spent.calls + next > budget.maxTurns) return 'turn-budget';
    if (tokensUsed(spent) >= budget.tokenCeiling) return 'token-ceiling';
    return 'none';
  };

  try {
    rounds: for (const [i, round] of opts.rounds.entries()) {
      if (round.length > budget.maxBranches) {
        throw new Error(`раунд ${i}: гілок ${round.length}, межа ${budget.maxBranches}`);
      }
      stop = over(round.length);
      if (stop !== 'none') {
        logStop(opts.taskId, stop, i, spent, opts.stopLogPath);
        break rounds;
      }

      const settled = await Promise.allSettled(
        round.map(async (b) => {
          const t0 = performance.now();
          try {
            if (opts.runner) {
              const r = await opts.runner({
                branch: b,
                taskId: opts.taskId,
                stepsPerBranch: budget.stepsPerBranch,
                abortSignal: ac.signal,
              });
              if (ac.signal.aborted) {
                throw new Error('Aborted by wallClockMs');
              }
              return {
                ok: true as const,
                lane: b.lane,
                text: r.text,
                usage: r.usage,
                ms: performance.now() - t0,
              };
            }
            if (!opts.model) {
              throw new Error('Model or runner is required for fanOut');
            }
            const r = await generateText({
              model: opts.model,
              prompt: b.prompt,
              ...(opts.readOnlyTools ? { tools: opts.readOnlyTools } : {}),
              stopWhen: [isStepCount(budget.stepsPerBranch)],
              abortSignal: ac.signal,
              telemetry: {
                isEnabled: true,
                functionId: `${opts.taskId}/${b.lane}`, // → gen_ai.agent.name
                recordInputs: false,
                recordOutputs: false,
              },
            });
            return {
              ok: true as const,
              lane: b.lane,
              text: r.text,
              usage: r.totalUsage,
              ms: performance.now() - t0,
            };
          } catch {
            // Скасована або впала гілка теж списала хід із квоти
            return { ok: false as const, lane: b.lane, ms: performance.now() - t0 };
          }
        }),
      );

      for (const [j, s] of settled.entries()) {
        if (s.status !== 'fulfilled') {
          failed.push(round[j]?.lane ?? 'unknown');
          spent = addLost(spent, 0);
          continue;
        }
        if (s.value.ok) {
          spent = add(spent, s.value.usage, s.value.ms);
          out.push({ lane: s.value.lane, text: s.value.text });
        } else {
          failed.push(s.value.lane); // звід мусить побачити, чого немає
          spent = addLost(spent, s.value.ms);
        }
      }

      // ДРУГА перевірка: fan-in бачить межі ще до того, як почнеться звід.
      stop = over(0);
      if (stop !== 'none') {
        logStop(opts.taskId, stop, i, spent, opts.stopLogPath);
        break rounds;
      }
    }
  } finally {
    clearTimeout(timer);
  }

  return { out, spent, wallMs: performance.now() - wall0, stop, failed };
}

export function logStop(
  taskId: string,
  limit: Stop,
  round: number,
  spent: Spent,
  stopLogPath = 'docs/lab4/traces/budget-stop.jsonl',
): void {
  mkdirSync('docs/lab4/traces', { recursive: true });
  appendFileSync(
    stopLogPath,
    `${JSON.stringify({ at: new Date().toISOString(), taskId, limit, round, spent })}\n`,
    'utf8',
  );
}

/**
 * Fan-in + Звідник + Верифікатор іншої родини + Єдина смуга запису.
 * Правило зупинки: якщо спрацював бюджет або впала гілка чи верифікатор вернув !pass (isBlocked),
 * падаємо закрито (fail-closed) або явно позначаємо частковий результат із переліком відсутніх смуг,
 * ніколи не видаючи неповний звід за повний.
 */
export async function synthesizeAndVerify(opts: {
  taskId: string;
  fanOutResult: Awaited<ReturnType<typeof fanOut>>;
  budget: Budget;
  synthesize: (branches: BranchOut[]) => Promise<{ summary: string; usage: Usage }>;
  verify: (summary: string, branches: BranchOut[]) => Promise<{
    report: VerificationReport;
    usage: Usage;
    verifierModel: string;
  }>;
  outputPath?: string;
}): Promise<{
  ok: boolean;
  blockedReason?: string;
  summary: string | null;
  spent: Spent;
  wallMs: number;
  stop: Stop;
  failedLanes: string[];
  verifierModel?: string;
}> {
  let { spent, stop } = opts.fanOutResult;
  const { out, failed, wallMs } = opts.fanOutResult;

  // Якщо бюджет спрацював уже на читальних раундах або немає всіх гілок — падаємо закрито
  if (stop !== 'none') {
    return {
      ok: false,
      blockedReason: `budget_stopped:${stop}`,
      summary: null,
      spent,
      wallMs,
      stop,
      failedLanes: failed,
    };
  }
  if (failed.length > 0) {
    return {
      ok: false,
      blockedReason: `failed_lanes:${failed.join(',')}`,
      summary: null,
      spent,
      wallMs,
      stop,
      failedLanes: failed,
    };
  }

  // Перевіряємо, чи вистачає бюджету ходів на звідник (+1) і верифікатор (+1)
  if (spent.calls + 2 > opts.budget.maxTurns) {
    stop = 'turn-budget';
    logStop(opts.taskId, stop, 1, spent);
    return {
      ok: false,
      blockedReason: 'budget_stopped:turn-budget',
      summary: null,
      spent,
      wallMs,
      stop,
      failedLanes: failed,
    };
  }

  const tSynth = performance.now();
  const synthRes = await opts.synthesize(out);
  spent = add(spent, synthRes.usage, performance.now() - tSynth);

  if (tokensUsed(spent) >= opts.budget.tokenCeiling) {
    stop = 'token-ceiling';
    logStop(opts.taskId, stop, 1, spent);
    return {
      ok: false,
      blockedReason: 'budget_stopped:token-ceiling',
      summary: null,
      spent,
      wallMs,
      stop,
      failedLanes: failed,
    };
  }

  // Верифікатор на fan-in (інша родина моделей, без інструментів)
  const tVer = performance.now();
  const verRes = await opts.verify(synthRes.summary, out);
  spent = add(spent, verRes.usage, performance.now() - tVer);

  if (isBlocked(verRes.report)) {
    return {
      ok: false,
      blockedReason: 'verifier_blocked',
      summary: null,
      spent,
      wallMs,
      stop,
      failedLanes: failed,
      verifierModel: verRes.verifierModel,
    };
  }

  // ЄДИНА смуга запису: лише звідник після зеленого верифікатора на fan-in
  if (opts.outputPath) {
    mkdirSync('docs/lab4/traces', { recursive: true });
    writeFileSync(opts.outputPath, synthRes.summary, 'utf8');
  }

  return {
    ok: true,
    summary: synthRes.summary,
    spent,
    wallMs,
    stop: 'none',
    failedLanes: [],
    verifierModel: verRes.verifierModel,
  };
}
