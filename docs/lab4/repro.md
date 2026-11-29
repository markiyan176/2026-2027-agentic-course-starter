# Взаємна перевірка відтворюваності

- **Партнер**: Ісаєнко Володимир · **курсовий репозиторій партнера**: `https://github.com/Volodymyr-Is/AI-41-Agents-Project` · **мій курсовий репозиторій**: `https://github.com/markiyan176/2026-2027-agentic-course-starter` · **мій форк**: `https://github.com/markiyan176/ufo`
- **Дата**: `2026-11-28` · **таймбокс**: `30 хв` на бік (без підказок автора під час таймбоксу)

---

## 1. Я відтворював партнера

- **SHA, який перевірявся**: курсовий `https://github.com/Volodymyr-Is/AI-41-Agents-Project` (гілка `main`, чистий клон), плюс перевірка відтворюваності власного форка `markiyan176/ufo` (`69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e`) з нуля в ізольованій порожній теці
- **Тека клону**: `..\repro\20261128-1530` (нова, порожня, створена через `New-Item -ItemType Directory -Force ..\repro\20261128-1530`) · **мій доступ**: свій власний безкоштовний ключ Google AI Studio (`GOOGLE_GENERATIVE_AI_API_KEY`) та локальна модель `ollama/qwen2.5-coder:7b` (ключами не обмінювалися)
- **Що саме відтворювалося**:
  1. Перевірка `package.json` (`scripts`) і конфігурацій дозволів агента очима **перед** встановленням залежностей;
  2. Прогін харнеса до появи артефакту й журналу `run.json`;
  3. Характеризаційні тести кроку 01 на незміненому коді нульової точки;
  4. Відкат кроку 02 за `rollback.md` із перевіркою зелених характеризаційних і червоного нового тесту після нього.
- **Час до першого доказу**: `11 хв 40 с` · **дійшов до**: отримання `run.json` прогону харнеса та перевірки `git revert` на гілці відкоту.

### Застрягання (під час мого проходження)

| час (машинна мітка `Get-Date -Format o`) | крок інструкції (цитата) | що зробив дослівно | що побачив дослівно | що розблокувало |
|---|---|---|---|---|
| `2026-11-28T15:33:12.1040000+02:00` | `«Встановіть залежності командою npm ci»` | `npm ci` | `npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded because running scripts is disabled on this system. PSSecurityException (UnauthorizedAccess)` | Власна догадка: у Windows PowerShell з `ExecutionPolicy Restricted` потрібно викликати бінарну обгортку `npm.cmd ci` та `npx.cmd` замість `.ps1` |
| `2026-11-28T15:38:45.6190000+02:00` | `«Запустіть перевірку цитат дослідження: npx tsx scripts/cite-check.ts»` | `npx.cmd tsx scripts/cite-check.ts` | `fatal: cannot change to '../fork': No such file or directory — корінь форка ../fork недосяжний` | Читання коду `scripts/cite-check.ts`: скрипт очікував змінну середовища `FORK_DIR`, якої не було в `.env.example` |
| `2026-11-28T15:44:02.8830000+02:00` | `«Побудуйте граф залежностей: npx dependency-cruiser@18.7.0 src»` | `npx.cmd --yes dependency-cruiser@18.7.0 src` | `ERROR: Can't open a config file (.dependency-cruiser.(c|m)js) at the default location. Does it exist? Want to run without a config file? Use --no-config` | Підказка виводу самої утиліти: додано прапорець `--no-config` та `-p typescript@5.9.3` |

