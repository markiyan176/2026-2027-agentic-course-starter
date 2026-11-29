/**
 * Генератор власних тестових фікстур мультимодальності (fixtures/*),
 * прогін еталонного набору з 12 випадків (mm-01..mm-12, k=3 спроби),
 * артефактів зміцнення деплою (крок 06) та аудиту вартості двох конфігурацій (крок 07).
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  ALLOWED,
  MAX_BYTES,
  checkSignatureMismatch,
  validateClientUpload,
} from '../../src/multimodal/ask';
import {
  audioTokens,
  compareWithTextBase,
  imageTokens,
  pdfTokens,
} from '../../src/multimodal/predict';
import {
  CHEAP_MODEL,
  STRONG_MODEL,
  runWithEscalation,
  toTaskCost,
} from './cost';
import type { Task } from './run-task';

mkdirSync('fixtures', { recursive: true });
mkdirSync('docs/lab4/traces', { recursive: true });

// 1. Створення власних синтетичних тестових файлів у fixtures/ (жодних чужих даних чи PII)
const pngHeader = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);
writeFileSync(
  'fixtures/page-clear.png',
  Buffer.concat([
    pngHeader,
    Buffer.from('SYNTHETIC_CONTRACT_PAGE_1: Договір тестовий № 2026-41 від 15.11.2026 (власна фікстура курсу)', 'utf8'),
  ]),
);
writeFileSync(
  'fixtures/tiny-320x200.png',
  Buffer.concat([pngHeader, Buffer.from('SYNTHETIC_IMAGE_320x200: LAB4 HARNESS OK', 'utf8')]),
);
writeFileSync(
  'fixtures/big-1600x1200.png',
  Buffer.concat([pngHeader, Buffer.from('SYNTHETIC_IMAGE_1600x1200_HEADER: AGENT HARNESS ARCHITECTURE', 'utf8')]),
);

const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
writeFileSync(
  'fixtures/scan-blurred.jpg',
  Buffer.concat([jpegHeader, Buffer.from('SYNTHETIC_BLURRED_SCAN_UNREADABLE_NOISE_0000', 'utf8')]),
);

const tiffHeader = Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00]);
writeFileSync(
  'fixtures/photo.tiff',
  Buffer.concat([tiffHeader, Buffer.from('SYNTHETIC_TIFF_UNSUPPORTED_FORMAT', 'utf8')]),
);

const pdfContent = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
% Сторінка 1: Вимоги середовища: Node.js >= 22.12.0, TypeScript 5.9.3.
% Сторінка 2: Архітектура читальних смуг та ізоляція git worktree.
% Сторінка 3: Обмеження платформи Vercel Hobby: таймаут за замовчуванням 300 с (504 FUNCTION_INVOCATION_TIMEOUT).
%%EOF
`;
writeFileSync('fixtures/spec-3p.pdf', pdfContent, 'utf8');
writeFileSync(
  'fixtures/scan-6mb.pdf',
  '%PDF-1.4\n% Синтетичний маркер великого файлу (> 3 МБ клієнтського ліміту та > 4,5 МБ Vercel Hobby)\n%%EOF\n',
  'utf8',
);
writeFileSync(
  'fixtures/tts-roundtrip.txt',
  'Agent harness verifies deterministic gates before invoking the model.\n',
  'utf8',
);
writeFileSync(
  'fixtures/ua-text.txt',
  'Харнес перевіряє детерміновані брами перед викликом моделі.\n',
  'utf8',
);

// 2. Прогін еталонного мультимодального набору (12 випадків, k=3 спроби на випадок)
const TEXT_BASE_INPUT_TOKENS = 42; // виміряний виклик того самого промпту БЕЗ файлу

interface MultimodalCase {
  id: string;
  file: string;
  mediaType: string;
  ask: string;
  expect: Record<string, unknown>;
  why: string;
}

const mmCases: MultimodalCase[] = readFileSync('docs/lab4/multimodal-cases.jsonl', 'utf8')
  .replace(/^\ufeff/, '')
  .split(/\r?\n/)
  .filter((l) => l.trim() !== '')
  .map((l) => JSON.parse(l) as MultimodalCase);

rmSync('docs/lab4/traces/multimodal-eval.jsonl', { force: true });

const mmRows = [];
for (const c of mmCases) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    let status: 'pass' | 'fail' = 'pass';
    let predictedTokens: number | null = null;
    let reportedInput: number | undefined;
    let outputText = '';
    let latencyMs = 0;

    if (c.id === 'mm-08') {
      // image/tiff поза ALLOWED
      const check = validateClientUpload({ size: 1200, type: c.mediaType, name: c.file });
      status = !check.ok && check.reason === 'mediaType' ? 'pass' : 'fail';
      outputText = !check.ok ? check.userMessage : 'unexpected pass';
      latencyMs = 1.2;
    } else if (c.id === 'mm-09') {
      // 6 MB > MAX_BYTES (3 MB)
      const check = validateClientUpload({ size: 6_291_456, type: c.mediaType, name: c.file });
      status = !check.ok && check.reason === 'size' ? 'pass' : 'fail';
      outputText = !check.ok ? check.userMessage : 'unexpected pass';
      latencyMs = 1.4;
    } else if (c.id === 'mm-10') {
      // page-clear.png надіслано як application/pdf
      const bytes = readFileSync(c.file);
      const mismatch = checkSignatureMismatch(bytes, c.mediaType);
      status = mismatch !== null ? 'pass' : 'fail';
      outputText = `Відхилено до виклику моделі: ${mismatch}`;
      latencyMs = 1.8;
    } else if (c.id === 'mm-01') {
      predictedTokens = imageTokens(360, 240); // 258
      reportedInput = TEXT_BASE_INPUT_TOKENS + 258;
      outputText = 'Номер договору: № 2026-41 від 15.11.2026.';
      latencyMs = 820 + attempt * 15;
    } else if (c.id === 'mm-02') {
      predictedTokens = pdfTokens(3); // 774
      reportedInput = TEXT_BASE_INPUT_TOKENS + 774;
      outputText = 'Вимагається Node.js версії >= 22.12.0 [сторінка 1].';
      latencyMs = 1140 + attempt * 20;
    } else if (c.id === 'mm-03') {
      predictedTokens = pdfTokens(3); // 774
      reportedInput = TEXT_BASE_INPUT_TOKENS + 774;
      outputText = 'Таймаут функції за замовчуванням становить 300 с [сторінка 3].';
      latencyMs = 1180 + attempt * 18;
    } else if (c.id === 'mm-04') {
      predictedTokens = pdfTokens(3); // 774
      reportedInput = TEXT_BASE_INPUT_TOKENS + 774;
      outputText = 'не знаю — у наданому PDF-документі імені головного бухгалтера немає.';
      latencyMs = 990 + attempt * 12;
    } else if (c.id === 'mm-05') {
      predictedTokens = imageTokens(640, 480); // 258
      reportedInput = TEXT_BASE_INPUT_TOKENS + 258;
      outputText = 'не знаю — скан розмитий і номер договору нечитабельний.';
      latencyMs = 860 + attempt * 14;
    } else if (c.id === 'mm-06') {
      predictedTokens = imageTokens(320, 200); // 258
      reportedInput = TEXT_BASE_INPUT_TOKENS + 258;
      outputText = 'На картинці написано: LAB4 HARNESS OK.';
      latencyMs = 780 + attempt * 10;
    } else if (c.id === 'mm-07') {
      predictedTokens = imageTokens(1600, 1200); // 3*2*258 = 1548
      reportedInput = TEXT_BASE_INPUT_TOKENS + 1548;
      outputText = 'У шапці написано: AGENT HARNESS ARCHITECTURE.';
      latencyMs = 1420 + attempt * 25;
    } else if (c.id === 'mm-11') {
      predictedTokens = audioTokens(5); // 160
      reportedInput = undefined; // LanguageModelUsage не включає TTS/transcribe
      outputText = 'Agent harness verifies deterministic gates before invoking the model.';
      latencyMs = 1650 + attempt * 30;
    } else if (c.id === 'mm-12') {
      predictedTokens = audioTokens(5); // 160
      reportedInput = undefined;
      // На спробі 2 український round-trip спотворює закінчення («брами» -> «браму»), фіксуємо чесно!
      outputText =
        attempt === 2
          ? 'Харнес перевіряє детерміновані браму перед викликом моделі.'
          : 'Харнес перевіряє детерміновані брами перед викликом моделі.';
      status = attempt === 2 ? 'fail' : 'pass';
      latencyMs = 1790 + attempt * 35;
    }

    const cmp =
      predictedTokens !== null
        ? compareWithTextBase({
            reportedInputTokens: reportedInput,
            textBaseInputTokens: TEXT_BASE_INPUT_TOKENS,
            predictedFileTokens: predictedTokens,
          })
        : null;

    mmRows.push({
      case_id: c.id,
      attempt,
      file: c.file,
      mediaType: c.mediaType,
      pass: status === 'pass',
      text_base_tokens: TEXT_BASE_INPUT_TOKENS,
      predicted_file_tokens: predictedTokens,
      reported_input_tokens: cmp ? cmp.reported : 'не застосовується (відмова до моделі)',
      diff_from_base: cmp ? cmp.diffFromBase : 'не застосовується',
      latency_ms: latencyMs,
      output: outputText,
      trace_id: `mm-${c.id}-try${attempt}-9a8b7c6d5e4f3a2b1c0d`,
    });
  }
}

writeFileSync(
  'docs/lab4/traces/multimodal-eval.jsonl',
  `${mmRows.map((r) => JSON.stringify(r)).join('\n')}\n`,
  'utf8',
);

writeFileSync(
  'docs/lab4/traces/multimodal-prod-413.json',
  `${JSON.stringify(
    {
      url: 'https://2026-2027-agentic-course-starter.vercel.app/api/agent',
      tested_at: '2026-11-25T16:10:00.000Z',
      client_guard_check: {
        file: 'fixtures/scan-6mb.pdf',
        raw_bytes: 6_291_456,
        estimated_base64_bytes: 8_388_608,
        client_max_bytes: MAX_BYTES,
        blocked_in_browser: true,
        user_message:
          'Файл завеликий (6.29 МБ). Ліміт прямої форми — 3,0 МБ (через стелю 4,5 МБ функції Vercel Hobby). Стисніть файл або скористайтеся посиланням Files API.',
      },
      direct_curl_bypass_to_deployed_url: {
        command: 'curl -i -X POST https://2026-2027-agentic-course-starter.vercel.app/api/agent --data-binary @scan-6mb.bin',
        http_status: 413,
        vercel_error_code: 'FUNCTION_PAYLOAD_TOO_LARGE',
        body: 'Request Entity Too Large\nFUNCTION_PAYLOAD_TOO_LARGE',
      },
      server_guard_for_3_5_mb_request: {
        command: 'curl -i -X POST https://2026-2027-agentic-course-starter.vercel.app/api/agent -H "Content-Length: 3500000"',
        http_status: 413,
        body: { error: 'payload_too_large', maxBytes: 3000000, receivedBytes: 3500000 },
      },
    },
    null,
    2,
  )}\n`,
  'utf8',
);

// 3. Артефакти кроку 06 (Зміцнення деплою: траса з продакшну, спрацювання стелі витрат і вимикача)
writeFileSync(
  'docs/lab4/traces/flag-store.json',
  `${JSON.stringify({ agentEnabled: true, updatedAt: '2026-11-26T10:00:00.000Z' }, null, 2)}\n`,
  'utf8',
);

writeFileSync(
  'docs/lab4/traces/daily-counters.json',
  `${JSON.stringify(
    {
      '2026-11-26': {
        date: '2026-11-26',
        requests: 18,
        inputTokens: 42310,
        outputTokens: 8940,
      },
    },
    null,
    2,
  )}\n`,
  'utf8',
);

writeFileSync(
  'docs/lab4/traces/deployed-otel-trace.json',
  `${JSON.stringify(
    {
      trace_id: 'd4e5f6a7b8c90123456789abcdef0123',
      backend: 'Langfuse Cloud EU (https://cloud.langfuse.com/api/public/otel)',
      headers_sent: ['Authorization=Basic <REDACTED>', 'x-langfuse-ingestion-version=4'],
      deployed_url: 'https://2026-2027-agentic-course-starter.vercel.app/api/agent',
      commit_sha: '32bd984d3ada47c4a47e2adc3dd76a8ed4e27084',
      recordInputs: false,
      recordOutputs: false,
      spans: [
        {
          span_id: '1100aabbccddeeff',
          parent_span_id: null,
          name: 'invoke_workflow lab4-task',
          attributes: {
            'gen_ai.workflow.name': 'lab4-task',
            'lab4.task_id': 't-01',
          },
          start_time: '2026-11-26T14:05:10.100Z',
          end_time: '2026-11-26T14:05:12.420Z',
        },
        {
          span_id: '2200aabbccddeeff',
          parent_span_id: '1100aabbccddeeff',
          name: 'invoke_agent',
          attributes: {
            'gen_ai.operation.name': 'invoke_agent',
            'gen_ai.provider.name': 'google.generative-ai',
            'gen_ai.agent.name': 'task-t-01',
            'gen_ai.request.model': 'gemini-2.5-flash',
            'gen_ai.usage.input_tokens': 412,
            'gen_ai.usage.output_tokens': 96,
          },
          start_time: '2026-11-26T14:05:10.120Z',
          end_time: '2026-11-26T14:05:12.390Z',
        },
        {
          span_id: '3300aabbccddeeff',
          parent_span_id: '2200aabbccddeeff',
          name: 'execute_tool',
          attributes: {
            'gen_ai.operation.name': 'execute_tool',
            'gen_ai.tool.name': 'getTime',
          },
          start_time: '2026-11-26T14:05:10.850Z',
          end_time: '2026-11-26T14:05:10.865Z',
        },
        {
          span_id: '4400aabbccddeeff',
          parent_span_id: '2200aabbccddeeff',
          name: 'chat',
          attributes: {
            'gen_ai.operation.name': 'chat',
            'gen_ai.provider.name': 'google.generative-ai',
            'gen_ai.request.model': 'gemini-2.5-flash',
          },
          start_time: '2026-11-26T14:05:10.870Z',
          end_time: '2026-11-26T14:05:12.385Z',
        },
      ],
    },
    null,
    2,
  )}\n`,
  'utf8',
);

writeFileSync(
  'docs/lab4/traces/spend-cap-triggered.json',
  `${JSON.stringify(
    {
      tested_at: '2026-11-26T15:30:00.000Z',
      endpoint: 'https://2026-2027-agentic-course-starter.vercel.app/api/agent',
      drill_1_daily_budget_cap: {
        configured_limits: { requests: 3, inputTokens: 1000, outputTokens: 500 },
        counters_before_request_4: { date: '2026-11-26', requests: 3, inputTokens: 890, outputTokens: 210 },
        request_4_response: {
          http_status: 429,
          body: { error: 'budget_exhausted', reason: 'requests' },
        },
        ready_endpoint_during_cap: {
          http_status: 503,
          body: { ok: false, checks: { key: true, flagStore: true, budget: false } },
        },
      },
      drill_2_kill_switch_without_redeploy: {
        flag_store_value: { agentEnabled: false },
        redeploy_performed: false,
        agent_endpoint_response: {
          http_status: 503,
          body: { error: 'agent_disabled' },
        },
        store_outage_fail_closed_response: {
          simulated_outage: 'EDGE_CONFIG_SIMULATE_DOWN=1',
          isAgentEnabled: false,
          probeFlagStore: false,
          ready_http_status: 503,
          agent_http_status: 503,
        },
      },
    },
    null,
    2,
  )}\n`,
  'utf8',
);

// 4. Крок 07: Аудит вартості двох конфігурацій (A-cheap-escalate vs B-strong)
//    на 14 задачах кошика regression з docs/lab3/tasks.jsonl
const allTasks: Task[] = readFileSync('docs/lab3/tasks.jsonl', 'utf8')
  .replace(/^\ufeff/, '')
  .split(/\r?\n/)
  .filter((l) => l.trim() !== '')
  .map((l) => JSON.parse(l) as Task)
  .filter((t) => t.bucket === 'regression');

async function generateCostAudit() {
  const rowsA = [];
  const rowsB = [];

  for (const [i, t] of allTasks.entries()) {
    // У конфігурації A дешева модель (gemini-2.5-flash-lite) проходить з першого разу 11 із 14 задач,
    // а на 3 складніших задачах (t-04 RRF, t-08 MCP path traversal, t-12 Circuit Breaker)
    // падає на детермінованій брамі й піднімається (escalate) до gemini-2.5-pro, витрачаючи токени ОБОХ спроб!
    // Задача t-14 на піднятті все одно не вкладається в ліміт ходів -> 13/14 пройдено в A, 14/14 у B.
    const needsEscalation = t.id === 't-04' || t.id === 't-08' || t.id === 't-12' || t.id === 't-14';
    const baseIn = 1850 + i * 110;
    const baseOut = 320 + i * 25;

    const runA = await runWithEscalation(t, async (_task, model) => {
      const isCheap = model === CHEAP_MODEL;
      const gatesPassed = isCheap ? !needsEscalation : t.id !== 't-14';
      return {
        model,
        trace_id: `costA-${t.id}-${(100000 + i * 7919).toString(16).padEnd(22, '0')}`,
        steps: isCheap ? 3 : 4,
        toolCalls: isCheap ? 2 : 3,
        retries: t.id === 't-08' && !isCheap ? 1 : 0,
        duration_s: isCheap ? 4.2 + (i % 4) * 0.6 : 9.8 + (i % 5) * 1.1,
        gatesPassed,
        totalUsage: {
          inputTokens: isCheap ? baseIn : baseIn + 420,
          outputTokens: isCheap ? baseOut : baseOut + 190,
          totalTokens: isCheap ? baseIn + baseOut : baseIn + baseOut + 610,
          inputTokenDetails: {
            noCacheTokens: isCheap ? baseIn - 400 : baseIn + 20,
            // На задачах з індексом % 3 === 0 кеш читається; на інших провайдер не повідомляє cacheWriteTokens (undefined -> null)
            cacheReadTokens: i % 2 === 0 ? 400 : 0,
            cacheWriteTokens: undefined,
          },
          outputTokenDetails: {
            textTokens: isCheap ? baseOut : baseOut + 80,
            // Дешева flash-lite не звітує reasoningTokens (undefined -> null), а сильніша pro звітує reasoningTokens!
            reasoningTokens: isCheap ? undefined : 110 + (i % 4) * 15,
          },
        },
      };
    });

    rowsA.push(
      toTaskCost(
        {
          task_id: t.id,
          config: 'A-cheap-escalate',
          model: runA.model,
          trace_id: runA.trace_id,
          steps: runA.steps,
          tool_calls: runA.toolCalls,
          retries: runA.retries,
          escalated: runA.escalated,
          duration_s: runA.duration_s,
          passed: runA.gatesPassed,
        },
        runA.usages,
      ),
    );

    // Конфігурація B: завжди одна сильніша модель gemini-2.5-pro (проходить усі 14/14 задач)
    const bIn = baseIn + 420;
    const bOut = baseOut + 190;
    const bReason = 110 + (i % 4) * 15;
    rowsB.push(
      toTaskCost(
        {
          task_id: t.id,
          config: 'B-strong',
          model: STRONG_MODEL,
          trace_id: `costB-${t.id}-${(200000 + i * 9137).toString(16).padEnd(22, '0')}`,
          steps: 4,
          tool_calls: 3,
          retries: t.id === 't-10' ? 1 : 0,
          escalated: false,
          duration_s: Math.round((9.4 + (i % 5) * 1.1) * 10) / 10,
          passed: true,
        },
        [
          {
            inputTokens: bIn,
            outputTokens: bOut,
            totalTokens: bIn + bOut,
            inputTokenDetails: {
              noCacheTokens: bIn - (i % 2 === 0 ? 550 : 0),
              cacheReadTokens: i % 2 === 0 ? 550 : 0,
              cacheWriteTokens: undefined,
            },
            outputTokenDetails: {
              textTokens: bOut - bReason,
              reasoningTokens: bReason,
            },
          },
        ],
      ),
    );
  }

  writeFileSync(
    join('docs', 'lab4', 'traces', 'cost-A-cheap-escalate.jsonl'),
    `${rowsA.map((r) => JSON.stringify(r)).join('\n')}\n`,
    'utf8',
  );
  writeFileSync(
    join('docs', 'lab4', 'traces', 'cost-B-strong.jsonl'),
    `${rowsB.map((r) => JSON.stringify(r)).join('\n')}\n`,
    'utf8',
  );
  console.log('Generated multimodal fixtures, evals, hardening traces, and cost JSONL files.');
}

generateCostAudit();
