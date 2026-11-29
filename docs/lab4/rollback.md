# Відкот зміни кроку 02

## 1. План (заповнено ДО першого рядка коду, дата: 2026-11-20, коміт плану в курсовому репо: `73dc3615918711e925513531e2e60d91a6dd0899`)
- **Обраний шлях**: `git revert`
- **Чому саме він**: у чужому бібліотекному пакеті `unjs/ufo` (з нульовою кількістю runtime-залежностей) додавати SDK прапорців (`flags` або `@openfeature/server-sdk`) чи читання `process.env` у чисту синхронну функцію `parseHost` недоречно — це зламає сумісність у браузерних середовищах і змінить контракт пакета. Оскільки наша зміна обмежена одним комітом і одним файлом реалізації (`src/parse.ts`), `git revert --no-edit <sha-зміни>` скасовує зміну детерміновано, без конфліктів і залишає обидві дії видимими в історії Git.
- **Команда дослівно**: `git revert --no-edit 69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e`
- **Ознака, що відкот потрібен**: падіння будь-якого з 14 файлів характеризаційних і базових тестів (`npx vitest run` повертає код виходу `!= 0`) або регресія розбору `hostname`/`port` у залежних модулях `src/url.ts` (`$URL.hostname`, `$URL.port`).
- **Чого відкот НЕ повертає**: коміт із новим тестом `test/ipv6-host.test.ts` (`409ae5516ad47d9657a45ac9e004671f43f2f7ff`) — оскільки він закомічений окремим комітом **перед** комітом зміни, після `git revert` коміта зміни файл `test/ipv6-host.test.ts` залишається на місці й стає червоним, доводячи, що відкочено саме зміну поведінки.
- **Скільки це займає**: оцінка — `1 хвилина` (виконання `git revert` + прогін `npx vitest run`).

---

## 2. Виконання (заповнено ПІСЛЯ навчання, дата: 2026-11-20)
- **Гілка навчання**: [`lab4/rollback-drill`](https://github.com/markiyan176/ufo/tree/lab4/rollback-drill)
- **Відкочено РІВНО один коміт — коміт зміни**: [`69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e)
- **Коміт нового тесту НЕ відкочувався**: [`409ae5516ad47d9657a45ac9e004671f43f2f7ff`](https://github.com/markiyan176/ufo/commit/409ae5516ad47d9657a45ac9e004671f43f2f7ff) (тому тестовий файл `test/ipv6-host.test.ts` залишився на місці: `Test-Path test\ipv6-host.test.ts` → `True`)
- **SHA коміта відкоту**: [`51225fd9444c1433880827743f13a1ec862f4fef`](https://github.com/markiyan176/ufo/commit/51225fd9444c1433880827743f13a1ec862f4fef)
- **Фактичний час від команди до зелених характеризаційних тестів**: `4.24 с` (`0.07 хв`)

| спостереження | очікувано | фактично | вивід |
|---|---|---|---|
| характеризаційні тести | зелені (`код виходу 0`) | зелені (`CHAR_AFTER_REVERT_EXIT=0`, `64 passed`) | `✓ test/characterization-parse.test.ts (8 tests) 9ms` · `✓ test/parse.test.ts (56 tests) 10ms` |
| новий тест на нову поведінку | ЧЕРВОНИЙ (`код виходу != 0`), і файл НА МІСЦІ | ЧЕРВОНИЙ (`NEW_AFTER_REVERT_EXIT=1`, `3 failed`), `Test-Path test\ipv6-host.test.ts` = `True` | `FAIL test/ipv6-host.test.ts > AssertionError: expected { hostname: '[', port: undefined } to deeply equal { hostname: '[::1]', port: '8080' }` |
| історія | видно і зміну, і скасування | видно всі 5 комітів ланцюжка | `51225fd Revert "fix(parse): support bracketed IPv6 hostnames in parseHost"` · `69ffe79 fix(parse): support bracketed IPv6 hostnames in parseHost` · `409ae55 test: add failing test for bracketed IPv6 host in parseHost` · `aab0e1f test: add characterization tests for src/parse.ts` · `f06c800 chore(release): v1.6.4` |

---

## 3. Що розійшлося з планом

У плані ми оцінювали тривалість відкоту та перевірки в `~1 хвилину`, але фактичне виконання `git revert --no-edit 69ffe79` та двох прогонів Vitest зайняло лише `4.24 секунди`. Водночас під час перевірки після відкоту ми виявили важливу деталь: якщо запустити загальний `npx vitest run` без аргументів на гілці `lab4/rollback-drill`, він підхоплює всі `test/*.test.ts`, включно з `test/ipv6-host.test.ts` (який залишається на диску й закономірно стає червоним після відкоту), тому загальний `vitest run` повертає код `1`. Щоб перевірити після відкоту окремо зелені характеризаційні тести й окремо червоний новий тест, потрібно запускати їх явно за іменами файлів: `npx.cmd vitest run test/characterization-parse.test.ts test/parse.test.ts` (код `0`) та `npx.cmd vitest run test/ipv6-host.test.ts` (код `1`).
