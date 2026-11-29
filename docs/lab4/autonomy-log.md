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
