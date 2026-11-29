/**
 * Мультимодальний вихід (крок 05 Лабораторної 4):
 * generateSpeech і transcribe в ai@7 НЕ експериментальні
 * (experimental_generateSpeech та experimental_transcribe — застарілі аліаси @deprecated).
 * Моделі обрані з колонки Free Tier («Free of charge»):
 * - gemini-3.8-flash-tts для синтезу мовлення
 * - gemini-3.5-transcribe для транскрипції
 */
import { google } from '@ai-sdk/google';
import { generateSpeech, transcribe } from 'ai';

export async function speak(text: string) {
  const res = await generateSpeech({
    // «Free of charge» на безкоштовному рівні (на відміну від gemini-2.5-pro-preview-tts, де стоїть «Not available»)
    model: google.speech('gemini-3.8-flash-tts'),
    text,
    telemetry: {
      isEnabled: true,
      functionId: 'multimodal/speech',
      recordInputs: false,
      recordOutputs: false,
    },
  });
  return res;
}

export async function listen(audio: Uint8Array) {
  const res = await transcribe({
    model: google.transcription('gemini-3.5-transcribe'), // «Free of charge»
    audio,
    telemetry: {
      isEnabled: true,
      functionId: 'multimodal/transcribe',
      recordInputs: false,
      recordOutputs: false,
    },
  });
  return res;
}
