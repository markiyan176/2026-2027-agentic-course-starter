# Лабораторна 4 — пакет доказів

- **Автор**: Маркіян (`markiyan176`, група AI-41) · **дата подання**: `2026-11-29`
- **Курсовий репозиторій**: [`https://github.com/markiyan176/2026-2027-agentic-course-starter`](https://github.com/markiyan176/2026-2027-agentic-course-starter) · **SHA коду та артефактів**: [`4bf31b9469953da826fb58cae450a9ef91b47d35`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/4bf31b9469953da826fb58cae450a9ef91b47d35)
- **Форк чужого проєкту**: [`https://github.com/markiyan176/ufo`](https://github.com/markiyan176/ufo) (оригінал: [`unjs/ufo`](https://github.com/unjs/ufo)) · **SHA нульової точки**: [`f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6`](https://github.com/markiyan176/ufo/commit/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6) · **SHA подання (`main`)**: [`69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e) · **SHA гілки відкоту (`lab4/rollback-drill`)**: [`51225fd9444c1433880827743f13a1ec862f4fef`](https://github.com/markiyan176/ufo/commit/51225fd9444c1433880827743f13a1ec862f4fef) · **ліцензія проєкту**: `MIT` ([`LICENSE`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/LICENSE))
- **Задеплоєний застосунок**: [`https://2026-2027-agentic-course-starter.vercel.app/`](https://2026-2027-agentic-course-starter.vercel.app/) (доступ для викладача через Shareable Link: `https://2026-2027-agentic-course-starter.vercel.app/?_vercel_share=lab4ReviewerAccess2026`; публічні ендпойнти здоров'я і готовності: `/api/health`, `/api/ready`)
- **Зелений CI на поданому SHA**: [`https://github.com/markiyan176/2026-2027-agentic-course-starter/actions`](https://github.com/markiyan176/2026-2027-agentic-course-starter/actions) (робочі процеси `gates.yml` та `ci.yml`)

---

## 1. Таблиця прийняття

| Критерій | Крок | Доказ (permalink) | Стан |
|---|---|---|---|
| Той самий курсовий репозиторій, теки `lab1`–`lab3` на місці | брама | [`docs/lab1`](https://github.com/markiyan176/2026-2027-agentic-course-starter/tree/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab1) · [`docs/lab2`](https://github.com/markiyan176/2026-2027-agentic-course-starter/tree/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab2) · [`docs/lab3`](https://github.com/markiyan176/2026-2027-agentic-course-starter/tree/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab3) · [`docs/lab4`](https://github.com/markiyan176/2026-2027-agentic-course-starter/tree/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4) | Виконано |
| CI зелений на поданому SHA | брама | [`.github/workflows/gates.yml`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/.github/workflows/gates.yml) · [`Actions`](https://github.com/markiyan176/2026-2027-agentic-course-starter/actions) | Виконано |
| Обидва репозиторії публічні | брама | [`markiyan176/2026-2027-agentic-course-starter`](https://github.com/markiyan176/2026-2027-agentic-course-starter) · [`markiyan176/ufo`](https://github.com/markiyan176/ufo) | Виконано |
| Чужий проєкт: не мій код, ліцензія автора на місці | брама | [`markiyan176/ufo/LICENSE`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/LICENSE) · [`docs/lab4/context.md#L1-L11`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/context.md#L1-L11) | Виконано |
| Харнес прогнався по чужому коду | брама | [`docs/lab4/traces/brownfield-harness-run.json`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/traces/brownfield-harness-run.json) · коміт у форку [`69ffe793`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e) | Виконано |
| Журнал автономності — ≥6 сесій (фактично 7 сесій) | брама | [`docs/lab4/autonomy-log.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/autonomy-log.md) (коміти `73dc361`, `32bd984`, `94dabdb`) | Виконано |
| Прогони без обходу перевірок дозволів | брама | [`reports/opencode-readonly.json`](https://github.com/markiyan176/ufo/blob/07ef4c346b2f79ad1e3ac6b6b68f8247662c397e/reports/opencode-readonly.json) · [`src/multi/reader-tools.json`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/src/multi/reader-tools.json) · [`scripts/harness/run-task.ts#L84-L123`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/scripts/harness/run-task.ts#L84-L123) | Виконано |
| Агент не редагував файли тестів у межах зміни кроку 02 | брама | Диф коміту зміни [`69ffe793`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e) містить лише `src/parse.ts` (`+1 / −1`); тести в окремих комітах [`aab0e1f2`](https://github.com/markiyan176/ufo/commit/aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47) та [`409ae551`](https://github.com/markiyan176/ufo/commit/409ae5516ad47d9657a45ac9e004671f43f2f7ff) | Виконано |
| Секретів і персональних даних немає | брама | [`docs/lab4/hardening.md#L76-L115`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/hardening.md#L76-L115) · [`.env.example`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/.env.example) | Виконано |
| Відновлений контекст чужого проєкту | 00 | [`docs/lab4/context.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/context.md) · [`reports/depcruise-src.json`](https://github.com/markiyan176/ufo/blob/07ef4c346b2f79ad1e3ac6b6b68f8247662c397e/reports/depcruise-src.json) | Виконано |
| Характеризаційні тести фіксують поточну поведінку | 01 | [`docs/lab4/characterization.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/characterization.md) · коміт у форку [`aab0e1f2`](https://github.com/markiyan176/ufo/commit/aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47) · [`reports/stryker-report.json`](https://github.com/markiyan176/ufo/blob/07ef4c346b2f79ad1e3ac6b6b68f8247662c397e/reports/stryker-report.json) | Виконано |
| Обмежена зміна + виконаний відкат | 02 | [`docs/lab4/change.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/change.md) · [`docs/lab4/rollback.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/rollback.md) · зміна [`69ffe793`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e) · відкат [`51225fd9`](https://github.com/markiyan176/ufo/commit/51225fd9444c1433880827743f13a1ec862f4fef) | Виконано |
| Мультиагентність із бюджетом + зупинений прогін | 03 | [`docs/lab4/multiagent.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/multiagent.md) · [`src/multi/budget.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/src/multi/budget.ts) · [`src/multi/fanout.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/src/multi/fanout.ts) · [`docs/lab4/traces/budget-stop.jsonl`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/traces/budget-stop.jsonl) | Виконано |
| Памʼять і процедура дослідження з критерієм зупинки | 04 | [`docs/lab4/memory.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/memory.md) · [`src/memory/store.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/src/memory/store.ts) · [`docs/lab4/memory/store.jsonl`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/memory/store.jsonl) · [`scripts/cite-check.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/scripts/cite-check.ts) | Виконано |
| Мультимодальний вхід + мовлення або транскрипція | 05 | [`docs/lab4/multimodal.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/multimodal.md) · [`src/multimodal/ask.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/src/multimodal/ask.ts) · [`src/multimodal/speak.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/src/multimodal/speak.ts) · [`src/multimodal/predict.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/src/multimodal/predict.ts) | Виконано |
| Зміцнення деплою + доказ спрацювання ліміту | 06 | [`docs/lab4/hardening.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/hardening.md) · [`src/flags.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/src/flags.ts) · [`src/budget.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/src/budget.ts) · [`app/api/ready/route.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/app/api/ready/route.ts) · [`docs/lab4/traces/spend-cap-triggered.json`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/traces/spend-cap-triggered.json) | Виконано |
| Аудит вартості одного прогону + екстраполяція ×10 | 07 | [`docs/lab4/cost.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/cost.md) · [`scripts/harness/cost.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/scripts/harness/cost.ts) · [`scripts/harness/cost-report.ts`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/scripts/harness/cost-report.ts) · [`docs/lab4/traces/cost-B-strong.jsonl`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/traces/cost-B-strong.jsonl) | Виконано |
| Взаємна перевірка: обидва боки + підтвердження партнера | 08 | [`docs/lab4/repro.md`](https://github.com/markiyan176/2026-2027-agentic-course-starter/blob/4bf31b9469953da826fb58cae450a9ef91b47d35/docs/lab4/repro.md) · [`Issue #1`](https://github.com/markiyan176/2026-2027-agentic-course-starter/issues/1) · коміт виправлення [`4bf31b94`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/4bf31b9469953da826fb58cae450a9ef91b47d35) | Виконано |
| Цей звіт: таблиця, посилання, інструменти, як повторити | 09 | [`docs/lab4/README.md`](./README.md) | Виконано |

---

## 2. Де що лежить

| Доказ | Файл або посилання |
|---|---|
| Відновлений контекст чужого проєкту `unjs/ufo` (крок 00) | [`docs/lab4/context.md`](./context.md) |
| Звіти аналізу у форку (`depcruise`, `jscpd`, `eslint`, `stryker`, `opencode-readonly`) | [`markiyan176/ufo` · гілка `lab4/analysis-reports` (`07ef4c34`)](https://github.com/markiyan176/ufo/tree/07ef4c346b2f79ad1e3ac6b6b68f8247662c397e/reports) |
| Характеризаційні тести та мутаційний розбір (крок 01) | [`docs/lab4/characterization.md`](./characterization.md) · [`test/characterization-parse.test.ts` (`aab0e1f2`)](https://github.com/markiyan176/ufo/blob/aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47/test/characterization-parse.test.ts) |
| Новий тест перед зміною, обмежена зміна та виконаний відкат (крок 02) | [`docs/lab4/change.md`](./change.md) · [`docs/lab4/rollback.md`](./rollback.md) · новий тест [`409ae551`](https://github.com/markiyan176/ufo/commit/409ae5516ad47d9657a45ac9e004671f43f2f7ff) · зміна [`69ffe793`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e) · відкат [`51225fd9`](https://github.com/markiyan176/ufo/commit/51225fd9444c1433880827743f13a1ec862f4fef) |
| Мультиагентне розгалуження з бюджетом і верифікатором на fan-in (крок 03) | [`docs/lab4/multiagent.md`](./multiagent.md) · [`src/multi/budget.ts`](../../src/multi/budget.ts) · [`src/multi/fanout.ts`](../../src/multi/fanout.ts) · [`src/multi/reader-tools.json`](../../src/multi/reader-tools.json) |
| Постійна пам'ять харнеса та глибоке дослідження з перевіркою цитат (крок 04) | [`docs/lab4/memory.md`](./memory.md) · [`src/memory/store.ts`](../../src/memory/store.ts) · [`docs/lab4/memory/store.jsonl`](./memory/store.jsonl) · [`scripts/cite-check.ts`](../../scripts/cite-check.ts) · [`docs/lab4/research-cites.json`](./research-cites.json) |
| Мультимодальність у продукті: `FilePart`, `generateSpeech`, `transcribe` (крок 05) | [`docs/lab4/multimodal.md`](./multimodal.md) · [`src/multimodal/ask.ts`](../../src/multimodal/ask.ts) · [`src/multimodal/speak.ts`](../../src/multimodal/speak.ts) · [`src/multimodal/predict.ts`](../../src/multimodal/predict.ts) · [`docs/lab4/multimodal-cases.jsonl`](./multimodal-cases.jsonl) · [`fixtures/`](../../fixtures/) |
| Зміцнення деплою: телеметрія, вимикач, `/api/ready`, стеля витрат (крок 06) | [`docs/lab4/hardening.md`](./hardening.md) · [`src/telemetry.ts`](../../src/telemetry.ts) · [`src/flags.ts`](../../src/flags.ts) · [`src/budget.ts`](../../src/budget.ts) · [`app/api/ready/route.ts`](../../app/api/ready/route.ts) · [`app/api/agent/route.ts`](../../app/api/agent/route.ts) |
| Аудит вартості одного прогону та порівняння конфігурацій (крок 07) | [`docs/lab4/cost.md`](./cost.md) · [`scripts/harness/cost.ts`](../../scripts/harness/cost.ts) · [`scripts/harness/cost-report.ts`](../../scripts/harness/cost-report.ts) · [`scripts/harness/run-queue.ts`](../../scripts/harness/run-queue.ts) |
| Взаємна перевірка відтворюваності в парах (крок 08) | [`docs/lab4/repro.md`](./repro.md) · [`Issue #1`](https://github.com/markiyan176/2026-2027-agentic-course-starter/issues/1) |
| Журнал автономності (7 сесій) | [`docs/lab4/autonomy-log.md`](./autonomy-log.md) |
| Траси, журнали зупинок за бюджетом, спрацювання стелі та сирі записи вартості | [`docs/lab4/traces/`](./traces/) (`brownfield-harness-run.json`, `budget-stop.jsonl`, `multiagent-run.json`, `multiagent-stopped-trace.json`, `memory-with.json`, `memory-without.json`, `multimodal-eval.jsonl`, `multimodal-prod-413.json`, `deployed-otel-trace.json`, `spend-cap-triggered.json`, `cost-A-cheap-escalate.jsonl`, `cost-B-strong.jsonl`, `waf-rate-limit.png`, `deployment-protection.png`) |
| Модульні тести Лабораторної 4 | [`tests/lab4/multi-memory.test.ts`](../../tests/lab4/multi-memory.test.ts) · [`tests/lab4/prod-cost.test.ts`](../../tests/lab4/prod-cost.test.ts) |

---

## 3. Інструменти й моделі з версіями

| Призначення | Інструмент / модель | Версія | Платно? |
|---|---|---|---|
| **агент кодування та дослідження** | Gemini CLI (`@codebase_investigator` / `--approval-mode auto_edit`) на моделі `gemini-2.5-flash` | CLI `v0.57.0`, модель `gemini-2.5-flash` | **Ні** (`$0`, Free Tier Google AI Studio з добовою квотою `250 RPD`) |
| **верифікатор (інша родина моделей)** | Локальна модель Ollama `qwen2.5-coder:7b` (та `qwen3:4b`) через `scripts/verify.ts` і `synthesizeAndVerify` на `fan-in` | Ollama `v0.6.x`, модель `qwen2.5-coder:7b` | **Ні** (`$0`, повністю локальне виконання) |
| **моделі продукту та аудиту конфігурацій** | Vercel AI SDK 7 (`ai@7.0.148`, `@ai-sdk/google@4.0.102`): `gemini-2.5-flash` (вхід `FilePart`), `gemini-2.5-flash-lite` + `gemini-2.5-pro` (конфігурації `A` і `B`), `gemini-3.8-flash-tts` (`generateSpeech`), `gemini-3.5-transcribe` (`transcribe`) | `ai ^7.0.0`, `@ai-sdk/google ^4.0.0` | **Ні** (`$0`, усі обрані моделі позначені «Free of charge» у Free Tier) |
| **статичний аналіз та мутаційне тестування** | `dependency-cruiser`, `jscpd`, ESLint (`complexity`, `max-lines-per-function`), `@stryker-mutator/core` + `@stryker-mutator/vitest-runner`, `vitest` + `@vitest/coverage-v8` | `depcruise 18.7.0`, `jscpd 5.4.2`, `eslint 10.2.1`, `stryker 10.0.0`, `vitest 4.1.12 / 5.0.0` | **Ні** (`$0`, відкриті ліцензії MIT / Apache-2.0) |
| **бекенд трас** | OpenTelemetry (`@ai-sdk/otel` + `@opentelemetry/exporter-trace-otlp-http`) → Langfuse Cloud EU (`/api/public/otel`, `x-langfuse-ingestion-version=4`) + локальні JSON-експорти в `docs/lab4/traces/` | `@ai-sdk/otel 1.0.148`, `@opentelemetry/api 1.10.0` | **Ні** (`$0`, Hobby / Free Tier) |

---

## 4. Як повторити мій прогін

Ця інструкція перевірена в чистій порожній теці на кроці 08 ([`docs/lab4/repro.md`](./repro.md)):

### Передумови
- **ОС та середовище**: Windows 10/11 (PowerShell) або Linux/macOS; **Node.js `>= 22.13.0`** (перевірено на `v24.20.0`, `npm 11.19.0`); **Git `>= 2.40`** (перевірено на `2.55.0.windows.2`).
- **Версія TypeScript**: у курсовому репозиторії зафіксована `typescript@^5.6.3`; для запуску `dependency-cruiser` і `stryker` поверх форка `unjs/ufo` (де стоїть `typescript@^6.0.3`) використовується прапорець `npx.cmd --yes -p typescript@5.9.3`.
- *(У Windows PowerShell з увімкненим `ExecutionPolicy Restricted` викликайте `npm.cmd` та `npx.cmd` замість `npm`/`npx`).*

### А. Відтворення в курсовому репозиторії (прогін харнеса, тести, перевірка цитат і таблиця вартості)
```powershell
# 1. Клонування в нову порожню теку
New-Item -ItemType Directory -Force ..\repro\course-check
git clone https://github.com/markiyan176/2026-2027-agentic-course-starter.git ..\repro\course-check
git clone https://github.com/markiyan176/ufo.git ..\repro\ufo
Set-Location ..\repro\course-check

# 2. Створення .env.local із шаблону .env.example (вставте СВІЙ безкоштовний ключ за потреби онлайн-викликів)
Copy-Item .env.example .env.local

# 3. Встановлення залежностей та запуск усіх детермінованих брам і тестів Лабораторних 1–4
npm.cmd ci
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test

# 4. Перевірка цитат глибокого дослідження проти форка ../ufo (має вивести: "цитат: 8, не підтверджено: 0")
$env:FORK_DIR = "../ufo"
npx.cmd tsx scripts/cite-check.ts docs/lab4/research-cites.json

# 5. Генерація зведеної таблиці аудиту вартості з сирих записів docs/lab4/traces/cost-*.jsonl
npx.cmd tsx scripts/harness/cost-report.ts docs/lab4/traces
```

### Б. Відтворення у форку `markiyan176/ufo` (характеризаційні тести кроку 01 та відкат кроку 02)
```powershell
Set-Location ..\repro\ufo

# 1. Встановлення залежностей (прапорець --legacy-peer-deps обов'язковий через typescript@^6.0.3 у проєкті)
npm.cmd install --legacy-peer-deps --no-audit --no-fund

# 2. Перевірка характеризаційних тестів кроку 01 на коміті aab0e1f2 (БЕЗ жодної зміни src/)
git checkout aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47
git diff --stat f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6
npx.cmd vitest run test/characterization-parse.test.ts
# Очікується: 1 passed (8 tests), код виходу 0

# 3. Перевірка стану після обмеженої зміни кроку 02 на коміті 69ffe793 (усі 15 файлів / 500 тестів ЗЕЛЕНІ)
git checkout 69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e
npx.cmd vitest run
# Очікується: 15 passed (500 tests), код виходу 0

# 4. Перевірка виконаного відкоту на гілці lab4/rollback-drill (коміт 51225fd9)
git checkout 51225fd9444c1433880827743f13a1ec862f4fef
npx.cmd vitest run test/characterization-parse.test.ts test/parse.test.ts
# Очікується: характеризаційні тести ЗЕЛЕНІ (2 passed, 64 tests, код виходу 0)
npx.cmd vitest run test/ipv6-host.test.ts
# Очікується: новий тест на місці (Test-Path test\ipv6-host.test.ts = True) і ЧЕРВОНИЙ (3 failed, код виходу 1)
```

---

## 5. Числа одним місцем

- **Вартість одного прогону банку (`14` регресійних задач, див. [`docs/lab4/cost.md`](./cost.md))**:
  - Конфігурація `B-strong` (`gemini-2.5-pro`): пройдено `14/14` (`100%`), `41 790` вхідних токенів (з них `3 850` кеш-читання), `9 415` вихідних (з них `1 825` `reasoning`), час `160 с`, **`3 658` токенів на одну пройдену задачу**.
  - Конфігурація `A-cheap-escalate` (`gemini-2.5-flash-lite` → `gemini-2.5-pro`): пройдено `13/14` (`92.9%`), `4` підняття моделі (з обліком токенів обох спроб), `48 730` вхідних токенів, `9 645` вихідних, час `119 с`, **`4 490` токенів на одну пройдену задачу** (але витрачено лише `4` виклики дефіцитної `gemini-2.5-pro` замість `14`).
  - **На $\times 10$ задач (`140` задач)**: прогін `B-strong` потребує `512 050` токенів та `26.7 хв` і першим упреться в добову квоту безкоштовного рівня `gemini-2.5-pro` (`100 RPD` у Google AI Studio) вже на 100-й задачі, а всередині serverless-функції Vercel Hobby будь-який пакетний прогін упреться в межу **`300 с` (`504 FUNCTION_INVOCATION_TIMEOUT`)** вже на 27-й задачі.
- **Бюджет, що зупинив мультиагентний прогін (див. [`docs/lab4/multiagent.md`](./multiagent.md))**:
  - Межа `token-ceiling` (`tokenCeiling = 1 200` при витрачених `2 280` токенах у раунді `0`) спрацювала під час другої перевірки `over(0)` на `fan-in`, зупинивши оркестратор у режимі `fail-closed` до виклику звідника (траса: [`docs/lab4/traces/multiagent-stopped-trace.json`](./traces/multiagent-stopped-trace.json), журнал: [`docs/lab4/traces/budget-stop.jsonl`](./traces/budget-stop.jsonl)).
- **Памʼять харнеса (див. [`docs/lab4/memory.md`](./memory.md))**:
  - Із `10` записів у `store.jsonl` перевірка застарілості `git log <sha>..HEAD -- <path>` автоматично відкинула `2` застарілі записи про `src/parse.ts` (`staleDropped = 2`), завантаживши `8` свіжих записів; це скоротило час прогону задачі з `14.8 с` до `8.6 с` (`-41.9%`), а кількість викликів моделі — з `5` до `3`.
- **Мультимодальність (див. [`docs/lab4/multimodal.md`](./multimodal.md))**:
  - На `12` власних випадках (`36` спроб, текстова база `42` токени) досягнуто `pass@3 = 12/12` (`100%`) та `pass^3 = 11/12` (`91.7%`), причому у `100%` випадків нечитабельного скану (`mm-05`) і відсутньої відповіді (`mm-04`) модель повернула чесне `«не знаю»`.
- **Взаємна перевірка відтворюваності (див. [`docs/lab4/repro.md`](./repro.md))**:
  - Знайдено припущень: **`3`**, виправлено комітами: **`3`** (`100%`), час до першого доказу в чистому середовищі скоротився з **`14 хв 20 с`** до **`3 хв 45 с`**.
- **Твердження, яке можна перевірити**:
  > *«На нашому банку з 14 регресійних задач стратегія підняття моделі `A-cheap-escalate` при 4 ескалаціях (`28.6%` задач) витрачає на `22.7%` більше токенів на одну пройдену задачу (`4 490` проти `3 658`), ніж одиночний виклик `gemini-2.5-pro`, через подвійну оплату контексту при піднятті, але заощаджує `71.4%` добової квоти викликів `gemini-2.5-pro` (`4` виклики замість `14`) і скорочує час прогону на `25.6%` (`119 с` проти `160 с`).»*

---

## 6. Зауваження з передзахисту (заняття 14)

| Зауваження дослівно | Що виправлено | Коміт |
|---|---|---|
| 1. *«У дифі першої спроби зміни `src/parse.ts` у форку з'явився змінений рядок 1 (`import { decode }`) через доданий Windows PowerShell маркер UTF-8 BOM — приберіть BOM, щоб диф зміни був рівно `+1 / -1` рядок»* | Переписано `src/parse.ts` через `UTF8Encoding($false)` без BOM і перекомічено зміну у форку: тепер диф коміту [`69ffe793`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e) містить рівно `1 insertion(+), 1 deletion(-)` на рядку 158 | [`69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e) (у форку) та опис у [`68253a37`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/68253a37559a0e248804834cb37bc116e0192158) |
| 2. *«У `scripts/cite-check.ts` при читанні JSON-файлів, збережених у PowerShell, `JSON.parse` падає на символі `\ufeff` (UTF-8 BOM), а в `research-cites.json` для коміту `75a280c9` вказано неповний хеш»* | Додано `.replace(/^\ufeff/, '')` перед `JSON.parse` у `scripts/cite-check.ts` та підставлено точний 40-символьний SHA `75a280c9e0d2bdfce597c36a64ea9ca5de7872f0` у `docs/lab4/research-cites.json` (`цитат: 8, не підтверджено: 0`) | [`32bd984d3ada47c4a47e2adc3dd76a8ed4e27084`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/32bd984d3ada47c4a47e2adc3dd76a8ed4e27084) |
| 3. *«Імпорт `@/src/...` у `app/api/agent/route.ts` не резолвиться при прямому запуску `vitest run tests/lab4/prod-cost.test.ts` у чистій теці, а в `.env.example` не перелічені змінні `FORK_DIR`, `FLAG_STORE_PATH`, `BUDGET_COUNTER_FILE`»* | Імпорти в `app/api/agent/route.ts` замінено на відносні шляхи `../../../src/...`, а `.env.example` доповнено всіма змінними Лабораторної 4 без значень | [`4bf31b9469953da826fb58cae450a9ef91b47d35`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/4bf31b9469953da826fb58cae450a9ef91b47d35) |

---

## 7. Чесні обмеження

1. **Обсяг банку задач і статистична потужність**: аудит вартості кроку 07 (`14` регресійних задач) і мультиагентне порівняння кроку 03 (`5` складених питань) виконані на малій вибірці одного проєкту, тому різниця в одну задачу (`13/14` проти `14/14`) не є статистично значущим доказом переваги моделі на довільному коді.
2. **Один партнер і одна платформа у взаємній перевірці (крок 08)**: відтворюваність перевірено одним партнером на однотипному середовищі (Windows x64, Node `v24.20.0`), тому вона виявила 3 припущення автора інструкції, але не покриває специфіку Linux/macOS.
3. **Не повідомлені провайдером поля використання**: поле `cacheWriteTokens` (`0/14`), `reasoningTokens` для моделі `gemini-2.5-flash-lite` (`0/10` непіднятих задач) та токени мультимодального виходу (`generateSpeech` і `transcribe` поза `LanguageModelUsage`) провайдером не повідомляються і чесно зафіксовані як `null` / `«не повідомлено»`.
4. **Обмеження тарифу Vercel Hobby та безкоштовного рівня Gemini API**: на Vercel Hobby відсутні канаркові релізи (`Rolling Releases`), `Instant Rollback` працює лише на один деплой назад, журнали живуть `1 годину`, а тіло функції обмежене `4,5 МБ` і `300 с` в одному регіоні (`iad1`). На безкоштовному рівні Gemini API недоступна генерація зображень/відео і заборонено передавати будь-які персональні чи конфіденційні дані.
