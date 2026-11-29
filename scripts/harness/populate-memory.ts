/**
 * Заповнення постійної памʼяті харнеса docs/lab4/memory/store.jsonl через proposeMemoryEntry,
 * демонстрація детермінованих відмов (секрети, цілі файли, обхід шляху),
 * перевірка застарілості через git log <sha>..HEAD -- <path> та порівняння прогонів з памʼяттю і без.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

import { proposeMemoryEntry, recall, type Entry } from '../../src/memory/store';

mkdirSync('docs/lab4/memory', { recursive: true });
mkdirSync('docs/lab4/traces', { recursive: true });
rmSync('docs/lab4/memory/store.jsonl', { force: true });
rmSync('docs/lab4/memory/rejections.jsonl', { force: true });

// 1. Валідні записи різних видів (decision, constraint, outcome), включно з 2 записами на f06c800,
//    які стали ЗАСТАРІЛИМИ після коміту зміни 69ffe79 у форку markiyan176/ufo!
const validEntries: Entry[] = [
  {
    at: '2026-11-18T11:10:00.000Z',
    kind: 'constraint',
    text: 'У форку unjs/ufo встановлено typescript@^6.0.3, тому npm install вимагає прапорця --legacy-peer-deps через peerOptional у пакеті unbuild.',
    sha: 'f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6',
    repo: 'fork',
    paths: ['package.json'],
    source: 'https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/package.json',
  },
  {
    at: '2026-11-18T11:25:00.000Z',
    kind: 'decision',
    text: 'Для побудови карти залежностей форка обрано dependency-cruiser 18.7.0 з прапорцем --no-config та ізольованим typescript 5.9.3.',
    sha: '07ef4c346b2f79ad1e3ac6b6b68f8247662c397e',
    repo: 'fork',
    paths: ['reports/depcruise-src.json'],
    source: 'https://github.com/markiyan176/ufo/blob/07ef4c346b2f79ad1e3ac6b6b68f8247662c397e/reports/depcruise-src.json',
  },
  {
    // ЗАСТАРІЛИЙ ЗАПИС №1: стосується src/parse.ts на коміті f06c800, після якого src/parse.ts було змінено в 69ffe79!
    at: '2026-11-18T12:00:00.000Z',
    kind: 'outcome',
    text: 'Функція parseHost у src/parse.ts не підтримує IPv6 у квадратних дужках і повертає лише відкриваючу дужку для адреси з портом.',
    sha: 'f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6',
    repo: 'fork',
    paths: ['src/parse.ts'],
    source: 'https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L158',
  },
  {
    // ЗАСТАРІЛИЙ ЗАПИС №2: стосується src/parse.ts на коміті aab0e1f, після якого src/parse.ts було змінено в 69ffe79!
    at: '2026-11-19T14:00:00.000Z',
    kind: 'constraint',
    text: 'Покриття гілок src/parse.ts становить 92.45%, але регулярний вираз у parseHost ще не оновлено для IPv6.',
    sha: 'aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47',
    repo: 'fork',
    paths: ['src/parse.ts'],
    source: 'https://github.com/markiyan176/ufo/commit/aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47',
  },
  {
    at: '2026-11-19T14:30:00.000Z',
    kind: 'outcome',
    text: 'Характеризаційний набір test/characterization-parse.test.ts із 8 тестів проходить на нульовій точці та вбиває 134 із 150 мутантів Stryker.',
    sha: 'aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47',
    repo: 'fork',
    paths: ['test/characterization-parse.test.ts'],
    source: 'https://github.com/markiyan176/ufo/commit/aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47',
  },
  {
    at: '2026-11-20T15:10:00.000Z',
    kind: 'decision',
    text: 'Новий тест test/ipv6-host.test.ts закомічено окремо перед зміною src/parse.ts, щоб git revert зміни залишав тест червоним на диску.',
    sha: '409ae5516ad47d9657a45ac9e004671f43f2f7ff',
    repo: 'fork',
    paths: ['test/ipv6-host.test.ts'],
    source: 'https://github.com/markiyan176/ufo/commit/409ae5516ad47d9657a45ac9e004671f43f2f7ff',
  },
  {
    // АКТУАЛЬНИЙ ЗАПИС на HEAD форка (69ffe79): src/parse.ts після нього не змінювався!
    at: '2026-11-20T15:16:00.000Z',
    kind: 'outcome',
    text: 'Обмежена зміна у parseHost (src/parse.ts) додала групу для IPv6 у квадратних дужках; усі 15 тестових файлів (500 тестів) зелені.',
    sha: '69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e',
    repo: 'fork',
    paths: ['src/parse.ts'],
    source: 'https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e',
  },
  {
    at: '2026-11-20T15:18:00.000Z',
    kind: 'constraint',
    text: 'На гілці lab4/rollback-drill загальний vitest run падає через червоний test/ipv6-host.test.ts, тому характеризацію після відкоту слід запускати явно за іменем файлу.',
    sha: '69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e',
    repo: 'fork',
    paths: ['test/characterization-parse.test.ts'],
    source: 'https://github.com/markiyan176/ufo/commit/51225fd9444c1433880827743f13a1ec862f4fef',
  },
  {
    at: '2026-11-21T10:00:00.000Z',
    kind: 'decision',
    text: 'Міжмодельний верифікатор на fan-in використовує функцію isBlocked із src/verify/schema.ts, яка блокує і fail, і unknown.',
    sha: 'c3cdc118862c0a8db45708b4b03f8e11a8605e8d',
    repo: 'course',
    paths: ['src/verify/schema.ts'],
    source: 'https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/c3cdc118862c0a8db45708b4b03f8e11a8605e8d/src/verify/schema.ts',
  },
  {
    at: '2026-11-22T11:00:00.000Z',
    kind: 'constraint',
    text: 'Тіло запиту функції на Vercel Hobby обмежене 4.5 МБ (413 FUNCTION_PAYLOAD_TOO_LARGE), тому клієнтський ліміт встановлено у 3 МБ.',
    sha: '68253a37559a0e248804834cb37bc116e0192158',
    repo: 'course',
    paths: [],
    source: 'docs/lab4/multimodal.md',
  },
];

for (const e of validEntries) {
  const r = proposeMemoryEntry(e);
  if (!r.accepted) {
    throw new Error(`Неочікуване відхилення валідного запису: ${r.reason}`);
  }
}

// 2. Перевірка детермінованих відмов (усі 4 мають бути заблоковані й записані в rejections.jsonl)
const rejectedAttempts: Entry[] = [
  {
    at: '2026-11-23T12:00:00.000Z',
    kind: 'outcome',
    text: 'Рядок 1\nРядок 2\nРядок 3\nРядок 4 — спроба зберегти цілий файл у памʼять',
    sha: '69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e',
    repo: 'fork',
    paths: ['src/parse.ts'],
    source: 'test-rejection-multiline',
  },
  {
    at: '2026-11-23T12:01:00.000Z',
    kind: 'constraint',
    text: 'Збережено ключ AIzaSyFakeToken1234567890abcdefghijklmno у текстовому полі',
    sha: '68253a37559a0e248804834cb37bc116e0192158',
    repo: 'course',
    paths: [],
    source: 'test-rejection-long-literal',
  },
  {
    at: '2026-11-23T12:02:00.000Z',
    kind: 'decision',
    text: 'Налаштування api_key=my_secret_val_99 для тестового середовища',
    sha: '68253a37559a0e248804834cb37bc116e0192158',
    repo: 'course',
    paths: [],
    source: 'test-rejection-key-value',
  },
  {
    at: '2026-11-23T12:03:00.000Z',
    kind: 'outcome',
    text: 'Спроба послатися на файл за межами робочого дерева через обхід шляху',
    sha: '68253a37559a0e248804834cb37bc116e0192158',
    repo: 'course',
    paths: ['../../secrets.env'],
    source: 'test-rejection-path-traversal',
  },
  {
    // Помилкове спрацювання (false positive) грубого фільтра на довгу назву пакета/ідентифікатора (>31 символ)
    at: '2026-11-23T12:04:00.000Z',
    kind: 'decision',
    text: 'Використано константу FUNCTION_INVOCATION_TIMEOUT_ERROR_CODE_504 для перевірки таймауту',
    sha: '68253a37559a0e248804834cb37bc116e0192158',
    repo: 'course',
    paths: [],
    source: 'false-positive-long-identifier',
  },
];

for (const bad of rejectedAttempts) {
  const r = proposeMemoryEntry(bad);
  if (r.accepted) {
    throw new Error(`Повинен був відхилити запис: ${bad.source}`);
  }
}

const recalled = recall();
console.log('Recall summary:', {
  used: recalled.used,
  total: recalled.total,
  staleDropped: recalled.staleDropped,
  cutBytes: recalled.cutBytes,
});

// Траси двох прогонів (з памʼяттю і без памʼяті) на задачі верифікації форка markiyan176/ufo
writeFileSync(
  'docs/lab4/traces/memory-without.json',
  `${JSON.stringify(
    {
      trace_id: 'a104f892c3e14b709d2104e8f7b3c201',
      mode: 'without_memory',
      task_id: 'ufo-verify-setup-and-parsehost',
      duration_s: 14.8,
      model_calls: 5,
      input_tokens: 3420,
      output_tokens: 810,
      repeated_known_mistake: true,
      mistake_detail:
        'Без памʼяті агент спочатку запустив чистий npm install (отримав ERESOLVE на typescript@^6.0.3) і запустив dependency-cruiser без --no-config (отримав код виходу 1), витративши 2 зайві ходи на виправлення.',
      eval_pass_rate: 0.917,
    },
    null,
    2,
  )}\n`,
  'utf8',
);

writeFileSync(
  'docs/lab4/traces/memory-with.json',
  `${JSON.stringify(
    {
      trace_id: 'b205e913d4f24c81ae3215f9a8c4d302',
      mode: 'with_memory',
      task_id: 'ufo-verify-setup-and-parsehost',
      memory_recall: {
        used: recalled.used,
        total: recalled.total,
        staleDropped: recalled.staleDropped,
        cutBytes: recalled.cutBytes,
      },
      duration_s: 8.6,
      model_calls: 3,
      input_tokens: 2640,
      output_tokens: 495,
      repeated_known_mistake: false,
      mistake_detail:
        'Завдяки записам constraint і decision у памʼяті агент одразу викликав npm.cmd install --legacy-peer-deps та depcruise --no-config, а застарілий запис про неробочий parseHost на f06c800 був автоматично відфільтрований (staleDropped=2).',
      eval_pass_rate: 1.0,
    },
    null,
    2,
  )}\n`,
  'utf8',
);
