/**
 * Сховище постійної памʼяті харнеса (крок 04 Лабораторної 4):
 * - модель лише пропонує запис через інструмент proposeMemoryEntry зі строгою Zod-схемою
 * - дописує в docs/lab4/memory/store.jsonl ВИКЛЮЧНО код після детермінованих відмов
 * - читання в промпт обмежене двома межами (PROMPT_ENTRIES і PROMPT_BYTES)
 * - перевірка застарілості через git log --format=%H <sha>..HEAD -- <path> (fail-closed)
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { z } from 'zod';

export const DEFAULT_STORE_FILE = 'docs/lab4/memory/store.jsonl';
export const DEFAULT_FORK_DIR = process.env.FORK_DIR ?? '../ufo';

export const MAX_TEXT = 400; // запис — твердження, не документ
export const MAX_NEWLINES = 2; // більше — це вже схоже на файл
export const PROMPT_ENTRIES = 20; // дві межі читання в промпт
export const PROMPT_BYTES = 6000;

export const entry = z
  .object({
    at: z.string().min(1),
    /** Рішення / обмеження / результат задачі. Більше видів не буває. */
    kind: z.enum(['decision', 'constraint', 'outcome']),
    text: z.string().min(1).max(MAX_TEXT),
    /** Коміт, на момент якого твердження було правдою (зазвичай HEAD при записі). */
    sha: z.string().min(7),
    /** У ЯКОМУ репозиторії живуть paths. Без цього git перевіряє не той репозиторій. */
    repo: z.enum(['course', 'fork']),
    /** Файли, яких твердження стосується; порожній масив — глобальне твердження. */
    paths: z.array(z.string()).max(8),
    /** Звідки взято: вимір, прогін, permalink. Саме тут живуть посилання й хеші. */
    source: z.string().min(1),
  })
  .strict();

export type Entry = z.infer<typeof entry>;

/**
 * Перевірка канонічності шляху (захист від /memories/../../secrets.env та %2e%2e%2f).
 */
export function isPathTraversal(p: string, rootDir = '.'): boolean {
  if (/(\.\.\/|\.\.\\|%2e%2e%2f|%2e%2e\\)/i.test(p)) return true;
  if (/\b(\.env|\.env\.\w+|secrets\.env)\b/i.test(p)) return true;
  const absRoot = resolve(rootDir);
  const absTarget = resolve(absRoot, p);
  return absTarget !== absRoot && !absTarget.startsWith(absRoot + sep);
}

/**
 * Детерміновані відмови. Перевіряється ЛИШЕ text (і шляхи paths на обхід дерева):
 * посилання й хеші живуть у source і sha, інакше фільтр відхилив би власний запис
 * про зелений прогін. Повертає причину або null, якщо запис прийнятний.
 */
export function reject(e: Entry, rootDir = '.'): string | null {
  if ((e.text.match(/\n/g)?.length ?? 0) > MAX_NEWLINES) {
    return 'схоже на цілий файл';
  }
  // Груба, навмисно параноїдальна ознака секрету: довгий непробільний літерал
  if (/[A-Za-z0-9_\-]{32,}/.test(e.text)) {
    return 'схоже на ключ або токен';
  }
  if (
    /\b(api[_-]?key|token|secret|password)\b/i.test(e.text) &&
    /[=:]\s*\S{8,}/.test(e.text)
  ) {
    return 'схоже на секрет у форматі ключ=значення';
  }
  for (const p of e.paths) {
    if (isPathTraversal(p, rootDir)) {
      return `небезпечний шлях у paths: ${p}`;
    }
  }
  return null;
}

/** ЄДИНЕ місце, яке дописує у store. Модель сюди напряму не дотягується. */
export function remember(
  e: Entry,
  opts: { storeFile?: string; rootDir?: string; rejectLogFile?: string } = {},
): void {
  const parsed = entry.parse(e);
  const storeFile = opts.storeFile ?? DEFAULT_STORE_FILE;
  const why = reject(parsed, opts.rootDir ?? '.');
  if (why !== null) {
    const rejectLog = opts.rejectLogFile ?? 'docs/lab4/memory/rejections.jsonl';
    mkdirSync(dirname(rejectLog), { recursive: true });
    appendFileSync(
      rejectLog,
      `${JSON.stringify({ at: new Date().toISOString(), reason: why, kind: parsed.kind, source: parsed.source })}\n`,
      'utf8',
    );
    throw new Error(`запис відхилено: ${why}`);
  }
  mkdirSync(dirname(storeFile), { recursive: true });
  appendFileSync(storeFile, `${JSON.stringify(parsed)}\n`, 'utf8');
}

