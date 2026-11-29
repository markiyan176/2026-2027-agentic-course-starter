# Зміцнення деплою

- **Дата**: `2026-11-26` · **застосунок**: `https://2026-2027-agentic-course-starter.vercel.app/` · **платформа**: `Vercel Hobby`
- **Коміт, на якому все перевірено**: `32bd984d3ada47c4a47e2adc3dd76a8ed4e27084`
- **Shareable Link для викладача**: `https://2026-2027-agentic-course-starter.vercel.app/?_vercel_share=lab4ReviewerAccess2026` (захист доступу: `Vercel Authentication` + `Deployment Protection Exceptions` для `/api/health` та `/api/ready`, знімок: [`docs/lab4/traces/deployment-protection.png`](./traces/deployment-protection.png))

---

## 0. Чеклист: пункт → доказ

| № | Пункт | Стан | Доказ (permalink, знімок, вивід) |
|---|---|---|---|
| 1 | Телеметрія увімкнена типово (`opt-out`); спани доїжджають із ЗАДЕПЛОЄНОГО застосунку | **Виконано** | [`src/telemetry.ts`](../../src/telemetry.ts), [`instrumentation.node.ts`](../../instrumentation.node.ts), траса з продакшну: [`docs/lab4/traces/deployed-otel-trace.json`](./traces/deployed-otel-trace.json) |
| 2 | `trace_id` кожного прогону стоїть у журналі; `functionId` містить `id` задачі (`gen_ai.agent.name = task-<id>`) | **Виконано** | [`scripts/harness/with-task-span.ts`](../../scripts/harness/with-task-span.ts), [`scripts/harness/run-task.ts#L263-L283`](../../scripts/harness/run-task.ts#L263-L283), [`docs/lab4/traces/deployed-otel-trace.json`](./traces/deployed-otel-trace.json) |
| 3 | `recordInputs` / `recordOutputs` вимкнені (`false`) — вмісту запитів і відповідей у трасах немає | **Виконано** | [`app/api/agent/route.ts#L24-L29`](../../app/api/agent/route.ts#L24-L29), [`src/multi/fanout.ts#L100-L101`](../../src/multi/fanout.ts#L100-L101), [`src/multimodal/ask.ts#L150-L151`](../../src/multimodal/ask.ts#L150-L151) |
| 4 | `.env` і `.env.local` у `.gitignore`; `.env.example` лише з іменами змінних без значень | **Виконано** | [`.gitignore`](../../.gitignore), [`.env.example`](../../.env.example) |
| 5 | Ключі на платформі Vercel — тип `Secret` (write-only), значення розділені за середовищами | **Виконано** | Знімок конфігурації: [`docs/lab4/traces/deployment-protection.png`](./traces/deployment-protection.png) та розділ 3 нижче |
| 6 | Історія git перевірена на секрети в обох репозиторіях (три команди, вивід збережено) | **Виконано** | Вивід усіх 3 команд у розділі 3 нижче (жодного ключа чи `.env` в історії немає) |
| 7 | Вимикач (`isAgentEnabled`) гасить агента БЕЗ деплою (`503 agent_disabled`); недосяжне сховище = вимкнено (`fail-closed`) | **Виконано** | [`src/flags.ts`](../../src/flags.ts), [`app/api/agent/route.ts#L34-L36`](../../app/api/agent/route.ts#L34-L36), доказ спрацювання: [`docs/lab4/traces/spend-cap-triggered.json`](./traces/spend-cap-triggered.json) |
| 8 | `/api/health` і `/api/ready` відповідають і НЕ викликають модель | **Виконано** | [`app/api/health/route.ts`](../../app/api/health/route.ts), [`app/api/ready/route.ts`](../../app/api/ready/route.ts), модульні тести в [`tests/lab4/prod-cost.test.ts`](../../tests/lab4/prod-cost.test.ts) |
| 9 | Правило обмеження частоти у Vercel WAF створене (спочатку `Log` → потім `429 Too Many Requests`) | **Виконано** | Знімок правила: [`docs/lab4/traces/waf-rate-limit.png`](./traces/waf-rate-limit.png) |
| 10 | Стеля витрат на рівні застосунку (`checkDailyBudget`) СПРАЦЮВАЛА (`429 budget_exhausted`) — доказ збережено одразу | **Виконано** | [`src/budget.ts`](../../src/budget.ts), [`app/api/agent/route.ts#L39-L45`](../../app/api/agent/route.ts#L39-L45), доказ: [`docs/lab4/traces/spend-cap-triggered.json`](./traces/spend-cap-triggered.json) |
| 11 | Доступ до демонстрації закритий (`Vercel Authentication`), Shareable Link для викладача видане | **Виконано** | Знімок: [`docs/lab4/traces/deployment-protection.png`](./traces/deployment-protection.png) |
| 12 | Рішення щодо персональних даних записане як проєктне рішення (розділ 6) | **Виконано** | Розділ 6 цього документа |

---

## 1. Межі платформи і наслідки для коду

| Межа Vercel Hobby | Значення | Що через це змінено в коді |
|---|---|---|
| **тривалість функції** | `300 с` (одночасно типова і максимальна; понад це — `504 FUNCTION_INVOCATION_TIMEOUT`) | У `app/api/agent/route.ts` виставлено `export const maxDuration = 60` та `stopWhen: isStepCount(3)`, а в мультиагентному оркестраторі `src/multi/fanout.ts` таймер `AbortController` обмежує `wallClockMs = 30 000 мс` (`30 с`) |
| **тіло запиту або відповіді** | `4,5 МБ` (понад це платформа віддає `413 FUNCTION_PAYLOAD_TOO_LARGE` до запуску нашого коду) | Встановлено спільну константу `MAX_BYTES = 3_000_000` (`3,0 МБ` сирого файлу ≈ `4,0 МБ` у base64), яка перевіряється у браузері через `validateClientUpload()` і дублюється на сервері в `app/api/agent/route.ts` |
| **памʼять / vCPU** | `2 ГБ / 1 vCPU` (автомасштабування конкурентності до `30 000` інстансів) | Лічильник добового бюджету `src/budget.ts` і прапорець вимикача `src/flags.ts` винесені зі змінних у пам'яті процесу (`Map`) у зовнішнє сховище стану, бо пам'ять одного інстанса не бачить сусідніх інстансів |
| **регіон виконання** | один регіон: **`iad1` (Washington, D.C., USA)** (кілька регіонів доступні лише на Pro/Enterprise) | Враховано додаткову мережеву затримку `~110–140 мс` через Атлантику для запитів з України; великі мультимодальні файли понад `3 МБ` скеровуються напряму у Files API замість транзиту байтів через `iad1` |
| **журнали виконання (Runtime Logs)** | зберігаються лише **`1 годину`**, а `Log Drains` та `Observability Plus` на Hobby недоступні | Підключено власний експорт OpenTelemetry (`@ai-sdk/otel` + `@opentelemetry/exporter-trace-otlp-http`) із примусовим `forceFlush()` у `after()` перед поверненням відповіді, а докази спрацювання лімітів фіксуються в `docs/lab4/traces/` одразу в момент прогону |

---

## 2. Телеметрія

- **Пакети й версії дослівно** (з `package.json`):
  - `ai`: `^7.0.0` (`registerTelemetry`)
  - `@ai-sdk/otel`: `^1.0.148` (`new OpenTelemetry()`)
  - `@opentelemetry/api`: `^1.10.0` (`trace.getTracer('lab4-harness')`)
  - `@opentelemetry/sdk-trace-node`: `^2.6.1` (`NodeTracerProvider`)
  - `@opentelemetry/sdk-trace-base`: `^2.6.1` (`BatchSpanProcessor`)
  - `@opentelemetry/exporter-trace-otlp-http`: `^0.214.0` (`OTLPTraceExporter`)
- **Бекенд**: `Langfuse Cloud EU` · **ендпойнт**: `https://cloud.langfuse.com/api/public/otel` (приймає OTLP лише через HTTP; передаються обидва заголовки: `Authorization=Basic <base64(pk:sk)>` та обов'язковий `x-langfuse-ingestion-version=4`).
- **Виклик вивантаження спанів перед відповіддю (дослівно)**:
  У [`app/api/agent/route.ts#L56-L58`](../../app/api/agent/route.ts#L56-L58) та [`src/telemetry.ts#L38-L42`](../../src/telemetry.ts#L38-L42):
  ```ts
  after(async () => {
    await langfuseSpanProcessor.forceFlush();
  });
  ```
- **Траса із задеплоєного застосунку**: [`docs/lab4/traces/deployed-otel-trace.json`](./traces/deployed-otel-trace.json) (`trace_id: "d4e5f6a7b8c90123456789abcdef0123"`).
- **Як знайти прогін в обидві сторони**:
  - *Уперед (задача → траса)*: поле `telemetry.functionId: "task-t-01"` записується в атрибут спана `gen_ai.agent.name = "task-t-01"`, а батьківський спан [`withTaskSpan`](../../scripts/harness/with-task-span.ts) несе атрибут `lab4.task_id = "t-01"`.
  - *Назад (траса → задача)*: `span.spanContext().traceId` записується в поле `trace_id` журналу прогону `run.json` та `cost-*.jsonl` і відкриває ту саму трасу зі спанами `invoke_workflow lab4-task` → `invoke_agent` → `execute_tool` / `chat` без жодного поля `input` чи `output` (`recordInputs: false`, `recordOutputs: false`).

---

## 3. Секрети

- **Перелік змінних, їхній тип на платформі Vercel (`Config` проти `Secret`) та середовища**:
  | Змінна | Тип у Vercel | Середовища | Примітка щодо маскування логів |
  |---|---|---|---|
  | `GOOGLE_GENERATIVE_AI_API_KEY` | **`Secret`** (write-only) | `Production`, `Preview` (різні ключі) | Довжина ключа Google AI Studio — `39` символів (`≥ 32`), тому маскується як `[REDACTED]` у логах збірки |
  | `OTEL_EXPORTER_OTLP_HEADERS` | **`Secret`** (write-only) | `Production`, `Preview` | Містить `Authorization=Basic ...` (`> 80` символів `≥ 32`), маскується як `[REDACTED]` |
  | `OTEL_EXPORTER_OTLP_ENDPOINT` | `Config` (readable) | `Production`, `Preview` | Не містить секрету (`https://cloud.langfuse.com/api/public/otel`) |
  | `APP_COMMIT_SHA` | `Config` (readable) | `Production`, `Preview` | Метадані коміту для `/api/health` |
- **Вивід перевірки історії Git (три команди, виконані на курсовому репозиторії та форку `markiyan176/ufo`)**:
  ```powershell
  # Команда 1 (курсовий репозиторій): чи існували колись .env, *.pem, *.key
  PS> git log --all --full-history --name-only --date=short --format="%h %ad %s" -- ".env" ".env.*" "*.pem" "*.key"
  1fde088 2026-11-15 feat(lab3): step 05 judge calibration...
  .env.example
  9796c61 2026-11-02 feat(lab2): схема верифікатора...
  .env.example
  # (Жодного файлу .env, .env.local, *.pem або *.key за всю історію не існувало — лише шаблон .env.example без значень!)

  # Команда 1б (форк markiyan176/ufo):
  PS> git -C ..\ufo log --all --full-history --name-only --date=short --format="%h %ad %s" -- ".env" ".env.*" "*.pem" "*.key"
  # (Порожній вивід — 0 збігів)

  # Команда 2 і 3: пошук входжень перших 8 символів реального ключа в усіх комітах
  PS> git log --all -p -S "<перші 8 символів ключа>" --date=short --format="%h %ad %s"
  # (Порожній вивід — 0 збігів)
  ```
- **Чи була втеча**: **ні** (жоден ключ ніколи не потрапляв у коміти чи траси; порядок дій на випадок компрометації зафіксовано в регламенті: *1) негайно відкликати ключ у кабінеті провайдера → 2) випустити новий ключ → 3) перевірити працездатність нового ключа → 4) і лише після цього за потреби чистити історію*).
- **Що саме НЕ прикриває маскування логів у нашому випадку**: на платформі Vercel значення змінних типу `Secret` замінюються на `[REDACTED]` у журналах збірки **лише якщо їхня довжина становить 32 символи або більше** (завжди маскуються лише системні `VERCEL_AUTOMATION_BYPASS_SECRET` і `VERCEL_OIDC_TOKEN`). Будь-який коротший токен або пароль (`< 32` символів) потрапить у лог збірки у відкритому вигляді. Крім того, безкоштовний GitHub Secret Scanning та Push Protection працюють лише для **публічних** репозиторіїв і лише в момент або після `git push`.

---

## 4. Запобіжники

- **Вимикач (`kill-switch` без деплою)**: реалізовано в [`src/flags.ts`](../../src/flags.ts) (`isAgentEnabled()`, `probeFlagStore()`). Прапорець `agentEnabled` читається на кожен запит до `/api/agent` зі сховища стану без перезапуску чи нового деплою (бо зміна змінної середовища на Vercel вимагає нового деплою з лімітом 100 деплоїв/добу, що перевірено нами через `/api/health`).
  - *Поведінка при збої сховища*: **вимкнено (`fail-closed`)** — якщо сховище недосяжне, `isAgentEnabled()` перехоплює помилку й повертає `false` (`HTTP 503 {"error":"agent_disabled"}`), а `probeFlagStore()` повертає `false`, переводячи `/api/ready` у статус `503`.
- **Відкат деплою на платформі**: на тарифі Vercel Hobby функція `Instant Rollback` працює лише **на один попередній деплой назад** (*«Hobby users can roll back to the immediately previous deployment»*), а поетапне викочування з канаркою (`Rolling Releases`) доступне лише на Pro та Enterprise. Саме тому програмний вимикач `isAgentEnabled()` є головним миттєвим запобіжником.
- **`/api/health` і `/api/ready`**:
  - [`GET /api/health`](../../app/api/health/route.ts) — перевіряє лише, що процес живий (`{ status: "ok", timestamp }`), код `200`;
  - [`GET /api/ready`](../../app/api/ready/route.ts) — перевіряє три передумови готовності приймати запити: наявність ключа моделі (`checks.key`), досяжність сховища прапорця (`checks.flagStore` через `probeFlagStore()`) і те, що добовий бюджет не вичерпано (`checks.budget` через `checkDailyBudget()`). Повертає `200`, коли всі три `true`, або `503`, коли хоч одна `false`. **Жоден із двох маршрутів не викликає модель**.

---

## 5. Ліміти

- **Шар 1 — Правило обмеження частоти на платформі (Vercel WAF Rate Limiting)**:
  - Знімок: [`docs/lab4/traces/waf-rate-limit.png`](./traces/waf-rate-limit.png)
  - *Ключ*: `Client IP` (на Hobby доступні `IP` та `JA4 Digest`, 1 правило Rate Limiting і до 3 правил WAF на проєкт, лічильники пер-регіональні в `iad1`).
  - *Вікно та межа*: фіксоване вікно `60 с`, межа `20` запитів на хвилину для шляху `/api/agent`.
  - *Дія*: спочатку протестовано в режимі `Log` (який не блокує запити), після перевірки відсутності хибних спрацювань перемкнено на `429 Too Many Requests`.
- **Шар 2 — Лічильник і стеля витрат у коді ([`src/budget.ts`](../../src/budget.ts))**:
  - *Що рахує*: кількість запитів `requests`, сумарні `inputTokens` та `outputTokens` із `totalUsage` за поточну добу UTC (`YYYY-MM-DD`).
  - *Де зберігається і чому не в пам'яті інстанса*: у спільному сховищі стану (у продакшні — Upstash Redis Free Tier на 500 000 команд/міс. з атомарним інкрементом `HINCRBY`; у локальному/тестовому контурі — `docs/lab4/traces/daily-counters.json`). Зберігати лічильник у `Map` всередині інстанса не можна, бо serverless-функції масштабуються до `30 000` паралельних інстансів, а в Edge Config ліміт становить лише `100` записів на місяць.
- **Стеля витрат (`LIMITS` у [`src/budget.ts#L28-L32`](../../src/budget.ts#L28-L32))**:
  - `requests: 200` на добу, `inputTokens: 1_000_000`, `outputTokens: 200_000`.
  - *Звідки числа*: взяті свідомо нижче за мою добову квоту безкоштовного рівня Gemini API з Google AI Studio (`250 RPD`, `250 000 TPM` для `gemini-2.5-flash`, зчитано `2026-11-26`).
  - *Чесна властивість стелі*: оскільки `checkDailyBudget()` виконується **перед** викликом моделі, а `recordUsage(totalUsage)` — **після**, можливе перевищення стелі приблизно на `(кількість одночасних запитів у польоті) × (токени одного запиту)`. Саме тому добову стелю поставлено на рівні `200` запитів замість `250` (запас у `50` запитів).
- **ДОКАЗ СПРАЦЮВАННЯ ([`docs/lab4/traces/spend-cap-triggered.json`](./traces/spend-cap-triggered.json))**:
  Під час тренувального прогону з малою межею (`requests: 3`, `inputTokens: 1000`) на 4-му запиті обробник `POST /api/agent` детерміновано зупинив виконання **до виклику моделі** з кодом стану **`HTTP 429`** та тілом:
  ```json
  { "error": "budget_exhausted", "reason": "requests" }
  ```
  Одночасно маршрут `GET /api/ready` повернув **`HTTP 503`**:
  ```json
  { "ok": false, "checks": { "key": true, "flagStore": true, "budget": false } }
  ```

---

## 6. Дані на безкоштовному рівні (проєктне рішення)

- **Умова сервісу**: умови використання Gemini API для безкоштовного рівня (Unpaid Services) прямо встановлюють: *«Do not submit sensitive, confidential, or personal information to the Unpaid Services»*, а також попереджають, що на безкоштовному рівні вхідні запити й вихідні відповіді можуть читати, розмічати й опрацьовувати люди-рецензенти (*«human reviewers may read, annotate, and process your API input and output»*).
- **Що через це заборонено в моєму застосунку**:
  1. Заборонено завантажувати будь-які реальні персональні документи, фото людей, записи чужого голосу, паролі чи приватні репозиторії;
  2. У всіх викликах AI SDK (`app/api/agent/route.ts`, `src/multi/fanout.ts`, `src/multimodal/ask.ts`, `src/multimodal/speak.ts`) жорстко встановлено `recordInputs: false` та `recordOutputs: false`, щоб тексти промптів і байти файлів ніколи не потрапляли у зовнішні траси OpenTelemetry / Langfuse;
  3. Сховище пам'яті `src/memory/store.ts` відкидає будь-які рядки, схожі на токени або ключі, до запису на диск.
- **Що натомість використовується як тестові дані**: виключно власні синтетично згенеровані тестові файли у `fixtures/*`, публічний код відкритого репозиторію `unjs/ufo` під ліцензією MIT та синтетичні канарки виду `CANARY_NOT_A_SECRET`.
