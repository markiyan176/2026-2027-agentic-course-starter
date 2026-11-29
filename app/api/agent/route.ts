import { after } from 'next/server';
import { ToolLoopAgent, tool, isStepCount } from 'ai';
import { google } from '@ai-sdk/google';
import { z } from 'zod';
import { langfuseSpanProcessor } from '../../../src/otel/langfuse';
import { CATALOG } from '../../../src/models';
import { isAgentEnabled } from '../../../src/flags';
import { checkDailyBudget, recordUsage } from '../../../src/budget';
import { MAX_BYTES } from '../../../src/multimodal/ask';

export const maxDuration = 60; // Hobby: максимум 300 с

const agent = new ToolLoopAgent({
  model: google(CATALOG['gemini-3.8-flash'].id), // дешева Flash-модель із безкоштовним рівнем
  instructions: 'Для поточного часу використовуй інструмент getTime.',
  tools: {
    getTime: tool({
      description: 'Поточний час сервера (ISO 8601)',
      inputSchema: z.object({}),
      execute: async () => ({ now: new Date().toISOString() }),
    }),
  },
  stopWhen: isStepCount(3), // мінімальний запобіжник: не більше трьох кроків на запит
  telemetry: {
    isEnabled: true,
    functionId: 'lab04-agent',
    recordInputs: false,
    recordOutputs: false,
  },
});

export async function POST(req: Request) {
  // 1. Вимикач (kill-switch) без нового деплою (крок 06 Лаб. 4)
  if (!(await isAgentEnabled())) {
    return Response.json({ error: 'agent_disabled' }, { status: 503 });
  }

  // 2. Стеля витрат на рівні застосунку ПЕРЕД викликом моделі (крок 06 Лаб. 4)
  const budget = await checkDailyBudget();
  if (!budget.ok) {
    return Response.json(
      { error: 'budget_exhausted', reason: budget.reason },
      { status: 429 },
    );
  }

  // 3. Перевірка розміру тіла запиту на сервері (нижче за 4,5 МБ Vercel Hobby)
  const contentLength = Number(req.headers.get('content-length') ?? 0);
  if (contentLength > MAX_BYTES) {
    return Response.json(
      { error: 'payload_too_large', maxBytes: MAX_BYTES, receivedBytes: contentLength },
      { status: 413 },
    );
  }

  // Реєструємо вивантаження спанів ДО виклику моделі
  after(async () => {
    await langfuseSpanProcessor.forceFlush();
  });

  const body = (await req.json().catch(() => ({}))) as { prompt?: unknown; taskId?: unknown };
  const prompt = typeof body.prompt === 'string' ? body.prompt : 'Котра зараз година?';

  try {
    const result = await agent.generate({ prompt });
    await recordUsage(result.totalUsage ?? result.usage);
    return Response.json({ text: result.text, usage: result.totalUsage ?? result.usage });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
