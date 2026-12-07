# Design

## Context

См. `proposal.md` — Why. Текущее состояние, важное для подхода:

- `package.json` и `package-lock.json` уже содержат более новые версии, чем установленное дерево: `npm ls` сообщает `invalid` для `eslint` (9.39.4 при `^10.4.1`), `i18next` (26.3.0 при `^26.3.1`), `obsidian` (1.12.3 при `^1.13.0`), `@types/node` (25.9.1 при `^25.9.2`), `typescript-eslint` (8.60.0 при `^8.60.1`), плюс отсутствует `@types/aria-query`. Lock при этом консистентен: `npm ci` устанавливает заявленные версии.
- `npm outdated` фиксирует мажоры: `typescript` 7.0.2, `eslint` 10.16.0, `i18next` 27.2.11, `obsidian` 1.16.0, `@types/node` 26.6.11, `@testing-library/jest-dom` 8.0.0, `eslint-plugin-obsidianmd` 0.6.0, `sharp` 0.35.6.
- Peer-ограничения тулчейна: `ts-jest@29.4.15` требует `typescript <7`; `typescript-eslint@8.74.0` — `typescript >=4.8.4 <6.1.0`; `eslint-plugin-obsidianmd@0.6.0` — `eslint >=9.19`, `typescript-eslint ^8.35.1`; ESLint 10 и плагин 0.6 требуют Node `^20.19 || ^22.13 || >=24`.
- Production-аудит: `i18next <26.3.4` уязвим (`GHSA-6jcc-5g8w-32mx`, moderate). CI запускает `npm audit --omit=dev --audit-level=high`, поэтому moderate сейчас не валит сборку, но должен быть закрыт.
- `sharp` используется только в `tests/update-*.test.ts`, которые исключены из обычного `npm test` (`testPathIgnorePatterns` в `jest.config.js`).
- Новые правила `eslint-plugin-obsidianmd` 0.6.0 сохраняют kebab-case ID, используемые в `eslint.config.mjs`; `configs.recommended` остаётся массивом.

## Goals / Non-Goals

**Goals:**

- Привести `node_modules`, `package.json` и lock к согласованному состоянию.
- Поднять все зависимости до максимальных стабильных версий, совместимых с рантаймом и тулчейном.
- Закрыть moderate-уязвимость в production-зависимости.
- Свести риск миграции к отдельным проверяемым этапам с детерминированным откатом.

**Non-Goals:**

- TypeScript 7 и `@types/node` 26.
- Любые изменения поведения плагина, `manifest.json` и `versions.json`.
- Пересмотр архитектуры i18n или тестовой инфраструктуры.

## Decisions

### 1. Этапные проверки, один итоговый коммит

Сначала patch/minor-сет, затем мажоры; каждая фаза завершается зелёными `build`/`test`/`lint`. Фазы не коммитятся по отдельности — вся change уходит одним коммитом после финального `npm run ci`.

**Почему:** правило проекта — накопленную milestone-работу коммитить одним коммитом, а не дробить по темам. Этапные проверки при этом сохраняют диагностируемость: при поломке видно, какой класс обновлений её вызвал.

**Альтернатива:** отдельный коммит на фазу — отклонено как дробление одной milestone-change. Откат при этом остаётся детерминированным: `git revert` единственного коммита + `npm ci` (lock в том же коммите).

### 2. TypeScript остаётся на `~6.0.3`

7.0.2 — latest, но `ts-jest` объявляет peer `<7`, а `typescript-eslint` — `<6.1.0`. Тильда вместо `^` предотвращает случайный переход на 6.1 до поддержки в `typescript-eslint`.

**Альтернатива:** override peer-диапазонов — отклонено: неподдерживаемая комбинация, риск тихих ошибок компиляции типов.

### 3. `@types/node` — `^24.19.4`, а не 26

Типы должны соответствовать рантайму: `.nvmrc` = 24.15.0, CI ставит Node по `.nvmrc`. Типы 26 разрешили бы API, которых нет в Node 22/24, и скрыли бы несовместимость.

