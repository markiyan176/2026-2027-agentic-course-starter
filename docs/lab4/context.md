# Відновлений контекст: `unjs/ufo`

- **Дата**: `2026-11-18`
- **Оригінал**: `https://github.com/unjs/ufo` · **мій форк**: `https://github.com/markiyan176/ufo`
- **Ліцензія**: `MIT`, файл: [`LICENSE`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/LICENSE)
- **Нульова точка (SHA базового коміту форка)**: `f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6`
- **Node у мене**: `v24.20.0` (`npm 11.19.0`) · **Node, якого просить проєкт (`engines`)**: «не оголошено» у `package.json` (зафіксовано лише `"packageManager": "pnpm@10.33.2"` та `devDependencies.typescript: "^6.0.3"`)
- **Режим читання агента**: Gemini CLI `v0.57.0` (`@codebase_investigator`) + явна конфігурація правил читання `opencode-readonly.json` (де `"*": "deny"` стоїть першим правилом, дозволені лише `read` та читальні команди `git log *`, `git blame *`, `git show *`, `grep *`; `edit`, `webfetch`, `websearch`, `external_directory` встановлені у `"deny"`), конфігурація у форку: [`reports/opencode-readonly.json`](https://github.com/markiyan176/ufo/blob/07ef4c346b2f79ad1e3ac6b6b68f8247662c397e/reports/opencode-readonly.json)

---

## 1. Що проєкт робить

Бібліотека `unjs/ufo` («URL utils for humans») розв'язує задачу безпечного розбору, нормалізації, склеювання (`joinURL`, `joinRelativeURL`, `resolveURL`), кодування/декодування та порівняння URL і шляхів у середовищах Node.js, браузерах та edge-рантаймах без жодної runtime-залежності. Вона призначена для вебфреймворків і серверних застосунків (зокрема екосистеми Nuxt / Nitro / h3), де стандартний конструктор `new URL()` є надто суворим для відносних шляхів або поводиться непослідовно з кодуванням. Результат бібліотека віддає у вигляді чистих синхронних функцій та структурованих об'єктів (`ParsedURL`, `ParsedHost`, `ParsedAuth`, `ParsedQuery`) через ESM і CommonJS точки входу.

---

## 2. Як його запустити й протестувати

| крок | команда дослівно | код виходу | що побачив |
|---|---|---|---|
| встановлення (спроба 1, чистий `npm i`) | `npm.cmd install --no-audit --no-fund` | `1` | Конфлікт peer-залежностей `ERESOLVE`: проєкт використовує `typescript@^6.0.3`, а `unbuild@3.6.1` оголошує `peerOptional typescript@"^5.9.2"` |
| встановлення (робочий шлях) | `npm.cmd install --legacy-peer-deps --no-audit --no-fund` | `0` | Попередження про peer-залежності: так (`added 402 packages in 17s`) |
| запуск / перевірка модулів | `npx.cmd vitest run test/parse.test.ts` | `0` | `1 passed (56 tests)` за `14ms` |
| тести (повний набір на нульовій точці) | `npx.cmd vitest run` | `0` | `489 тестів, 13 файлів` (`Test Files 13 passed (13), Tests 489 passed (489)`) |
| що перевіряє CI | `.github/workflows/ci.yml`: `pnpm install` → `pnpm lint` (`eslint . && prettier -c src test`) → `pnpm build` (`automd && unbuild`) → `pnpm vitest --coverage` | — | Також є `.github/workflows/autofix.yml` (`pnpm install`, `pnpm automd`, `pnpm lint:fix`) |

---

## 3. Пʼять файлів, що мають значення

| файл (permalink) | чому саме він | звідки знаю |
|---|---|---|
| [`src/index.ts`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/index.ts) | Єдина публічна точка входу пакета, яка реекспортує `encoding`, `parse`, `query`, `url` та `utils` | Точки входу `package.json` (`main`, `module`, `exports`) + граф `dependency-cruiser` |
| [`src/utils.ts`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/utils.ts) | Найбільший і найчастіше змінюваний модуль коду (`64` коміти в історії, `775` рядків): містить `hasProtocol`, `joinURL`, `joinRelativeURL`, `normalizeURL`, `withBase`, `withoutBase` | Ранжування за частотою змін (`git log --name-only`: №1 серед `src/`) + ESLint complexity |
| [`src/parse.ts`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts) | Ядро розбору URL (`parseURL`, `parsePath`, `parseAuth`, `parseHost`, `stringifyParsedURL`, `parseFilename`; `33` коміти в історії) — цільовий модуль зміни кроку 02 | Ранжування за частотою змін (`33` коміти) + `git log --follow --oneline -- src/parse.ts` |
| [`src/query.ts`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/query.ts) | Розбір і серіалізація query-рядків (`parseQuery`, `encodeQueryItem`, `stringifyQuery`) та єдине місце захисту від prototype pollution (`__proto__`, `constructor`) | Ранжування за частотою змін (`26` комітів) + прочитав код очима (`src/query.ts#L62-L64`) |
| [`src/encoding.ts`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/encoding.ts) | Базовий шар кодування/декодування компонентів URL і punycode (`encodePath`, `decodePath`, `decode`, `encodeHost`), від якого залежать усі інші модулі | Граф залежностей `dependency-cruiser` (4 вхідні ребра від `parse.ts`, `query.ts`, `url.ts`, `utils.ts`) |

---

## 4. Карта залежностей модуля зміни

- **Модуль**: `src/parse.ts`
- **Команда дослівно**:
  ```powershell
  npx.cmd --yes -p typescript@5.9.3 -p dependency-cruiser@18.7.0 depcruise --no-config --include-only "^src" --output-type json src > reports/depcruise-src.json
  ```
- **Звіт (у ФОРКУ, не тут)**: [`reports/depcruise-src.json`](https://github.com/markiyan176/ufo/blob/07ef4c346b2f79ad1e3ac6b6b68f8247662c397e/reports/depcruise-src.json)
- **імпортує**:
  - `src/encoding.ts` (`decode`)
  - `src/utils.ts` (`hasProtocol`)
- **імпортується з**:
  - `src/index.ts` (публічний реекспорт)
  - `src/utils.ts` (`parseURL`, `stringifyParsedURL`)
  - `src/url.ts` (`parseURL`, `parseAuth`, `parseHost`)
- **цикли**: **є один цикл** `src/parse.ts ↔ src/utils.ts` (`circular: true` у звіті `depcruise-src.json`: `src/parse.ts` імпортує `hasProtocol` із `src/utils.ts`, а `src/utils.ts` імпортує `parseURL` та `stringifyParsedURL` із `src/parse.ts`).

---

## 5. Як воно працює — три перевірені твердження

1. **Протокол-відносні URL (`//host/path`) зберігають стан через глобальний символ `Symbol.for("ufo:protocolRelative")`**: у `parseURL` поле `[protocolRelative]: !protocol` встановлюється в `true`, коли протокол порожній, а `stringifyParsedURL` перевіряє `parsed.protocol || parsed[protocolRelative]`, щоб відновити префікс `"//"` — [`src/parse.ts#L4-L94`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L4-L94) та [`src/parse.ts#L190-L194`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L190-L194) — **перевірив**: відкрив `src/parse.ts` на рядках 4, 93 і 190–194 та звірив з історією коміту `3cd8c3fe` (`fix: stringify protocol-relative URLs (#207)`).
2. **Функція `parseHost` розбиває хост регулярним виразом `/([^/:]*):?(\d+)?/`, який зупиняється на першій двокрапці й ламається на IPv6-адресах у квадратних дужках (`[::1]:8080`)**: виклик `input.match(/([^/:]*):?(\d+)?/)` захлинається на першій `:` всередині `[::1]`, повертаючи `{ hostname: "[", port: undefined }` замість `{ hostname: "[::1]", port: "8080" }` — [`src/parse.ts#L157-L163`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L157-L163) — **перевірив**: запустив `git blame -w -C --ignore-rev=666091db --ignore-rev=80cd389a -L150,164 -- src/parse.ts` (який показав коміт `9741e575` автора `smeng9` замість форматувальника Prettier `80cd389a`) і перевірив вивід `parseHost("[::1]:8080")` у Vitest.
3. **Захист від prototype pollution у `parseQuery` реалізовано через `Object.create(null)` та явний фільтр ключів `__proto__` і `constructor`**: цикл розбору query-параметрів декодує ключ через `decodeQueryKey(s[1])` і пропускає ітерацію, якщо `key === "__proto__" || key === "constructor"` — [`src/query.ts#L52-L64`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/query.ts#L52-L64) — **перевірив**: прочитав `src/query.ts` рядки 47–75 та відповідні тести у `test/query.test.ts`.

---

## 6. Зони ризику

| зона | чим підтверджено | чому це ризик для зміни кроку 02 |
|---|---|---|
| `src/utils.ts` (`joinRelativeURL`, `parseURL` взаємодія) | Складність `23` (`joinRelativeURL`), `13` (`resolveURL`), `11` (`withoutTrailingSlash`) за правилом ядра ESLint `complexity`; дублювання `0.57%` (`9` рядків / `62` токени між `withoutTrailingSlash` L159–167 та `withTrailingSlash` L198–206) за `jscpd@5.4.2`; `64` коміти в історії ([`reports/eslint-complexity.txt`](https://github.com/markiyan176/ufo/blob/07ef4c346b2f79ad1e3ac6b6b68f8247662c397e/reports/eslint-complexity.txt), [`reports/jscpd-report.json`](https://github.com/markiyan176/ufo/blob/07ef4c346b2f79ad1e3ac6b6b68f8247662c397e/reports/jscpd-report.json)) | Має циклічну залежність із `src/parse.ts`, тому будь-яка зміна контракту `parseURL` або `stringifyParsedURL` миттєво впливає на 15+ утиліт у `src/utils.ts` |
| `src/parse.ts` (`parseURL`, `stringifyParsedURL`, `parseHost`) | Складність `14` (`parseURL`, `38` рядків), `10` (`stringifyParsedURL`), `6` (`parsePath`) за правилом ESLint `complexity`; `33` коміти в історії | `parseHost` викликається з геттерів `$URL.hostname` та `$URL.port` у `src/url.ts#L40-L46`, тому правка регулярного виразу в `parseHost` має не зламати звичайні хости, порти й порожні значення |
| Конфлікт `typescript@^6.0.3` та відсутність `engines` у `package.json` | У `package.json` не оголошено поле `engines`, а `devDependencies.typescript` піднято до `^6.0.3`, через що `npm install` без `--legacy-peer-deps` падає на `unbuild@3.6.1`, а `typescript-eslint` несумісний за peer-діапазоном | Інструменти аналізу та лінтингу складності треба запускати через базові правила ядра ESLint (`complexity`, `max-lines-per-function`) або ізольований `npx -p typescript@5.9.3`, не змінюючи `package.json` форка |

---

## 7. Три питання, на які я відповіді не знайшов

1. **Чому в інтерфейсі `ParsedHost` (`src/parse.ts#L24-L27`) поле `port` оголошене як обов'язковий `string` (`port: string`), хоча на практиці `parseHost("google.com")` повертає `port: undefined` (і саме `port: undefined` перевіряється у `test/parse.test.ts#L189`)?** — *де шукав*: `git log -S "ParsedHost" -p -- src/parse.ts`, коміти `9741e575` та `75a280c9` (`fix: port should be string`) — *що блокує*: у коміті `75a280c9` автор змінив тип у інтерфейсі з `number` на `string`, але залишив деструктуризацію regex-групи `(\d+)?`, яка повертає `undefined` при відсутності порту; чи це свідомий компроміс для зворотної сумісності типів, ніде в комітах чи PR не пояснено.
2. **Чому закоментований конструктор `EmptyObject` у `src/query.ts#L21-L25` та `TODO` на рядку 50 залишилися вимкненими після злиття PR `#290`?** — *де шукав*: `git log -L 21,53:src/query.ts` та історія комітів навколо `parseQuery` — *що блокує*: у коді стоїть коментар `// TODO: Use new EmptyObject() instead of Object.create(null) for better performance in next major version`, але причину відкату оптимізації в поточній гілці `v1.x` у репозиторії не задокументовано.
3. **Чому перевірка `if (protocol === "file:")` у `src/parse.ts#L80` виконується у чутливому до регістру вигляді до нормалізації `protocol.toLowerCase()` на рядку 87?** — *де шукав*: `git show 229e83e6` (`fix(parseURL): only normalize windows drive letters with file:// protocol (#246)`) та `git show 768210a3` (`fix(parseURL): parse protocol case-insensitively (#188)`) — *що блокує*: у PR `#246` перевірку `protocol === "file:"` додали вище за `return`, не врахувавши, що `protocol` нормалізується до нижнього регістру лише в об'єкті повернення на рядку 87; чи очікується підтримка `FILE:///C:/...`, з тестів проєкту невідомо.

---

## 8. Перевірка одногрупником

- **Хто**: Ісаєнко Володимир (партнер по взаємній перевірці, детальний протокол у [`docs/lab4/repro.md`](./repro.md)) · **дата**: `2026-11-28`
- **На чому спіткнувся**:
  1. Під час виконання `npm ci` / `npm install` у чистому клоні форка `markiyan176/ufo` отримав помилку `npm error code ERESOLVE` на пакеті `unbuild@3.6.1` через `typescript@^6.0.3` (оскільки в репозиторії лежить `pnpm-lock.yaml`, а `npm install` без прапорця `--legacy-peer-deps` блокує встановлення).
  2. Під час запуску `npx dependency-cruiser@18.7.0` без прапорця `--no-config` та без `-p typescript@5.9.3` отримав `ERROR: Can't open a config file (.dependency-cruiser.(c|m)js)` або порожній масив модулів `modules: []`.
- **Що я після цього дописав**: додав у розділ 2 таблиці запуску точну команду `npm.cmd install --legacy-peer-deps --no-audit --no-fund` із кодом виходу `0`, а в розділ 4 — повну команду `npx.cmd --yes -p typescript@5.9.3 -p dependency-cruiser@18.7.0 depcruise --no-config --include-only "^src" --output-type json src`.
