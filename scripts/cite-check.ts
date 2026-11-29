/**
 * Детермінована перевірка цитат глибокого дослідження (крок 04 Лабораторної 4).
 * Запускається ДО верифікатора на моделі: модель не має обговорювати твердження,
 * цитата якого не існує у форку.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Cite = {
  id?: string;
  claim?: string;
  sha: string;
  file?: string;
  line?: number;
};

const FORK = process.env.FORK_DIR ?? '../ufo';

function git(args: string[], cwd = FORK): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' });
}

/**
 * Перевіряє канонічність шляху файлу відносно кореня форка (захист від symlink / ../).
 */
export function assertCanonicalInFork(file: string, forkDir = FORK): string | null {
  if (/(\.\.\/|\.\.\\|%2e%2e)/i.test(file)) {
    return `відхилено обхід шляху: ${file}`;
  }
  try {
    const canonRoot = realpathSync(resolve(forkDir));
    const target = resolve(canonRoot, file);
    if (target !== canonRoot && !target.startsWith(canonRoot + sep)) {
      return `шлях ${file} виходить за межі кореня форка`;
    }
    return null;
  } catch {
    return `корінь форка ${forkDir} недосяжний`;
  }
}

export function check(c: Cite, forkDir = FORK): string | null {
  if (c.file !== undefined) {
    const pathErr = assertCanonicalInFork(c.file, forkDir);
    if (pathErr !== null) return pathErr;
  }
  try {
    git(['cat-file', '-e', `${c.sha}^{commit}`], forkDir);
  } catch {
    return `коміту ${c.sha} у форку немає`;
  }
  if (c.file === undefined || c.line === undefined) return null;
  try {
    // -L n,n прив'язує цитату до конкретного рядка на конкретному коміті
    git(['blame', '-L', `${c.line},${c.line}`, c.sha, '--', c.file], forkDir);
  } catch {
    return `${c.file}:${c.line} на ${c.sha} не існує`;
  }
  return null;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const citesPath = process.argv[2] ?? 'docs/lab4/research-cites.json';
  const cites = JSON.parse(readFileSync(citesPath, 'utf8').replace(/^\ufeff/, '')) as Cite[];
  const bad = cites.map((c) => ({ c, why: check(c) })).filter((r) => r.why !== null);
  for (const r of bad) console.error(`${JSON.stringify(r.c)} — ${r.why}`);
  console.log(`цитат: ${cites.length}, не підтверджено: ${bad.length}`);
  if (bad.length > 0) process.exit(1);
}
