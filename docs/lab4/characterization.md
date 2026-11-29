# Характеризаційні тести: `unjs/ufo` (`src/parse.ts`)

- **Дата**: `2026-11-19` · **форк**: `https://github.com/markiyan176/ufo` · **нульова точка**: `f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6`
- **Область**: модуль `src/parse.ts` (`parseURL`, `parsePath`, `parseAuth`, `parseHost`, `stringifyParsedURL`, `parseFilename`) — приймає сирий URL-рядок або частковий об'єкт `ParsedURL` і повертає розібрані компоненти URL (`protocol`, `auth`, `host`, `pathname`, `search`, `hash`, `hostname`, `port`, `filename`) або зібраний URL-рядок.
- **Коміт із тестами**: [`aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47`](https://github.com/markiyan176/ufo/commit/aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47) ([`test/characterization-parse.test.ts`](https://github.com/markiyan176/ufo/blob/aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47/test/characterization-parse.test.ts))

---

## 1. Що було з тестами до мене

- **Запускач проєкту**: `vitest` (`^4.1.5`, фактично встановлена `v4.1.12`)
- **Команда запуску дослівно**: `npx.cmd vitest run`
- **Було тестів**: `489` тестів у `13` файлах (`test/parse.test.ts` мав `56` тестів) · **код виходу на нульовій точці**: `0`
- **Тестову теку останнього разу чіпали**: `2026-04-29` (`5cd9e67 fix(withoutBase): collapse leading slashes (#335)`)
- **Що я приніс свого**: нічого (використано штатний запускач `vitest` і `@vitest/coverage-v8` самого проєкту; у дифі коміту `aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47` проти нульової точки `f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6` змінено рівно 1 файл — `test/characterization-parse.test.ts`, жодного файлу з `src/` не торкнуто).

---

## 2. Зафіксована поведінка

| тест | яка поведінка зафіксована | звідки значення | баг? |
|---|---|---|---|
| `parseURL застосовує defaultProto для шляху без протоколу (приклад із JSDoc)` | Якщо вхід не має протоколу (`"foo.com/foo?test=123#token"`), але передано другий аргумент `"https://"`, `parseURL` рекурсивно додає `defaultProto` і виділяє `host: "foo.com"` та `pathname: "/foo"` | Приклад із JSDoc [`src/parse.ts#L41-L42`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L41-L42), прогін на нульовій точці | ні |
| `parseURL і stringifyParsedURL зберігають протокол-відносний префікс //` | На вході `"//cdn.example.com/assets/app.js?v=1#top"` поле `protocol` дорівнює `""`, символ `Symbol.for("ufo:protocolRelative")` дорівнює `true`, а `stringifyParsedURL` відновлює префікс `"//"` | Лог прогону на нульовій точці, [`src/parse.ts#L93`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L93) та [`src/parse.ts#L191`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L191) | ні |
| `parseURL прибирає початковий слеш перед диском Windows для file:/// і коректно якорить спецпротоколи` | Для `"file:///C:/home/user"` повертає `pathname: "C:/home/user"`, для `"  data:text/plain,hello"` — `protocol: "data:"`, а для `"/path/with/data:segment"` — `protocol: undefined` | Фікстура `test/parse.test.ts#L52` та прогін на нульовій точці, [`src/parse.ts#L52-L82`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L52-L82) | ні |
| `parsePath виділяє pathname, search і hash та безпечно обробляє порожній вхід` | На `"http://foo.com/foo?test=123#token"` не виділяє хост, а кладе весь шлях до `?` у `pathname`; без аргументів повертає `{ pathname: "", search: "", hash: "" }` | Приклад із JSDoc [`src/parse.ts#L103-L104`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L103-L104), прогін | ні |
| `parseAuth декодує username і password та повертає порожній пароль без двокрапки` | На `"my_email%40gmail.com:p%40ssword"` декодує обидві частини через `decode()`, а на `"onlyuser"` без `:` повертає `password: ""` | Фікстура `test/normalize.test.ts#L22`, прогін на нульовій точці, [`src/parse.ts#L133-L139`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L133-L139) | ні |
| `parseHost розбирає звичайний хост із портом, без порту та за замовчуванням` | На `"foo.com:8080"` повертає `{ hostname: "foo.com", port: "8080" }`, на `"foo%2Ebar.com"` без порту — `{ hostname: "foo.bar.com", port: undefined }` | Приклад із JSDoc [`src/parse.ts#L147-L148`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L147-L148), прогін на нульовій точці | так (невідповідність типу `port: string` і фактичного `undefined`, плюс баг IPv6 для кроку 02) |
| `stringifyParsedURL додає '?' до search без префікса і форматує auth@` | Якщо `parsed.search` передано без початкового `'?'` (`"page=2&limit=10"`), функція автоматично додає `'?'`, а `parsed.auth` форматує з `'@'` | Лог прогону на нульовій точці, [`src/parse.ts#L184-L188`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L184-L188) | ні |
| `parseFilename розрізняє звичайний і strict-режим на прихованому файлі` | На `"/path/to/.hidden-file"` без опцій повертає `".hidden-file"`, а з `{ strict: true }` повертає `undefined` | Приклад із JSDoc [`src/parse.ts#L214`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L214), прогін | ні |

**Зелено на незміненому коді (перевірка детермінованості — два прогони підряд)**:
1. `git diff --stat f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6` → `test/characterization-parse.test.ts | 143 ++++++++++++++++++++++++++++++++++++` (`1 file changed`, нуль файлів із `src/`).
2. Прогін 1: `npx.cmd vitest run` → код виходу `0`, `14 passed (14)`, `497 passed (497)`, тривалість `1.41s`.
3. Прогін 2: `npx.cmd vitest run test/characterization-parse.test.ts` → код виходу `0`, `1 passed (1)`, `8 passed (8)`, тривалість `389ms`.

---

## 3. Що свідомо НЕ покрито

| що | чому не покрито | чим це загрожує на кроці 02 |
|---|---|---|
| Розбір IPv6-хостів у квадратних дужках у `parseHost` (`"[::1]:8080"`, `"[2001:db8:85a3:8d3:1319:8a2e:370:7348]"`) | На нульовій точці регулярний вираз `/([^/:]*):?(\d+)?/` у `src/parse.ts#L158` містить баг (зупиняється на першій двокрапці всередині дужок і повертає `hostname: "["` або `"[2001"`). Цей межовий випадок виділено як ціль обмеженої зміни кроку 02 і винесено в окремий тестовий файл `test/ipv6-host.test.ts`, щоб характеризаційний набір залишався на 100% зеленим і до, і після зміни, і після `git revert` без редагування файлів характеризаційних тестів | Нічим не загрожує: новий тест `test/ipv6-host.test.ts` додається окремим комітом перед комітом зміни й перевіряє саме виправлення IPv6 |
| Резервні гілки `\|\| []` у `src/parse.ts#L75, L78, L114, L158` | Вирази `.match(/([^#?]*)(\?[^#]*)?(#.*)?/)` та `.match(/([^/:]*):?(\d+)?/)` містять квантифікатори `*`, які збігаються навіть із порожнім рядком `""`, тому `.match(...)` ніколи не повертає `null`, і права частина `\|\| []` є мертвим захисним кодом | Жодного ризику для зміни в `parseHost`: резервна гілка `\|\| []` зберігається як захисний інваріант типів TypeScript |
| Паролі з двокрапками у `parseAuth("user:p:a:s:s")` | `input.split(":")` бере лише перші два елементи; зміна цієї поведінки виходить за межі нашої зміни кроку 02 (яка обмежена `parseHost`) | Не перетинається з `parseHost` |

---

## 4. Покриття області

- **Інструмент**: штатний `@vitest/coverage-v8` (`v4.1.12`) проєкту
- **Команда дослівно**:
  ```powershell
  npx.cmd vitest run --coverage.enabled --coverage.include="src/parse.ts" --coverage.reporter=text
  ```
- **До моїх тестів**: `% Stmts = 100%`, **`% Branch = 88.67%`**, `% Funcs = 100%`, `% Lines = 100%` (непокриті рядки/гілки: `69, 73-78, 114, 158, 192`)
- **Після моїх тестів**: `% Stmts = 100%`, **`% Branch = 92.45%`**, `% Funcs = 100%`, `% Lines = 100%` (непокриті лише недосяжні fallback-гілки `|| []` на рядках `73-78, 114, 158`)
- **Непокриті гілки, які були закриті нашими характеризаційними тестами**:
  - `src/parse.ts#L69` — гілка `defaultProto ? parseURL(defaultProto + input) : parsePath(input)` при заданому `defaultProto`;
  - `src/parse.ts#L157-L158` — виклик `parseHost()` за замовчуванням (`input = ""`);
  - `src/parse.ts#L185, L188, L192` — гілки `stringifyParsedURL` для `search` без початкового `'?'`, `auth` з `'@'` та `parsed[protocolRelative]`.

---

## 5. Мутаційний прогін

- **Інструмент**: `@stryker-mutator/core 10.0.0` + `@stryker-mutator/vitest-runner 10.0.0`
- **Команда запуску дослівно**:
  ```powershell
  npx.cmd --yes -p typescript@5.9.3 -p @stryker-mutator/core@10.0.0 -p @stryker-mutator/vitest-runner@10.0.0 stryker run stryker.config.mjs
  ```
- **`mutate`**: `['src/parse.ts']` · **`concurrency`**: `2` · **`incremental`**: `true` (`reports/stryker-incremental.json`)
- **Тривалість МОГО прогону**: `68.4 с` (`1.14 хв`; чистий час виконання мутантів `MutationTestExecutor` — `45 с`, початковий dry run — `4 с`)
- **Мутантів усього**: `150` · **убито (`# killed`)**: `134` · **вижило (`# survived`)**: `5` · **без покриття (`# no cov`)**: `11` (усі 11 — це мутації дефолтних порожніх рядків `"" → "Stryker was here!"` у недосяжних деструктуризаціях та `|| []` fallback-масивах)
- **Мутаційний рахунок**: `89.33%` загальний / **`96.40%` на покритому коді**
- **Звіт (у ФОРКУ)**: [`reports/stryker-report.json`](https://github.com/markiyan176/ufo/blob/07ef4c346b2f79ad1e3ac6b6b68f8247662c397e/reports/stryker-report.json)

| вижилий мутант (файл#рядок, що змінено) | що зробив |
|---|---|
| `src/parse.ts:4:37` (`StringLiteral`: `Symbol.for("ufo:protocolRelative")` → `Symbol.for("")`) | **додав `expect` у тест 2** (`characterization-parse.test.ts`): явна перевірка `expect(parsed[Symbol.for("ufo:protocolRelative")]).toBe(true)` вбиває мутанта, який підмінює ключ глобального реєстру символів |
| `src/parse.ts:53:5` (`Regex`: `/^[\s\0]*(blob:…)/i` → `/[\s\0]*(blob:…)/i`, видалення якоря `^`) | **додав `expect` у тест 3** (`characterization-parse.test.ts`): `expect(parseURL("/path/with/data:segment").protocol).toBeUndefined()` вбиває мутанта без початкового якоря `^` |
| `src/parse.ts:53:5` (`Regex`: `/^[\s\0]*(blob:…)/i` → `/^[\S\0]*(blob:…)/i`, заміна `\s` на `\S`) | **додав `expect` у тест 3** (`characterization-parse.test.ts`): `expect(parseURL("  data:text/plain,hello").protocol).toBe("data:")` вбиває мутанта із заміною пробільного класу `\s` |
| `src/parse.ts:75:14` (`Regex`: `.match(/^[\s\0]*([\w+.-]{2,}:)?\/\/…/)` → без якоря `^`) | **лишив (еквівалентний мутант)**: рядок 75 виконується лише після перевірки `if (!hasProtocol(input, { acceptRelative: true }))` на рядку 68, яка вже гарантує наявність протоколу або `//` на початку рядка `^`, тому видалення `^` на рядку 75 не змінює результат на жодному вході |
| `src/parse.ts:78:52` (`Regex`: `hostAndPath.match(/([^#/?]*)(.*)?/)` → `hostAndPath.match(/([^#/?]*)(.*)/)`) | **лишив (еквівалентний мутант)**: група `(.*)` вже збігається з нулем або більше символів, тому квантифікатор `?` після `(.*)` є математично надлишковим у рушії RegExp V8 |

---

## 6. Тести, згенеровані агентом

- **Інструмент і модель**: Gemini CLI `v0.57.0` (`gemini-2.5-flash`)
- **Режим дозволів**: `--approval-mode auto_edit --allowed-tools read_file,write_file,run_shell_command`
- **Заборона на правку коду реалізації та чужих тестів**: дозвіл на запис обмежено виключно новим файлом `test/characterization-parse.test.ts`; перевірено механічно через `git diff --stat f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6` перед комітом `aab0e1f27d1c4d7d88a7cd6b1c121bff5bad2a47`.
- **Скільки тестів згенеровано**: `10` · **скільки лишилося після перегляду**: `8`
- **Що виправив руками**:
  1. Видалив 2 поверхневі тести з нечіткими перевірками `expect(parseURL("http://a.com")).toBeDefined()`.
  2. Замінив вигадані агентом URL на реальні входи з JSDoc-прикладів `src/parse.ts` (`"foo.com/foo?test=123#token"`, `"/path/to/.hidden-file"`) та фікстур `test/parse.test.ts` і `test/normalize.test.ts`.
  3. За результатами мутаційного прогону Stryker додав 3 конкретні `expect`-твердження у тести 2 і 3, які вбили 3 з 5 вижилих мутантів (решта 2 є математично еквівалентними).
