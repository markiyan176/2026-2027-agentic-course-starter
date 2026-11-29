/**
 * Ініціалізація телеметрії застосунку (крок 06 Лабораторної 4):
 * - registerTelemetry(new OpenTelemetry()) з @ai-sdk/otel
 * - OTLPTraceExporter (HTTP) читає ендпойнт і заголовки зі змінних середовища
 * - forceFlushTelemetry() вивантажує буферизовані спани перед завершенням serverless-функції
 * - recordInputs і recordOutputs завжди false (без вмісту запитів і персональних даних)
 */
import { OpenTelemetry } from '@ai-sdk/otel';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { NodeTracerProvider } from '@opentelemetry/sdk-trace-node';
import { registerTelemetry } from 'ai';

let initialized = false;
let spanProcessor: BatchSpanProcessor | null = null;

export function initAppTelemetry(): void {
  if (initialized) return;
  initialized = true;

  // 1. Експортер OTLP/HTTP: URL і заголовки беруться зі змінних середовища
  //    OTEL_EXPORTER_OTLP_ENDPOINT та OTEL_EXPORTER_OTLP_HEADERS (не хардкодяться в коді).
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;
  const exporter = new OTLPTraceExporter(endpoint ? { url: endpoint } : {});
  spanProcessor = new BatchSpanProcessor(exporter);
  const provider = new NodeTracerProvider({
    spanProcessors: [spanProcessor],
  });
  provider.register();

  // 2. Реєстрація інтеграції AI SDK 7 (конвенції GenAI: invoke_agent, chat, execute_tool)
  registerTelemetry(new OpenTelemetry());
}

/**
 * Вивантажує буфер спанів перед завершенням обробника запиту на Vercel Hobby,
 * щоб спани не гинули разом із процесом функції.
 */
export async function flushAppTelemetry(): Promise<void> {
  if (spanProcessor) {
    await spanProcessor.forceFlush();
  }
}
