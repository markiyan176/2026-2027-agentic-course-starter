import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { check } from '../../scripts/cite-check';
import { proposeMemoryEntry, recall, reject, type Entry } from '../../src/memory/store';
import { add, addLost, empty, tokensUsed, type Budget } from '../../src/multi/budget';
import { fanOut, synthesizeAndVerify } from '../../src/multi/fanout';

describe('Lab 4 Step 03 — Budget & Multi-agent Fan-out', () => {
  it('обліковує number | undefined токени та окремо рахує unreported і впалі гілки', () => {
    let s = empty();
    s = add(s, { inputTokens: 400, outputTokens: 100, totalTokens: 500 }, 25);
    s = add(s, { inputTokens: undefined, outputTokens: undefined, totalTokens: undefined }, 15);
    s = addLost(s, 10);

    expect(s.calls).toBe(3);
    expect(tokensUsed(s)).toBe(500);
    expect(s.unreported).toBe(2);
    expect(s.ms).toBe(50);
  });

  it('зупиняє прогін ПЕРЕД раундом за turn-budget, якщо гілок більше за залишок maxTurns', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'lab4-budget-'));
    try {
      const stopLog = join(tmp, 'budget-stop.jsonl');
      const budget: Budget = {
        maxBranches: 4,
        maxTurns: 2,
        stepsPerBranch: 3,
        tokenCeiling: 10_000,
        wallClockMs: 5_000,
      };
      const res = await fanOut({
        rounds: [
          [
            { lane: 'history', prompt: 'p1' },
            { lane: 'deps', prompt: 'p2' },
            { lane: 'module', prompt: 'p3' },
          ],
        ],
        budget,
        taskId: 'test-turn-stop',
        stopLogPath: stopLog,
        runner: async () => ({
          text: 'ok',
          usage: { inputTokens: 100, outputTokens: 50, totalTokens: 150 },
        }),
      });
      expect(res.stop).toBe('turn-budget');
      expect(res.spent.calls).toBe(0);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('зупиняє прогін НА FAN-IN за token-ceiling і блокує звідник (fail-closed)', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'lab4-fanin-'));
    try {
      const stopLog = join(tmp, 'budget-stop.jsonl');
      const budget: Budget = {
        maxBranches: 4,
        maxTurns: 6,
        stepsPerBranch: 3,
        tokenCeiling: 500,
        wallClockMs: 5_000,
      };
      const fanRes = await fanOut({
        rounds: [
          [
            { lane: 'history', prompt: 'p1' },
            { lane: 'deps', prompt: 'p2' },
          ],
        ],
        budget,
        taskId: 'test-token-stop',
        stopLogPath: stopLog,
        runner: async () => ({
          text: 'branch result',
          usage: { inputTokens: 250, outputTokens: 100, totalTokens: 350 },
        }),
      });

      expect(fanRes.stop).toBe('token-ceiling');
      expect(tokensUsed(fanRes.spent)).toBe(700);

      let synthCalled = false;
      const synthRes = await synthesizeAndVerify({
        taskId: 'test-token-stop',
        fanOutResult: fanRes,
        budget,
        synthesize: async () => {
          synthCalled = true;
          return { summary: 'should not run', usage: { inputTokens: 10, outputTokens: 10, totalTokens: 20 } };
        },
        verify: async () => ({
          verifierModel: 'ollama/qwen2.5-coder:7b',
          usage: { inputTokens: 10, outputTokens: 10, totalTokens: 20 },
          report: { model: 'ollama/qwen2.5-coder:7b', results: [] },
        }),
      });

      expect(synthCalled).toBe(false);
      expect(synthRes.ok).toBe(false);
      expect(synthRes.blockedReason).toBe('budget_stopped:token-ceiling');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe('Lab 4 Step 04 — Harness Memory & Citation Verification', () => {
  it('відхиляє багаторядкові файли, секрети та обхід шляху ../ у proposeMemoryEntry', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'lab4-mem-'));
    try {
      const storeFile = join(tmp, 'store.jsonl');
      const rejectLogFile = join(tmp, 'rejections.jsonl');

      const base: Entry = {
        at: '2026-11-23T10:00:00.000Z',
        kind: 'decision',
        text: 'Коротке валідне рішення.',
        sha: 'c3cdc118862c0a8db45708b4b03f8e11a8605e8d',
        repo: 'course',
        paths: [],
        source: 'unit-test',
      };

      expect(proposeMemoryEntry(base, { storeFile, rejectLogFile }).accepted).toBe(true);
      expect(reject({ ...base, text: 'a\nb\nc\nd' })).toBe('схоже на цілий файл');
      expect(reject({ ...base, text: 'ключ AIzaSyFakeSecretToken1234567890abcdef' })).toBe(
        'схоже на ключ або токен',
      );
      expect(reject({ ...base, text: 'secret = my_super_secret_123' })).toBe(
        'схоже на секрет у форматі ключ=значення',
      );
      expect(reject({ ...base, paths: ['../../secrets.env'] })).toContain('небезпечний шлях');

      const r = recall({ storeFile, maxEntries: 5, maxBytes: 1000 });
      expect(r.used).toBe(1);
      expect(r.total).toBe(1);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('обрізає читання памʼяті за maxBytes та рахує cutBytes', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'lab4-mem-bounds-'));
    try {
      const storeFile = join(tmp, 'store.jsonl');
      const rejectLogFile = join(tmp, 'rejections.jsonl');

      for (let i = 1; i <= 5; i++) {
        proposeMemoryEntry(
          {
            at: `2026-11-23T10:0${i}:00.000Z`,
            kind: 'outcome',
            text: `Запис номер ${i} із достатньою довжиною тексту для перевірки ліміту байтів у промпті.`,
            sha: 'c3cdc118862c0a8db45708b4b03f8e11a8605e8d',
            repo: 'course',
            paths: [],
            source: `test-${i}`,
          },
          { storeFile, rejectLogFile },
        );
      }

      const r = recall({ storeFile, maxEntries: 20, maxBytes: 300 });
      expect(r.total).toBe(5);
      expect(r.used).toBeLessThan(5);
      expect(r.cutBytes).toBeGreaterThan(0);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('перевіряє канонічність шляху цитати та відхиляє неіснуючий коміт', () => {
    expect(check({ sha: '0000000000000000000000000000000000000000' }, '.')).toContain(
      'у форку немає',
    );
    expect(
      check(
        {
          sha: 'c3cdc118862c0a8db45708b4b03f8e11a8605e8d',
          file: '../../.env',
          line: 1,
        },
        '.',
      ),
    ).toContain('відхилено обхід шляху');
  });
});
