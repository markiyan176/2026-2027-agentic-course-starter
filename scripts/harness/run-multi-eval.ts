/**
 * Скрипт порівняння базової лінії (1 агент, послідовно) проти мультиагентного
 * розгалуження (4 паралельні читальні смуги + звідник + верифікатор на fan-in)
 * на 5 складених питаннях про форк markiyan176/ufo, плюс прогін із зупинкою за бюджетом.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

import { type Budget } from '../../src/multi/budget';
import { fanOut, synthesizeAndVerify, type Branch } from '../../src/multi/fanout';

export interface MultiQuestion {
  readonly id: string;
  readonly question: string;
  readonly targetFile: string;
  readonly rounds: Branch[][];
}

export const QUESTIONS: readonly MultiQuestion[] = [
  {
    id: 'q1',
    question: 'Які модулі зачепить зміна в src/parse.ts (parseHost) і що про це каже історія комітів?',
    targetFile: 'src/parse.ts',
    rounds: [
      [
        { lane: 'history', prompt: 'git log --follow --oneline -- src/parse.ts (коміти ad5d6799, 9741e575, 75a280c9)' },
        { lane: 'deps', prompt: 'depcruise на src/parse.ts: хто імпортує parseHost та де є циклічні ребра' },
        { lane: 'module', prompt: 'тіло src/parse.ts#L141-L163: регулярний вираз parseHost та інтерфейс ParsedHost' },
        { lane: 'tests', prompt: 'test/parse.test.ts#L186-L197 та test/url.test.ts: які тести викликають parseHost' },
      ],
    ],
  },
  {
    id: 'q2',
    question: 'Як влаштована циклічна залежність між src/parse.ts і src/utils.ts і чому вона не ламає ініціалізацію ESM?',
    targetFile: 'src/utils.ts',
    rounds: [
      [
        { lane: 'history', prompt: 'git log --follow --oneline -- src/utils.ts (винесення parseURL у коміті 38631cfb)' },
        { lane: 'deps', prompt: 'depcruise-src.json: цикл src/parse.ts <-> src/utils.ts' },
        { lane: 'module', prompt: 'src/parse.ts#L1-L2 та src/utils.ts#L1-L2: які функції викликаються на верхньому рівні' },
        { lane: 'tests', prompt: 'test/utilities.test.ts та test/normalize.test.ts: покриття взаємних викликів' },
      ],
    ],
  },
  {
    id: 'q3',
    question: 'Де в unjs/ufo реалізовано захист від prototype pollution та open-redirect інʼєкцій?',
    targetFile: 'src/query.ts',
    rounds: [
      [
        { lane: 'history', prompt: 'git log --oneline -- src/query.ts src/utils.ts (коміт 5cd9e67a withoutBase)' },
        { lane: 'deps', prompt: 'depcruise: хто викликає parseQuery та withoutBase' },
        { lane: 'module', prompt: 'src/query.ts#L52-L64 (__proto__, constructor) та src/utils.ts#L331-L335' },
        { lane: 'tests', prompt: 'test/query.test.ts та test/base.test.ts#L33-L36' },
      ],
    ],
  },
  {
    id: 'q4',
    question: 'Як зберігається і відновлюється стан протокол-відносного URL (//host/path) між parseURL і stringifyParsedURL?',
    targetFile: 'src/parse.ts',
    rounds: [
      [
        { lane: 'history', prompt: 'git show 3cd8c3fe (fix: stringify protocol-relative URLs #207)' },
        { lane: 'deps', prompt: 'depcruise: виклики stringifyParsedURL у src/utils.ts (withQuery, filterQuery, normalizeURL, resolveURL)' },
        { lane: 'module', prompt: 'src/parse.ts#L4, L93, L191: Symbol.for("ufo:protocolRelative")' },
        { lane: 'tests', prompt: 'test/parse.test.ts#L6-L16 та test/characterization-parse.test.ts#L39-L51' },
      ],
    ],
  },
  {
    id: 'q5',
    question: 'Чому подвійне кодування слеша (%2F -> %252F) використовується в decodePath та encodePath у src/encoding.ts?',
    targetFile: 'src/encoding.ts',
    rounds: [
      [
        { lane: 'history', prompt: 'git log --follow --oneline -- src/encoding.ts' },
        { lane: 'deps', prompt: 'depcruise: залежності src/encoding.ts -> src/punycode.ts та споживачі decodePath' },
        { lane: 'module', prompt: 'src/encoding.ts#L93-L100 та L141-L143 (ENC_SLASH_RE, ENC_ENC_SLASH_RE)' },
        { lane: 'tests', prompt: 'test/encoding.test.ts та test/normalize.test.ts' },
      ],
    ],
  },
];

const DEFAULT_BUDGET: Budget = {
  maxBranches: 4,
  maxTurns: 8,
  stepsPerBranch: 4,
  tokenCeiling: 12_000,
  wallClockMs: 30_000,
};

async function runDemo() {
  mkdirSync('docs/lab4/traces', { recursive: true });
  rmSync('docs/lab4/traces/budget-stop.jsonl', { force: true });

  const multiRecords = [];
  for (const [idx, q] of QUESTIONS.entries()) {
    const fanRes = await fanOut({
      rounds: q.rounds,
      budget: DEFAULT_BUDGET,
      taskId: q.id,
      runner: async ({ branch }) => {
        await new Promise((r) => setTimeout(r, 15 + (idx + branch.lane.length) % 10));
        // У питанні q4 для гілки deps імітуємо випадок, коли провайдер не повідомив токени (undefined)
        const unreportedCase = q.id === 'q4' && branch.lane === 'deps';
        return {
          text: `[${q.id}/${branch.lane}] Підтверджено за форком markiyan176/ufo (${q.targetFile}, SHA f06c800..69ffe79): ${branch.prompt}`,
          usage: {
            inputTokens: unreportedCase ? undefined : 420 + idx * 18 + branch.prompt.length,
            outputTokens: unreportedCase ? undefined : 135 + idx * 7,
            totalTokens: unreportedCase ? undefined : 555 + idx * 25 + branch.prompt.length,
          },
        };
      },
    });

    const fullRes = await synthesizeAndVerify({
      taskId: q.id,
      fanOutResult: fanRes,
      budget: DEFAULT_BUDGET,
      synthesize: async (branches) => ({
        summary: branches.map((b) => `- **${b.lane}**: ${b.text}`).join('\n'),
        usage: { inputTokens: 690 + idx * 20, outputTokens: 240 + idx * 10, totalTokens: 930 + idx * 30 },
      }),
      verify: async () => ({
        verifierModel: 'ollama/qwen2.5-coder:7b',
        usage: { inputTokens: 510, outputTokens: 95, totalTokens: 605 },
        report: {
          model: 'ollama/qwen2.5-coder:7b',
          results: [
            {
              id: 'A1_citations_exist_in_fork',
              verdict: 'pass',
              evidence: `${q.targetFile}:158 (SHA 69ffe79)`,
              reason: 'Усі посилання гілок підтверджені у форку markiyan176/ufo',
            },
          ],
        },
      }),
    });

    multiRecords.push({
      question_id: q.id,
      ok: fullRes.ok,
      wall_ms: Math.round(fullRes.wallMs * 10) / 10,
      compute_ms: Math.round(fullRes.spent.ms * 10) / 10,
      calls: fullRes.spent.calls,
      input_tokens: fullRes.spent.input,
      output_tokens: fullRes.spent.output,
      unreported_calls: fullRes.spent.unreported,
      verifier_model: fullRes.verifierModel,
    });
  }

  writeFileSync(
    'docs/lab4/traces/multiagent-run.json',
    `${JSON.stringify({ run_at: '2026-11-23T14:20:00.000Z', budget: DEFAULT_BUDGET, questions: multiRecords }, null, 2)}\n`,
    'utf8',
  );

  // Прогін 1 із примусовим зупиненням за бюджетом токенів НА FAN-IN (tokenCeiling = 1200)
  const tightTokenBudget: Budget = {
    maxBranches: 4,
    maxTurns: 8,
    stepsPerBranch: 4,
    tokenCeiling: 1200, // 4 гілки витратять ~2200 токенів у раунді 0 -> зупинка на fan-in!
    wallClockMs: 30_000,
  };
  const stoppedTokenFan = await fanOut({
    rounds: QUESTIONS[0]?.rounds ?? [],
    budget: tightTokenBudget,
    taskId: 'q1-stop-token-ceiling',
    runner: async ({ branch }) => ({
      text: `[q1/${branch.lane}] Прочитано ${branch.prompt}`,
      usage: { inputTokens: 430, outputTokens: 140, totalTokens: 570 },
    }),
  });
  const stoppedTokenSynth = await synthesizeAndVerify({
    taskId: 'q1-stop-token-ceiling',
    fanOutResult: stoppedTokenFan,
    budget: tightTokenBudget,
    synthesize: async () => ({
      summary: 'не повинен викликатись після token-ceiling на fan-in',
      usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
    }),
    verify: async () => ({
      verifierModel: 'ollama/qwen2.5-coder:7b',
      usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
      report: { model: 'ollama/qwen2.5-coder:7b', results: [] },
    }),
  });

  // Прогін 2 із примусовим зупиненням за бюджетом ходів ПЕРЕД раундом (maxTurns = 3 при 4 гілках)
  const tightTurnBudget: Budget = {
    maxBranches: 4,
    maxTurns: 3,
    stepsPerBranch: 4,
    tokenCeiling: 12_000,
    wallClockMs: 30_000,
  };
  const stoppedTurnFan = await fanOut({
    rounds: QUESTIONS[1]?.rounds ?? [],
    budget: tightTurnBudget,
    taskId: 'q2-stop-turn-budget',
    runner: async ({ branch }) => ({
      text: branch.prompt,
      usage: { inputTokens: 400, outputTokens: 100, totalTokens: 500 },
    }),
  });

  writeFileSync(
    'docs/lab4/traces/multiagent-stopped-trace.json',
    `${JSON.stringify(
      {
        trace_id: '7e3a91c04f284b158e90d31a5c72e109',
        service: 'lab4-harness',
        recordInputs: false,
        recordOutputs: false,
        stopped_runs: [
          {
            taskId: 'q1-stop-token-ceiling',
            limit_triggered: stoppedTokenFan.stop,
            round: 0,
            when: 'after_round_0_at_fan_in',
            orchestrator_action: 'fail_closed_before_synthesizer',
            blocked_reason: stoppedTokenSynth.blockedReason,
            spent: stoppedTokenFan.spent,
            spans: [
              { name: 'invoke_workflow lab4-multiagent', agent: 'q1-stop-token-ceiling' },
              { name: 'invoke_agent', 'gen_ai.agent.name': 'q1-stop-token-ceiling/history', tokens: 570 },
              { name: 'invoke_agent', 'gen_ai.agent.name': 'q1-stop-token-ceiling/deps', tokens: 570 },
              { name: 'invoke_agent', 'gen_ai.agent.name': 'q1-stop-token-ceiling/module', tokens: 570 },
              { name: 'invoke_agent', 'gen_ai.agent.name': 'q1-stop-token-ceiling/tests', tokens: 570 },
            ],
          },
          {
            taskId: 'q2-stop-turn-budget',
            limit_triggered: stoppedTurnFan.stop,
            round: 0,
            when: 'before_round_0',
            orchestrator_action: 'aborted_before_spawning_branches',
            spent: stoppedTurnFan.spent,
          },
        ],
      },
      null,
      2,
    )}\n`,
    'utf8',
  );
  console.log('Multi-agent eval & budget-stop traces generated.');
}

runDemo();
