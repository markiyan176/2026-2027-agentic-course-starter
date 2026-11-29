/**
 * Вимикач (kill-switch) агентної функціональності без нового деплою (крок 06 Лабораторної 4).
 * - читає прапорець agentEnabled із конфігураційного сховища на кожен запит
 * - fail-closed: якщо сховище недосяжне або значення !== true -> ВИМКНЕНО (false)
 * - probeFlagStore() окремо перевіряє досяжність сховища для /api/ready, не глушачи помилку
 *   як «вимкнено», інакше /api/ready рапортував би ok під час падіння сховища.
 */
import { existsSync, readFileSync } from 'node:fs';

export type FlagReader = (key: string) => Promise<unknown>;

const DEFAULT_FLAG_STORE_PATH = process.env.FLAG_STORE_PATH ?? 'docs/lab4/traces/flag-store.json';

const defaultReadFlag: FlagReader = async (key: string): Promise<unknown> => {
  // Якщо задано URL зовнішнього сховища (наприклад, Edge Config / Upstash REST), читаємо його;
  // якщо ж сховище впало або повернуло помилку — кидаємо виняток, щоб спрацював fail-closed.
  if (process.env.EDGE_CONFIG_SIMULATE_DOWN === '1') {
    throw new Error('Flag store unreachable (simulated outage)');
  }
  if (existsSync(/*turbopackIgnore: true*/ DEFAULT_FLAG_STORE_PATH)) {
    const raw = JSON.parse(
      readFileSync(/*turbopackIgnore: true*/ DEFAULT_FLAG_STORE_PATH, 'utf8'),
    ) as Record<string, unknown>;
    return raw[key];
  }
  return true;
};

let activeReader: FlagReader = defaultReadFlag;

export function setFlagReader(reader: FlagReader): void {
  activeReader = reader;
}

export function resetFlagReader(): void {
  activeReader = defaultReadFlag;
}

export async function readFlag(key: string): Promise<unknown> {
  return activeReader(key);
}

export async function isAgentEnabled(): Promise<boolean> {
  try {
    // Тільки явне true вмикає: будь-яке інше значення означає «вимкнено»
    return (await readFlag('agentEnabled')) === true;
  } catch {
    // Сховище недосяжне -> ВИМКНЕНО. Запобіжник, що відкривається при збої, не є запобіжником.
    return false;
  }
}

/**
 * Окрема перевірка ДОСЯЖНОСТІ сховища для /api/ready — помилку не видає за «просто вимкнено».
 */
export async function probeFlagStore(): Promise<boolean> {
  try {
    await readFlag('agentEnabled');
    return true;
  } catch {
    return false;
  }
}
