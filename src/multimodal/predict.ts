/**
 * Прогноз вартості мультимодального входу в токенах (крок 05 Лабораторної 4)
 * і зіставлення з РІЗНИЦЕЮ між викликом із файлом та текстовою базою.
 */

/** PDF: «Each document page is equivalent to 258 tokens». */
export const pdfTokens = (pages: number): number => pages * 258;

/**
 * Зображення: 258 токенів, якщо ОБИДВІ сторони ≤ 384 px;
 * інакше зображення ріжеться на плитки 768×768, по 258 токенів на плитку.
 */
export function imageTokens(w: number, h: number): number {
  if (w <= 384 && h <= 384) return 258;
  const tiles = Math.ceil(w / 768) * Math.ceil(h / 768);
  return tiles * 258;
}

/** Аудіо: «32 tokens per second of audio (1 minute = 1,920 tokens)». */
export const audioTokens = (seconds: number): number => Math.ceil(seconds) * 32;

/**
 * Порівнює прогноз токенів файлу з різницею (inputTokensЗФайлом - текстоваБазаБезФайлу).
 * Якщо провайдер не повідомив inputTokens (undefined), повертає 'не повідомлено' (а не 0!).
 */
export function compareWithTextBase(args: {
  reportedInputTokens: number | undefined;
  textBaseInputTokens: number;
  predictedFileTokens: number;
}): {
  reported: number | 'не повідомлено';
  diffFromBase: number | 'не повідомлено';
  predicted: number;
  delta: number | 'не повідомлено';
  matchesPrediction: boolean;
} {
  if (args.reportedInputTokens === undefined) {
    return {
      reported: 'не повідомлено',
      diffFromBase: 'не повідомлено',
      predicted: args.predictedFileTokens,
      delta: 'не повідомлено',
      matchesPrediction: false,
    };
  }
  const diff = args.reportedInputTokens - args.textBaseInputTokens;
  const delta = diff - args.predictedFileTokens;
  return {
    reported: args.reportedInputTokens,
    diffFromBase: diff,
    predicted: args.predictedFileTokens,
    delta,
    matchesPrediction: Math.abs(delta) <= 16,
  };
}
