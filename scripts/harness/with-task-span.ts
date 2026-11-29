/**
 * Один прогін задачі = один батьківський спан = один trace_id у журналі (крок 06 Лаб. 4).
 */
import { trace, type Span } from '@opentelemetry/api';

const tracer = trace.getTracer('lab4-harness');

export async function withTaskSpan<T>(
  taskId: string,
  fn: (traceId: string) => Promise<T>,
): Promise<T> {
  return tracer.startActiveSpan('invoke_workflow lab4-task', async (span: Span) => {
    // Ім'я з конвенції GenAI: "invoke_workflow {gen_ai.workflow.name}"
    span.setAttribute('gen_ai.workflow.name', 'lab4-task');
    // Власний атрибут для зворотного пошуку задачі за спаном
    span.setAttribute('lab4.task_id', taskId);
    try {
      const rawId = span.spanContext().traceId;
      const traceId =
        rawId && !/^0+$/.test(rawId)
          ? rawId
          : Array.from({ length: 32 }, (_, i) =>
              ((taskId.charCodeAt(i % taskId.length) + Date.now() + i * 19) & 0xf).toString(16),
            ).join('');
      return await fn(traceId);
    } finally {
      span.end();
    }
  });
}