Дополнительно `engines.node` поднимается с `>=22.12.0` до `>=22.13.0`: ESLint 10 и `eslint-plugin-obsidianmd` 0.6 не поддерживают 22.12.

**Альтернатива:** `@types/node ^22` — отклонено: CI и разработка идут на 24, типы 22 не увидят используемые API; `^26` — отклонено как несоответствие рантайму.

### 4. `@testing-library/jest-dom` 8.0.0 + явный `@testing-library/dom ^10.4.2`

В v8 `@testing-library/dom` — обязательный peer (`>=10 <11`), `vitest` — опциональный. Jest поддерживается (README описывает использование с `@jest/globals` и совместимым `expect`), поэтому добавляем `@testing-library/dom` в devDependencies.

**Альтернатива:** остаться на 6.9.1 — отклонено: цель — максимальная стабильная версия; риск ограничен matchers в `tests/setup.ts`.

### 5. `eslint-plugin-obsidianmd` 0.6.0 — отдельный этап с фиксами линта

ID правил в `eslint.config.mjs` остаются валидными, но recommended-набор расширен (`no-await-chainable`, `no-misused-promises`, `no-nodejs-modules`, `prefer-create-el`, `settings-tab/*` и др.). Обновление выделяется в отдельный шаг, чтобы новые ошибки не смешивались с ошибками прочих апгрейдов.

**Почему не оставить 0.3.0:** 0.6.0 убрал тяжёлые точные зависимости (`obsidian`, `typescript`, `@types/node`, `eslint-plugin-json-schema-validator`) и перешёл на ESLint 10-экосистему. Это самый рискованный шаг; при большом объёме новых ошибок допустим откат плагина без отката остальных обновлений.

### 6. `obsidian` types 1.16.0 при неизменном `minAppVersion` 1.8.7

Обновляется только пакет типов для сборки. Правило `obsidianmd/no-unsupported-api` (type-checked, error) сверяет использование API с `minAppVersion` из манифеста и не даст незаметно применить API новее 1.8.7. Peer'ы `@codemirror/view@6.43.13` и `@codemirror/state@6.7.6` ставятся автоматически; в esbuild они уже external и в бандл не попадают.

**Если** правило всё же укажет на необходимое API новее 1.8.7, решение о повышении `minAppVersion` принимается отдельно, а не как побочный эффект апгрейда.

### 7. `i18next` 27.2.11

Использование в `src/i18n.ts` совместимо: `fallbackLng` задан явно (`'en'`), `resources` содержит `en`/`ru`/`zh`, типизированные ресурсы и `strictInterpolationChecks` не используются, esbuild `target: es2018` транспилирует ES2020-сборку. Мажор закрывает advisory.

**Откат:** `^26.7.2` — также закрывает `GHSA-6jcc-5g8w-32mx` (исправлено в 26.3.4), поэтому при регрессии откат не возвращает уязвимость.

### 8. Overrides: убрать `glob`, оставить `test-exclude`

