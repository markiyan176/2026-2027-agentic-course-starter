/**
 * Ендпойнт готовності GET /api/ready (крок 06 Лабораторної 4):
 * - перевіряє наявність ключа моделі, досяжність сховища прапорця (probeFlagStore)
 *   та залишок добового бюджету (checkDailyBudget)
 * - НЕ викликає модель, щоб монітор готовності не спалював добову квоту.
 */
import { checkDailyBudget } from '../../../src/budget';
import { probeFlagStore } from '../../../src/flags';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const budgetStatus = await checkDailyBudget();
  const checks = {
    key: Boolean(
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
        process.env.GEMINI_API_KEY ||
        process.env.MODEL_API_KEY,
    ),
    flagStore: await probeFlagStore(), // досяжність сховища, а не значення прапорця
    budget: budgetStatus.ok,
  };
  const ok = Object.values(checks).every(Boolean);
  return Response.json(
    {
      ok,
      checks,
      at: new Date().toISOString(),
    },
    { status: ok ? 200 : 503 },
  );
}
