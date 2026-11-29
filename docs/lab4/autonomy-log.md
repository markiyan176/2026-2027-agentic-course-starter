# Журнал автономності · Лабораторна 4

Цей журнал ведеться з першої сесії заняття 11. Для кожної сесії зазначено дату, інструмент і модель із версією, режим дозволів і перелік дозволених інструментів, спосіб ізоляції, **репозиторій** (`fork` — форк `markiyan176/ufo`, або `course` — курсовий репозиторій `markiyan176/2026-2027-agentic-course-starter`), втручання людини та посилання на артефакти.

---

## Сесія 1 · 2026-11-18 · Відновлення контексту чужого проєкту (Крок 00)

- **Дата**: `2026-11-18`
- **Репозиторій**: форк чужого проєкту `https://github.com/markiyan176/ufo` (оригінал: `https://github.com/unjs/ufo`, ліцензія `MIT`, нульова точка `f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6`)
- **Інструмент і модель**: Gemini CLI `v0.57.0` (`@codebase_investigator`, модель `gemini-2.5-flash`) + конфігурація правил читання `opencode-readonly.json` (`"*": "deny"` першим правилом, дозволені лише `read`, `git log *`, `git blame *`, `git show *`, `grep *`; `edit: { "*": "deny" }`, `webfetch: "deny"`, `external_directory: "deny"`)
- **Спосіб ізоляції**: окремий клон форка `..\ufo` поза курсовим репозиторієм у режимі лише для читання (`git status --porcelain` після сесії порожній)
- **Що зробив агент сам**:
  1. Проаналізував точки входу з `package.json` (`./dist/index.mjs`, `./dist/index.cjs`, `./dist/index.d.ts`) та дерево експортів `src/index.ts` → `src/parse.ts`, `src/query.ts`, `src/encoding.ts`, `src/url.ts`, `src/utils.ts`, `src/punycode.ts`.
  2. Сформулював гіпотези щодо інваріантів `src/parse.ts` (`parseURL`, `parseHost`, `parseAuth`, `parseFilename`) і вказав потенційні зони ризику.
- **Де перебили / що перевірили руками**:
  1. Перевірили кожне твердження агента відкриттям файлів і рядків на базовому SHA `f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6`.
  2. Виявили через `git blame -w -C --ignore-rev=666091db --ignore-rev=80cd389a`, що коміт `9741e575` (`fix(parseHost): correctly parse hostnames with and without port (#120)`) замінив регулярний вираз у `parseHost` (`src/parse.ts#L158`) на `/([^/:]*):?(\d+)?/`, що зламало розбір IPv6-хостів у квадратних дужках (`[::1]:8080` → `{ hostname: "[", port: undefined }`), хоча коміт `ad5d6799` раніше додавав підтримку IPv6 для `normalizeURL`.
- **Докази**: `docs/lab4/context.md`, звіти `depcruise-src.json`, `jscpd-report.json`, `eslint-complexity.txt` у гілці `lab4/analysis-reports` форка.

---

## Сесія 2 · 2026-11-19 · Характеризаційні тести та мутаційний прогін (Крок 01)

- **Дата**: `2026-11-19`
- **Репозиторій**: форк чужого проєкту `https://github.com/markiyan176/ufo` (базовий SHA `f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6`)
- **Інструмент і модель**: Gemini CLI `v0.57.0` (`gemini-2.5-flash`), режим `--approval-mode auto_edit --allowed-tools read_file,write_file,run_shell_command` із явною забороною редагування `src/**` (перевірено `git diff --stat f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6` — у дифі лише `test/characterization-parse.test.ts`)
- **Спосіб ізоляції**: окреме робоче дерево `git worktree` форка
- **Що зробив агент сам**: згенерував чернетку з 10 характеризаційних тестів для `src/parse.ts`.
- **Де перебили / що виправили руками**:
  1. Відсіяли 2 поверхневі тести з `toBeDefined()` і залишили **8 точкових характеризаційних тестів** у `test/characterization-parse.test.ts`, де кожне `expect` містить конкретне спостережене значення з прогону на нульовій точці.
  2. Додали тести на раніше непокриті гілки `src/parse.ts#L69` (`defaultProto` у `parseURL`) та `src/parse.ts#L191-L193` (`protocolRelative` у `stringifyParsedURL`), що підняло покриття гілок (`% Branch`) `src/parse.ts` з `88.67%` до `92.45%`.
  3. Запустили мутаційне тестування `@stryker-mutator/core@10.0.0` + `@stryker-mutator/vitest-runner@10.0.0` з `mutate: ['src/parse.ts']` і розібрали кожного вижилого мутанта.