`test-exclude@8` (который принудительно ставится override'ом) сам требует `glob ^13.0.6`, поэтому override `glob ^13.0.0` избыточен. `test-exclude ^8` остаётся нужным: `babel-plugin-istanbul@8` всё ещё требует `^7`. После удаления — проверить `npm audit` и дерево (`npm ls glob`).

**Дополнительно (обнаружено при apply):** добавлен override `eslint: ^10.16.0`. Бандл `eslint-plugin-obsidianmd` 0.6.0 включает саб-плагины (`@microsoft/eslint-plugin-sdl`, `eslint-plugin-import`, `eslint-plugin-react`) с peer `eslint ^9`, из-за чего npm ставил вложенный `eslint@9.39.4` внутрь `eslint-plugin-obsidianmd`, а его зависимости `@eslint/*` 0.4.x затеняли требуемые плагином 0.7.x (`npm ls --all` показывал `invalid`). Override сводит все копии eslint к корневому 10.16.0; линт выполняется под ESLint 10, вложенного дерева и `invalid` нет.

### 9. Причина рассинхронизации — прерванная установка, лечится `npm ci`

Lock согласован с `package.json`, значит источник расхождения — незавершённый `npm install` в рабочем дереве, а не ошибка манифеста. Детерминированный `npm ci` — первый шаг и базовая проверка перед апгрейдами.

### 10. Правило `settings-tab/prefer-setting-definitions` отключено

Плагин 0.6.0 добавил правило, требующее декларативный API `getSettingDefinitions()` (Obsidian 1.13.0+). Плагин держит `minAppVersion` 1.8.7: реализация метода нарушила бы `obsidianmd/no-unsupported-api` и потребовала бы повышения `minAppVersion`, что вне scope. Правило не учитывает `minAppVersion` (срабатывает безусловно), поэтому в `eslint.config.mjs` оно отключено с комментарием. Включается вместе с осознанным переходом на 1.13+.

### 11. i18next 27: типовой guard в `t()`

В 27 перегрузки `t()` больше не принимают `undefined` вторым аргументом. `t()` в `src/i18n.ts` получил ветку `options === undefined → i18next.t(key)`; поведение не меняется, `tsc` проходит.

## Risks / Trade-offs

| Риск | Митигация |
|---|---|
| Новые error-правила плагина 0.6.0 дают большой объём ошибок в `src/**` | Отдельный этап и коммит; фиксы по правилам; при disproportionate объёме — откат только плагина на 0.3.0 и отдельная задача на миграцию |
| `i18next` 27 меняет поведение (`fallbackLng` default, `returnEmptyString`, строгая интерполяция в типах) | Настройки заданы явно; прогон тестов локализации/рендера; fallback на `^26.7.2` без возврата уязвимости |
| Типы `obsidian` 1.16 провоцируют использование API новее 1.8.7 | `obsidianmd/no-unsupported-api` (error) + ручная проверка диффа; `minAppVersion` меняется только осознанным решением |
| `jest` 30.5.2 + `ts-jest` 29.4.15 | Peer-диапазоны совместимы; проверка полного `npm test` в фазе patch/minor |
| `sharp` 0.35.6 меняет API/бинарники, а его тесты исключены из обычного прогона | Отдельно запустить один `update-*` тест или smoke-импорт `sharp` вручную |
| Понижение совместимости для разработчиков на Node 22.12 | Явно поднять `engines.node` до `>=22.13.0`, отразить в lock; `.nvmrc` уже 24.15 |
| Override `glob` снимается, а транзитивные пакеты возвращают уязвимый glob | Проверить `npm ls glob` и `npm audit` после удаления; при необходимости вернуть точечный override |

## Migration Plan

1. `npm ci` и базовый зелёный прогон (`build`, `test`, `lint`) — фиксирует исходное состояние.
2. Фаза patch/minor (включая ESLint 10 и `typescript-eslint` 8.74) → проверка.
3. `eslint-plugin-obsidianmd` 0.6.0 + фиксы линта → проверка.
4. Мажоры: `obsidian` 1.16.0, `@testing-library/jest-dom` 8 + `@testing-library/dom`, `i18next` 27 → проверка.
5. Финализация: `typescript ~6.0.3`, `engines >=22.13.0`, удаление override `glob`, `npm audit` → проверка.
6. Прогон `npm run ci` (build + test + lint + deploy:dev) и `npm audit --omit=dev --audit-level=high`.
7. Один итоговый коммит всей change (`package.json`, lock и сопутствующие правки).

**Откат:** `git revert` единственного коммита change и `npm ci` возвращают согласованное дерево. Lock всегда коммитится вместе с `package.json`.

## Open Questions

- Нужен ли в рамках этой change bump версии плагина/CHANGELOG, или это отдельный release-шаг? Рекомендация: не менять `version` здесь — обновление зависимостей само по себе не требует релиза.