/**
 * Інструмент для моделі: модель лише пропонує запис, а код валідує його схемою
 * та детермінованими перевірками перед дописуванням.
 */
export function proposeMemoryEntry(
  rawInput: unknown,
  opts: { storeFile?: string; rootDir?: string; rejectLogFile?: string } = {},
): { accepted: true; entry: Entry } | { accepted: false; reason: string } {
  try {
    const parsed = entry.parse(rawInput);
    remember(parsed, opts);
    return { accepted: true, entry: parsed };
  } catch (err) {
    return {
      accepted: false,
      reason: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Чи були коміти ПІСЛЯ sha, що торкалися шляху, — у ТОМУ репозиторії,
 * який названо в полі repo. Падаємо ЗАКРИТО: невідомий коміт, не той
 * репозиторій або будь-яка помилка git означають «застаріле».
 */
export function stale(
  e: Entry,
  opts: { courseDir?: string | undefined; forkDir?: string | undefined } = {},
): boolean {
  if (e.paths.length === 0) return false; // глобальне твердження — перевіряти нічим
  const cwd = e.repo === 'fork' ? (opts.forkDir ?? DEFAULT_FORK_DIR) : (opts.courseDir ?? '.');
  return e.paths.some((p) => {
    try {
      // Спершу перевіряємо, що сам коміт sha існує в цьому репозиторії
      execFileSync('git', ['cat-file', '-e', `${e.sha}^{commit}`], {
        cwd,
        stdio: 'ignore',
      });
      const after = execFileSync(
        'git',
        ['log', '--format=%H', `${e.sha}..HEAD`, '--', p],
        { cwd, encoding: 'utf8' },
      );
      return after.trim() !== ''; // непорожньо = після sha файл змінювали
    } catch {
      return true; // не змогли перевірити — вважаємо застарілим (fail-closed)
    }
  });
}

export type Recall = {
  text: string;
  used: number;
  total: number;
  staleDropped: number;
  cutBytes: number;
};

/** Читання в промпт: дві межі, застарілі — геть, і ЧИСЛА про те, що обрізано. */
export function recall(
  opts: {
    storeFile?: string;
    courseDir?: string;
    forkDir?: string;
    maxEntries?: number;
    maxBytes?: number;
  } = {},
): Recall {
  const storeFile = opts.storeFile ?? DEFAULT_STORE_FILE;
  const maxEntries = opts.maxEntries ?? PROMPT_ENTRIES;
  const maxBytes = opts.maxBytes ?? PROMPT_BYTES;

  if (!existsSync(storeFile)) {
    return { text: '', used: 0, total: 0, staleDropped: 0, cutBytes: 0 };
  }
  const all = readFileSync(storeFile, 'utf8')
    .replace(/^\ufeff/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '')
    .map((l) => entry.parse(JSON.parse(l)));

  const fresh = all.filter(
    (e) => !stale(e, { courseDir: opts.courseDir, forkDir: opts.forkDir }),
  );
  const staleDropped = all.length - fresh.length;
  const lines: string[] = [];
  let bytes = 0;
  let cutBytes = 0;

  for (const e of fresh.slice().reverse()) {
    // найновіші першими
    const line = `- [${e.kind}] ${e.text} (${e.sha.slice(0, 7)}; ${e.source})`;
    const size = Buffer.byteLength(line, 'utf8');
    if (lines.length >= maxEntries || bytes + size > maxBytes) {
      cutBytes += size;
      continue;
    }
    lines.push(line);
    bytes += size;
  }

  return {
    text: lines.join('\n'),
    used: lines.length,
    total: all.length,
    staleDropped,
    cutBytes,
  };
}