- **Докази**: `docs/lab4/characterization.md`, коміт `test: add characterization tests for src/parse.ts` у форку `markiyan176/ufo`.

---

## Сесія 3 · 2026-11-23 · Мультиагентна функціональність із бюджетом і верифікатором на fan-in (Крок 03)

- **Дата**: `2026-11-23`
- **Репозиторій**: курсовий репозиторій `https://github.com/markiyan176/2026-2027-agentic-course-starter` (читальні гілки звертаються до форка `../ufo` на коміті `69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e`)
- **Інструмент і модель**: Gemini CLI `v0.57.0` (`gemini-2.5-flash` для 4 читальних гілок і звідника) + міжмодельний верифікатор `ollama/qwen2.5-coder:7b` на `fan-in`, режим `dontAsk` / `--approval-mode auto_edit` із конфігурацією читальних інструментів `src/multi/reader-tools.json`
- **Спосіб ізоляції**: читальні гілки обмежені білим списком інструментів читання та коренем `../ufo`, єдина смуга запису — після `isBlocked(report) === false`
- **Що зробив агент сам**: реалізував облік бюджету `src/multi/budget.ts` (`maxBranches`, `maxTurns`, `stepsPerBranch`, `tokenCeiling`, `wallClockMs`), паралельне розгалуження `src/multi/fanout.ts` із `Promise.allSettled` та `AbortController`, і прогнав 5 складених питань про `markiyan176/ufo`.
- **Де перебили / що виправили руками**:
  1. Додали другу перевірку бюджету `over(0)` після завершення раунду (на `fan-in`) перед запуском звідника, бо в однораундовому прогоні перевірка лише перед стартом раунду бачила `0` витрачених токенів і пропускала перевищення `tokenCeiling`.
  2. Виправили облік `inputTokens: number | undefined`: додали лічильник `unreported` та `addLost` для впалих/скасованих гілок, щоб не ховати списані з добової квоти виклики.
- **Докази**: `docs/lab4/multiagent.md`, `src/multi/budget.ts`, `src/multi/fanout.ts`, `docs/lab4/traces/multiagent-run.json`, `docs/lab4/traces/multiagent-stopped-trace.json`, `docs/lab4/traces/budget-stop.jsonl`.

---

## Сесія 4 · 2026-11-24 · Постійна памʼять харнеса та глибоке дослідження з перевіркою цитат (Крок 04)

- **Дата**: `2026-11-24`
- **Репозиторій**: курсовий репозиторій `https://github.com/markiyan176/2026-2027-agentic-course-starter` + читальне дослідження у форку `https://github.com/markiyan176/ufo`
- **Інструмент і модель**: Gemini CLI `v0.57.0` (`gemini-2.5-flash`) + детермінований перевірник цитат `scripts/cite-check.ts`
- **Спосіб ізоляції**: модель пропонує записи виключно через `proposeMemoryEntry` зі строгою Zod-схемою `entry`, читальне дослідження виконується з коренем у `../ufo` та перевіркою канонічності шляху `assertCanonicalInFork`
- **Що зробив агент сам**: згенерував 10 записів для `docs/lab4/memory/store.jsonl` та чернетку з 8 цитат у `docs/lab4/research-cites.json` для дослідницького питання про причину поломки IPv6 у `parseHost`.
- **Де перебили / що виправили руками**:
  1. Під час запуску `npx tsx scripts/cite-check.ts docs/lab4/research-cites.json` детермінована перевірка зловила неіснуючий суфікс повного хешу для коміту `75a280c9` (`цитат: 8, не підтверджено: 1`). Ми отримали справжній 40-символьний SHA через `git -C ..\ufo rev-parse 75a280c9` (`75a280c9e0d2bdfce597c36a64ea9ca5de7872f0`) і виправили `research-cites.json` (`цитат: 8, не підтверджено: 0`).
  2. Перевірили, що `recall()` автоматично відсіяв `2` застарілі записи про `src/parse.ts` на комітах `f06c800` та `aab0e1f` (`staleDropped = 2`) після появи коміту зміни `69ffe79`.
- **Докази**: `docs/lab4/memory.md`, `src/memory/store.ts`, `docs/lab4/memory/store.jsonl`, `docs/lab4/memory/rejections.jsonl`, `scripts/cite-check.ts`, `docs/lab4/research-cites.json`, `docs/lab4/traces/memory-without.json`, `docs/lab4/traces/memory-with.json`.
