import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { GET as getHealth } from '../../app/api/health/route';
import { GET as getReady } from '../../app/api/ready/route';
import { POST as postAgent } from '../../app/api/agent/route';
import { summarise, toTaskCost } from '../../scripts/harness/cost';
import { withTaskSpan } from '../../scripts/harness/with-task-span';
import { checkDailyBudget, recordUsage } from '../../src/budget';
import { isAgentEnabled, probeFlagStore, resetFlagReader, setFlagReader } from '../../src/flags';
import {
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

afterEach(() => {
  resetFlagReader();
});

describe('Lab 4 Step 05 — Multimodality Limits & Token Prediction', () => {
  it('обчислює прогноз токенів для PDF, зображень (<=384px та плитки 768x768) і аудіо', () => {
    expect(pdfTokens(3)).toBe(774);
    expect(imageTokens(320, 200)).toBe(258);
    expect(imageTokens(1600, 1200)).toBe(1548); // 3 * 2 * 258
    expect(audioTokens(5)).toBe(160);
  });

  it('порівнює прогноз токенів із РІЗНИЦЕЮ проти текстової бази та зберігає «не повідомлено»', () => {
    const okCmp = compareWithTextBase({
      reportedInputTokens: 816,
      textBaseInputTokens: 42,
      predictedFileTokens: 774,
    });
    expect(okCmp.diffFromBase).toBe(774);
    expect(okCmp.delta).toBe(0);
    expect(okCmp.matchesPrediction).toBe(true);

    const unknownCmp = compareWithTextBase({
      reportedInputTokens: undefined,
      textBaseInputTokens: 42,
      predictedFileTokens: 160,
    });
    expect(unknownCmp.reported).toBe('не повідомлено');
    expect(unknownCmp.diffFromBase).toBe('не повідомлено');
  });

  it('блокує непідтримувані медіатипи, файли > 3 МБ у браузері та підміну magic-байтів (mm-08..mm-10)', () => {
    const badMime = validateClientUpload({ size: 1000, type: 'image/tiff' });
    expect(badMime.ok).toBe(false);
    if (!badMime.ok) expect(badMime.reason).toBe('mediaType');

    const tooBig = validateClientUpload({ size: MAX_BYTES + 100, type: 'application/pdf' });
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.reason).toBe('size');

    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(checkSignatureMismatch(pngBytes, 'application/pdf')).toContain('image/png');
    expect(checkSignatureMismatch(pngBytes, 'image/png')).toBeNull();
  });
});

describe('Lab 4 Step 06 — Deployment Hardening (Kill-switch, /api/ready, Spend Cap)', () => {
  it('вимикач isAgentEnabled працює fail-closed при збої сховища та блокує POST /api/agent кодом 503', async () => {
    setFlagReader(async () => {
      throw new Error('Store down');
    });
    expect(await isAgentEnabled()).toBe(false);
    expect(await probeFlagStore()).toBe(false);

    const res = await postAgent(
      new Request('http://localhost/api/agent', {
        method: 'POST',
        body: JSON.stringify({ prompt: 'test' }),
      }),
    );
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: string };
    expect(body.error).toBe('agent_disabled');
  });

  it('стеля витрат checkDailyBudget та recordUsage зупиняє переліміт без виклику моделі', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'lab4-daily-'));
    try {
      const storePath = join(tmp, 'counters.json');
      const date = '2026-11-26';
      const limits = { requests: 2, inputTokens: 500, outputTokens: 200 };

      expect((await checkDailyBudget(limits, { date, storePath })).ok).toBe(true);
      await recordUsage({ inputTokens: 300, outputTokens: 100 }, { date, storePath });
      expect((await checkDailyBudget(limits, { date, storePath })).ok).toBe(true);
      await recordUsage({ inputTokens: 150, outputTokens: 50 }, { date, storePath });

      const capped = await checkDailyBudget(limits, { date, storePath });
      expect(capped.ok).toBe(false);
      expect(capped.reason).toBe('requests');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('/api/health і /api/ready відповідають без виклику моделі, а withTaskSpan повертає trace_id', async () => {
    const hRes = await getHealth();
    expect(hRes.status).toBe(200);

    setFlagReader(async () => false);
    const rRes = await getReady();
    expect([200, 503]).toContain(rRes.status);
    const rJson = (await rRes.json()) as { checks: { flagStore: boolean } };
    expect(rJson.checks.flagStore).toBe(true);

    const traceId = await withTaskSpan('t-01', async (id) => id);
    expect(traceId).toMatch(/^[0-9a-f]{32}$/);
  });
});

describe('Lab 4 Step 07 — Cost Audit & Null Preservation', () => {
  it('зберігає null для неповідомлених полів у toTaskCost та сумує обидві спроби при піднятті моделі', () => {
    const row = toTaskCost(
      {
        task_id: 't-04',
        config: 'A-cheap-escalate',
        model: 'gemini-2.5-flash-lite -> gemini-2.5-pro',
        trace_id: '1234',
        steps: 7,
        tool_calls: 5,
        retries: 0,
        escalated: true,
        duration_s: 14,
        passed: true,
      },
      [
        {
          inputTokens: 1000,
          outputTokens: 200,
          totalTokens: 1200,
          inputTokenDetails: {
            noCacheTokens: 1000,
            cacheReadTokens: 0,
            cacheWriteTokens: undefined,
          },
          outputTokenDetails: { textTokens: 200, reasoningTokens: undefined },
        },
        {
          inputTokens: 1500,
          outputTokens: 400,
          totalTokens: 1900,
          inputTokenDetails: {
            noCacheTokens: 1200,
            cacheReadTokens: 300,
            cacheWriteTokens: undefined,
          },
          outputTokenDetails: { textTokens: 280, reasoningTokens: 120 },
        },
      ],
    );

    expect(row.input_tokens).toBe(2500);
    expect(row.output_tokens).toBe(600);
    expect(row.cache_read).toBe(300);
    expect(row.cache_write).toBeNull(); // НЕ 0!
    expect(row.reasoning_tokens).toBe(120);

    const s = summarise([row]);
    expect(s.cache_write_reported).toBe('0/1');
    expect(s.tokens_per_passed).toBe(3100);
  });
});
