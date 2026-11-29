/**
 * Генератор таблиці аудиту вартості з сирих записів docs/lab4/traces/cost-*.jsonl (крок 07 Лаб. 4).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { summarise, type TaskCost } from './cost';

const dir = process.argv[2] ?? 'docs/lab4/traces';
const files = readdirSync(dir)
  .filter((f) => f.startsWith('cost-') && f.endsWith('.jsonl'))
  .sort();

console.log(
  '| Конфігурація | Задач | Пройдено | Частка успіху | Підняттів | Вхід | Кеш-читання | Кеш-запис | Вихід | Reasoning | Час, с | Токенів на пройдену |',
);
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');

for (const f of files) {
  const rows = readFileSync(join(dir, f), 'utf8')
    .replace(/^\ufeff/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TaskCost);
  const s = summarise(rows);
  const cfgName = f.replace(/^cost-|\.jsonl$/g, '');
  const fmt = (val: number, rep: string) =>
    rep.startsWith('0/') ? `не повідомлено (${rep})` : `${val} (${rep})`;

  console.log(
    `| ${cfgName} | ${s.tasks} | ${s.passed} | ${(s.pass_share * 100).toFixed(1)}% | ${s.escalations} | ${fmt(s.input_tokens, s.input_reported)} | ${fmt(s.cache_read, s.cache_read_reported)} | ${fmt(s.cache_write, s.cache_write_reported)} | ${fmt(s.output_tokens, s.output_reported)} | ${fmt(s.reasoning_tokens, s.reasoning_reported)} | ${Math.round(s.duration_s)} | ${s.tokens_per_passed ?? 'немає пройдених'} |`,
  );
}
