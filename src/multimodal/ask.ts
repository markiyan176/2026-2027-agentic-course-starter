/**
 * Мультимодальний вхід через канонічну частину FilePart AI SDK 7 (крок 05 Лабораторної 4):
 * - білий список медіатипів ALLOWED
 * - спільна константа MAX_BYTES = 3_000_000 (нижче за 4,5 МБ Vercel Hobby з урахуванням +1/3 base64)
 * - клієнтська перевірка validateClientUpload для дружнього повідомлення в браузері до 413 платформи
 * - детермінована перевірка сигнатури байтів (magic bytes) проти заявленого mediaType (випадок mm-10)
 */
import { google } from '@ai-sdk/google';
import { detectMediaType } from '@ai-sdk/provider-utils';
import { generateText } from 'ai';
import { readFile } from 'node:fs/promises';

/** Білий список — із переліку MIME, який приймає Gemini. Усе інше відхиляємо самі до виклику моделі. */
export const ALLOWED = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
]);

/**
 * Ліміт СВІДОМО нижчий за 4,5 MB тіла функції на Vercel Hobby (base64 роздуває байти на ≈1/3:
 * 3_000_000 байтів сирого файлу ≈ 4_000_000 байтів у base64 JSON-тілі < 4_500_000).
 * Використовується одночасно в браузері перед fetch() та на сервері.
 */
export const MAX_BYTES = 3_000_000;
export const MAX_ENCODED_BYTES = 4_100_000;

export type Rejected = {
  ok: false;
  reason: 'mediaType' | 'size' | 'mismatch';
  detail: string;
  userMessage: string;
};

/**
 * Клієнтська перевірка розміру й типу файлу У БРАУЗЕРІ перед надсиланням запиту.
 * Єдиний спосіб показати користувачеві зрозуміле українське повідомлення замість
 * платформної помилки 413 FUNCTION_PAYLOAD_TOO_LARGE, яка спрацьовує ДО серверного коду.
 */
export function validateClientUpload(file: {
  size: number;
  type: string;
  name?: string;
}): { ok: true; estimatedBase64Bytes: number } | Rejected {
  if (!ALLOWED.has(file.type)) {
    return {
      ok: false,
      reason: 'mediaType',
      detail: file.type || 'unknown',
      userMessage: `Формат файлу "${file.type || 'невідомий'}" не підтримується. Дозволені лише PNG, JPEG, WebP, HEIC/HEIF та PDF.`,
    };
  }
  const estimatedBase64Bytes = Math.ceil(file.size / 3) * 4;
  if (file.size > MAX_BYTES || estimatedBase64Bytes > MAX_ENCODED_BYTES) {
    return {
      ok: false,
      reason: 'size',
      detail: `${file.size} B (base64 ≈ ${estimatedBase64Bytes} B)`,
      userMessage: `Файл завеликий (${(file.size / 1_000_000).toFixed(2)} МБ). Ліміт прямої форми — 3,0 МБ (через стелю 4,5 МБ функції Vercel Hobby). Стисніть файл або скористайтеся посиланням Files API.`,
    };
  }
  return { ok: true, estimatedBase64Bytes };
}

/**
 * Перевіряє, чи фактичні magic-байти файлу не суперечать заявленому mediaType (випадок mm-10).
 */
export function checkSignatureMismatch(bytes: Uint8Array, declaredMediaType: string): string | null {
  const detected = detectMediaType({
    data: bytes,
    signatures: [
      { mediaType: 'image/png', bytesPrefix: [0x89, 0x50, 0x4e, 0x47] },
      { mediaType: 'image/jpeg', bytesPrefix: [0xff, 0xd8, 0xff] },
      { mediaType: 'application/pdf', bytesPrefix: [0x25, 0x50, 0x44, 0x46] }, // %PDF
    ],
  });
  if (detected && detected !== declaredMediaType) {
    return `declared ${declaredMediaType}, but signature is ${detected}`;
  }
  return null;
}

export async function askAboutFile(args: {
  path: string;
  mediaType: string;
  question: string;
  declaredSizeOverride?: number;
}) {
  if (!ALLOWED.has(args.mediaType)) {
    return {
      ok: false,
      reason: 'mediaType',
      detail: args.mediaType,
      userMessage: `Формат "${args.mediaType}" поза білим списком.`,
    } satisfies Rejected;
  }

  if (args.declaredSizeOverride !== undefined && args.declaredSizeOverride > MAX_BYTES) {
    return {
      ok: false,
      reason: 'size',
      detail: `${args.declaredSizeOverride} B`,
      userMessage: `Перевищено MAX_BYTES (${args.declaredSizeOverride} B > ${MAX_BYTES} B).`,
    } satisfies Rejected;
  }

  const bytes = await readFile(args.path);
  if (bytes.byteLength > MAX_BYTES) {
    return {
      ok: false,
      reason: 'size',
      detail: `${bytes.byteLength} B`,
      userMessage: `Перевищено MAX_BYTES (${bytes.byteLength} B > ${MAX_BYTES} B).`,
    } satisfies Rejected;
  }

  const mismatch = checkSignatureMismatch(bytes, args.mediaType);
  if (mismatch !== null) {
    return {
      ok: false,
      reason: 'mismatch',
      detail: mismatch,
      userMessage: `Невідповідність вмісту файлу заявленому медіатипу: ${mismatch}.`,
    } satisfies Rejected;
  }

  const r = await generateText({
    model: google.languageModel('gemini-2.5-flash'),
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'text',
            text: `${args.question}\nЯкщо відповіді у файлі немає або файл нечитабельний — відповідай «не знаю» і нічого не вгадуй. Для PDF обовʼязково вкажи номер сторінки у форматі [сторінка N].`,
          },
          // Канонічна частина FilePart у AI SDK 7 (ImagePart позначена @deprecated):
          // mediaType є ОБОВ'ЯЗКОВИМ полем.
          {
            type: 'file',
            mediaType: args.mediaType,
            filename: args.path,
            data: { type: 'data', data: bytes },
          },
        ],
      },
    ],
    telemetry: {
      isEnabled: true,
      functionId: `multimodal/${args.mediaType}`,
      recordInputs: false,
      recordOutputs: false,
    },
  });

  return { ok: true as const, text: r.text, usage: r.totalUsage };
}