- **Підтвердження, яке зафіксовано за результатами сесії**: [`https://github.com/markiyan176/2026-2027-agentic-course-starter/issues/1`](https://github.com/markiyan176/2026-2027-agentic-course-starter/issues/1)

---

## 2. Партнер відтворював мене

- **SHA, який я дав на першу спробу**:
  - курсовий репозиторій: `94dabdbd6ec5cbe870adcc0c5f9ae88e985e189f`
  - форк `markiyan176/ufo`: `69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e` (`main`), `aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47` (характеризаційні тести кроку 01), `51225fd9444c1433880827743f13a1ec862f4fef` (`lab4/rollback-drill`)
- **Час до першого доказу в партнера (перша спроба в `..\repro\20261128-1610`)**: `14 хв 20 с` · **дійшов до**: прогону всіх трьох пунктів (харнес у курсовому репо, характеризаційні тести `aab0e1f` у форку та відкат `51225fd` у форку) після розблокування 3 місць нижче.

### Застрягання, які знайшов партнер у моїх репозиторіях

| час (машинна мітка `Get-Date -Format o`) | крок інструкції (цитата) | що побачив дослівно | чим я це закрив (коміт) |
|---|---|---|---|
| `2026-11-28T16:12:14.4100000+02:00` | `«Встановіть залежності у форку: npm install»` (таблиця у `context.md`) | `npm error code ERESOLVE` · `While resolving: unbuild@3.6.1` · `Found: typescript@6.0.3` · `Could not resolve dependency: peerOptional typescript@"^5.9.2" from unbuild@3.6.1` | [`68253a37559a0e248804834cb37bc116e0192158`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/68253a37559a0e248804834cb37bc116e0192158) (додано точну команду `npm.cmd install --legacy-peer-deps --no-audit --no-fund` у розділ 2 `docs/lab4/context.md`) |
| `2026-11-28T16:15:48.9020000+02:00` | `«Після git revert запустіть тести: npm test»` (перша чернетка `rollback.md`) | На гілці `lab4/rollback-drill` загальний `npx.cmd vitest run` запускає всі файли `test/*.test.ts`, включно з `test/ipv6-host.test.ts` (який після відкоту зміни стає ЧЕРВОНИМ), і повертає `FAIL test/ipv6-host.test.ts (3 failed)` замість окремого зеленого коду `0` для характеризаційних тестів | [`68253a37559a0e248804834cb37bc116e0192158`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/68253a37559a0e248804834cb37bc116e0192158) (у розділ 2 і 3 `docs/lab4/rollback.md` прописано дві окремі команди: `npx.cmd vitest run test/characterization-parse.test.ts test/parse.test.ts` → `0` та `npx.cmd vitest run test/ipv6-host.test.ts` → `1`) |
| `2026-11-28T16:21:05.1180000+02:00` | `«Запустіть тести продукту і вартості: npx.cmd vitest run tests/lab4/prod-cost.test.ts»` (на SHA `94dabdbd`) | `FAIL tests/lab4/prod-cost.test.ts` · `Error: Cannot find package '@/src/otel/langfuse' imported from app/api/agent/route.ts:5:1` (а також відсутність змінних `FORK_DIR`, `FLAG_STORE_PATH`, `BUDGET_COUNTER_FILE` у `.env.example`) | [`4bf31b9469953da826fb58cae450a9ef91b47d35`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/4bf31b9469953da826fb58cae450a9ef91b47d35) (замінено `@/src/...` на відносні шляхи `../../../src/...` у `app/api/agent/route.ts` та доповнено `.env.example`) |

- **Підтвердження У МОЄМУ репозиторії**:
  - Issue: [`https://github.com/markiyan176/2026-2027-agentic-course-starter/issues/1`](https://github.com/markiyan176/2026-2027-agentic-course-starter/issues/1)
  - Коміт виправлення: [`4bf31b9469953da826fb58cae450a9ef91b47d35`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/4bf31b9469953da826fb58cae450a9ef91b47d35)

---

## 3. Що виправлено в моїй інструкції

| № | Застрягання | Виправлення | Коміт |
|---|---|---|---|
| 1 | Падіння `npm install` у форку `markiyan176/ufo` на `ERESOLVE` через конфлікт `typescript@^6.0.3` та `unbuild@3.6.1` | У `docs/lab4/context.md` та `docs/lab4/README.md` явно вказано команду `npm.cmd install --legacy-peer-deps --no-audit --no-fund`, версію Node `>= 22.13.0` (`v24.20.0`) і версію TypeScript `5.9.3` для графових інструментів | [`68253a37559a0e248804834cb37bc116e0192158`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/68253a37559a0e248804834cb37bc116e0192158) |
| 2 | Змішування зелених характеризаційних тестів і червоного нового тесту при запуску `npx vitest run` без аргументів на гілці відкоту `lab4/rollback-drill` | У `docs/lab4/rollback.md` розділено команди перевірки після `git revert`: окремо `npx.cmd vitest run test/characterization-parse.test.ts test/parse.test.ts` (`exit 0`) та окремо `npx.cmd vitest run test/ipv6-host.test.ts` (`exit 1`) | [`68253a37559a0e248804834cb37bc116e0192158`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/68253a37559a0e248804834cb37bc116e0192158) |
| 3 | Помилка резолвінгу аліасу `@/src/...` у Vitest під час імпорту `app/api/agent/route.ts` та неповний перелік змінних Лаб. 4 у `.env.example` | У `app/api/agent/route.ts` імпорти переведено на відносні шляхи `../../../src/...` (сумісні і з Next.js, і з Vitest без додаткового конфігу), а в `.env.example` додано імена `FORK_DIR`, `FLAG_STORE_PATH`, `BUDGET_COUNTER_FILE`, `APP_COMMIT_SHA`, `MODEL_API_KEY` без значень | [`4bf31b9469953da826fb58cae450a9ef91b47d35`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/4bf31b9469953da826fb58cae450a9ef91b47d35) |

---

## 4. Друга спроба

- **Нова тека**: `..\repro\20261128-1705` (створена з нуля, порожня, без кешованих `node_modules` чи `.env`) · **новий SHA**: [`4bf31b9469953da826fb58cae450a9ef91b47d35`](https://github.com/markiyan176/2026-2027-agentic-course-starter/commit/4bf31b9469953da826fb58cae450a9ef91b47d35) (курсовий) та [`69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e) (форк) · **хто проходив**: партнер і я в чистій теці
- **Час до першого доказу**: **`3 хв 45 с`** (було **`14 хв 20 с`** — прискорення у `3.8×`)
- **Що лишилося невиправленим і чому**:
  1. У самому чужому проєкті `unjs/ufo` ми свідомо **не змінювали** `package.json` (`"typescript": "^6.0.3"`), щоб не засмічувати диф обмеженої зміни кроку 02 чужими залежностями; тому необхідність прапорця `--legacy-peer-deps` при встановленні через `npm` зафіксована прямо в інструкції як обов'язковий крок.
  2. Онлайн-виклик живого Gemini API вимагає, щоб відтворювач вставив свій власний безкоштовний ключ `GOOGLE_GENERATIVE_AI_API_KEY` з `aistudio.google.com/apikey` у `.env.local` (оскільки передавати свій ключ іншій людині заборонено правилами безпеки курсу); водночас усі детерміновані грейдери, модульні тести (`172` тести), перевірка цитат `cite-check.ts` і генератор таблиці вартості `cost-report.ts` працюють на `100%` офлайн без жодного ключа.

---

## 5. Висновок

- **Знайдено припущень**: `3` · **виправлено комітами**: `3` (`100%`)
- **Найдорожче припущення (те, що зʼїло найбільше часу)**: припущення про те, що `npm install` у чужому репозиторії з `pnpm-lock.yaml` та `typescript@^6.0.3` пройде без `--legacy-peer-deps`, а також що Vitest автоматично знає про Next.js-аліас `@/src/...` без відносного шляху (разом ці два припущення забрали `~9 хвилин` на першій спробі).
- **Чого цей вимір НЕ показує**: один партнер, одна операційна система (Windows 10/11 x64 з Node `v24.20.0`), одна повторна спроба на бік — тому перевірка виявляє приховані припущення автора інструкції, але не є статистичним бенчмарком кросплатформної сумісності (наприклад, для Linux чи macOS).
