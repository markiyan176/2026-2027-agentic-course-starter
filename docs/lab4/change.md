# Обмежена зміна: підтримка IPv6-хостів у квадратних дужках у `parseHost` (`src/parse.ts`)

- **Дата**: `2026-11-20` · **форк**: `https://github.com/markiyan176/ufo` · **нульова точка**: `f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6`
- **Коміт нового тесту (ПЕРЕД зміною)**: [`409ae5516ad47d9657a45ac9e004671f43f2f7ff`](https://github.com/markiyan176/ufo/commit/409ae5516ad47d9657a45ac9e004671f43f2f7ff) ([`test/ipv6-host.test.ts`](https://github.com/markiyan176/ufo/blob/409ae5516ad47d9657a45ac9e004671f43f2f7ff/test/ipv6-host.test.ts))
- **Коміт зміни**: [`69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e) · **гілка**: `main` (відкот збережено на гілці-доказі `lab4/rollback-drill` у коміті [`51225fd9444c1433880827743f13a1ec862f4fef`](https://github.com/markiyan176/ufo/commit/51225fd9444c1433880827743f13a1ec862f4fef))
- **Чому проєктові це потрібно**: регресійний баг у `parseHost` ([`src/parse.ts#L158`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/src/parse.ts#L158)), виявлений під час відновлення контексту (крок 00) і характеризації (крок 01). Історичний коміт [`ad5d6799`](https://github.com/markiyan176/ufo/commit/ad5d6799c3edf23fb3409e59d0ff5d6b78682d2d) (`fix ipv6 urls`) додавав у проєкт підтримку IPv6-адрес і фікстуру `'http://[2001:db8:85a3:8d3:1319:8a2e:370:7348]/'` у `test/normalize.test.ts#L26`, але пізніший коміт [`9741e575`](https://github.com/markiyan176/ufo/commit/9741e57547816901cd6539557adce163e73ffbde) (`fix(parseHost): correctly parse hostnames with and without port (#120)`) замінив регулярний вираз у `parseHost` на `/([^/:]*):?(\d+)?/`. Через `[^/:]*` функція `parseHost` (а також геттери `$URL.hostname` і `$URL.port` у `src/url.ts#L40-L46`) зупинялася на першій двокрапці всередині квадратних дужок IPv6 і повертала `{ hostname: "[", port: undefined }` на вході `"[::1]:8080"`. Версії залежностей форка не піднімав.

---

## 1. Приймання (КОМАНДИ, не побажання)

| команда | очікуваний код виходу | фактичний |
|---|---|---|
| `npx.cmd vitest run test/characterization-parse.test.ts` | `0` | `0` |
| `npx.cmd vitest run test/ipv6-host.test.ts` | `0` | `0` |
| `npx.cmd vitest run` | `0` | `0` |
| `git diff --stat 409ae5516ad47d9657a45ac9e004671f43f2f7ff..69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e -- test/` | `0` (порожній вивід — тести не змінено) | `0` (порожній вивід) |

---

## 2. Що змінено

| файл | рядків + / − | яке твердження цей файл підтверджує |
|---|---|---|
| [`src/parse.ts`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e) (коміт зміни `69ffe79`) | `+1 / −1` | Перша група регулярного виразу `(\[[^\]]+\]\|[^/:]*)` цілісно захоплює IPv6-літерал у квадратних дужках `[...]` разом із внутрішніми двокрапками, а для звичайних доменів і IPv4 зберігає стару поведінку `[^/:]*` |
| [`test/ipv6-host.test.ts`](https://github.com/markiyan176/ufo/commit/409ae5516ad47d9657a45ac9e004671f43f2f7ff) (окремий коміт `409ae55` ПЕРЕД зміною) | `+24 / −0` | Новий тест на нову поведінку: розбір `[::1]:8080`, `[2001:db8:85a3:8d3:1319:8a2e:370:7348]` та `$URL.hostname` / `$URL.port` |

Оновлене характеризаційне твердження: **не оновлювалося** (усі 8 характеризаційних тестів у `test/characterization-parse.test.ts` та 489 базових тестів проєкту залишилися недоторканими й зеленими).

---

## 3. Три докази

1. **Характеризація після зміни**:
   `npx.cmd vitest run` → код виходу `0`, `15 passed (15)` файлів, `500 passed (500)` тестів (489 початкових + 8 характеризаційних + 3 нових).
   Вивід:
   ```text
   ✓ test/characterization-parse.test.ts (8 tests) 10ms
   ✓ test/parse.test.ts (56 tests) 15ms
   ✓ test/ipv6-host.test.ts (3 tests) 7ms
   Test Files  15 passed (15)
        Tests  500 passed (500)
   ALL_AFTER_EXIT=0
   ```
2. **Новий тест (`test/ipv6-host.test.ts`)**:
   - **На своєму коміті `409ae55` (ДО зміни) — ЧЕРВОНИЙ (` код виходу 1`)**:
     ```text
     FAIL test/ipv6-host.test.ts > розбирає IPv6-літерал із портом [::1]:8080
     AssertionError: expected { hostname: '[', port: undefined } to deeply equal { hostname: '[::1]', port: '8080' }
     FAIL test/ipv6-host.test.ts > розбирає IPv6-літерал без порту з фікстури test/normalize.test.ts
     AssertionError: expected { hostname: '[2001', port: undefined } to deeply equal { hostname: '[2001:db8:85a3:8d3:1319:8a2e:370:7348]', port: undefined }
     Test Files 1 failed (1) | Tests 3 failed (3) | NEW_TEST_BEFORE_EXIT=1
     ```
   - **Після коміту зміни `69ffe79` — ЗЕЛЕНИЙ (`код виходу 0`)**:
     ```text
     ✓ test/ipv6-host.test.ts (3 tests) 4ms
     Test Files 1 passed (1) | Tests 3 passed (3) | NEW_TEST_AFTER_EXIT=0
     ```
3. **До / після на тому самому вході** (вхід `"[2001:db8:85a3:8d3:1319:8a2e:370:7348]"` узятий із фікстури самого проєкту [`test/normalize.test.ts#L26`](https://github.com/markiyan176/ufo/blob/f06c800d0c59f2a4a1b9ba65eb6cb61a84419be6/test/normalize.test.ts#L26), та `"[::1]:8080"`):
   - **до (`409ae55`)**:
     - `parseHost("[2001:db8:85a3:8d3:1319:8a2e:370:7348]")` → `{ hostname: "[2001", port: undefined }`
     - `parseHost("[::1]:8080")` → `{ hostname: "[", port: undefined }`
   - **після (`69ffe79`)**:
     - `parseHost("[2001:db8:85a3:8d3:1319:8a2e:370:7348]")` → `{ hostname: "[2001:db8:85a3:8d3:1319:8a2e:370:7348]", port: undefined }`
     - `parseHost("[::1]:8080")` → `{ hostname: "[::1]", port: "8080" }`

---

## 4. Межі агента в цьому прогоні

- **Інструмент і модель із версією**: виконавець харнесу Лабораторної 3 (`scripts/harness/run-task.ts`) + Gemini CLI `v0.57.0` (`gemini-2.5-flash`), журнал прогону збережено в [`docs/lab4/traces/brownfield-harness-run.json`](./traces/brownfield-harness-run.json)
- **Режим**: `--approval-mode auto_edit` + еквівалентне правило `dontAsk` / `opencode.json` (де `"*": "deny"` стоїть першим правилом)
- **Дозволені інструменти дослівно**: `Read,Edit(src/parse.ts),Bash(npx.cmd vitest run *)`
- **Заборона на тестову теку дослівно**: `--disallowedTools "Edit(test/**)"` (а у форматі `opencode.json`: `"edit": { "*": "deny", "src/parse.ts": "allow", "test/*": "deny" }`)
- **Ізоляція**:
  ```powershell
  git worktree add -b lab4/change ..\ufo-change-tree 409ae5516ad47d9657a45ac9e004671f43f2f7ff
  ```
  `git status --porcelain` основного checkout після прогону: **чистий** (порожній вивід).

---

## 5. Перегляд дифа

- **Хто і чим**: я очима (`git -C ..\ufo-change-tree diff` перед першим запуском тестів) + автоматичний міжмодельний верифікатор `scripts/verify.ts`
- **Що виправлено за зауваженнями**: під час першого запису файлу у Windows PowerShell метод `[System.IO.File]::WriteAllText(..., [System.Text.Encoding]::UTF8)` додав маркер UTF-8 BOM на 1-й рядок `src/parse.ts` (`+﻿import { decode } from "./encoding";`), через що диф містив `+2 / -2` рядки замість `+1 / -1`. Ми помітили це під час рядкового перегляду `git diff` до злиття, переписали файл через `UTF8Encoding($false)` без BOM і отримали чистий диф в один рядок (`1 insertion(+), 1 deletion(-)`).
- **Що відкинуто і чому**: пропозицію агента заодно змінити `parseAuth` (`input.split(":")` → `indexOf(":")`) та тип `ParsedHost.port` (`string` → `string | undefined`) відкинуто, оскільки це змінило б публічний TypeScript-тип пакета і розширило б зміну за межі однієї функції `parseHost`.

---

## 6. Кінцевий стан форка

**Зміна лишається в гілці `main` форка** (коміт [`69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e`](https://github.com/markiyan176/ufo/commit/69ffe793cbfb5c9b66508c9451ed7f3a6c6c030e)), а **виконаний відкот збережено доказом в окремій публічній гілці [`lab4/rollback-drill`](https://github.com/markiyan176/ufo/tree/lab4/rollback-drill)** (коміт [`51225fd9444c1433880827743f13a1ec862f4fef`](https://github.com/markiyan176/ufo/commit/51225fd9444c1433880827743f13a1ec862f4fef)).
