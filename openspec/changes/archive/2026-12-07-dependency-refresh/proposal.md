# Proposal

## Why

Дерево `node_modules` рассинхронизировано с `package.json` и lock-файлом (`npm ls` показывает `invalid` и отсутствующие пакеты), а production-зависимость `i18next` содержит moderate-уязвимость `GHSA-6jcc-5g8w-32mx`. Инструментальная цепочка отстаёт от актуальных стабильных версий, при этом TypeScript 7 и `@types/node` 26 несовместимы с текущим тулчейном и рантаймом, поэтому обновление нужно провести выборочно, а не «всё до latest».

## What Changes

- Синхронизировать дерево зависимостей с текущим lock-файлом (`npm ci`) — устраняет `invalid`/missing/extraneous пакеты в `node_modules`.
- Обновить patch/minor-версии: `eslint` 10.16.0, `jest` 30.5.2, `jest-environment-jsdom` 30.5.2, `ts-jest` 29.4.15, `typescript-eslint` 8.74.0, `esbuild` 0.28.2, `tslib` 2.9.1, `builtin-modules` 5.5.0, `sharp` 0.35.6, `@types/node` 24.19.4, `@types/jest` 30.0.0.
- Обновить до мажорных версий: `eslint-plugin-obsidianmd` 0.6.0 (с исправлением новых error-правил в коде при необходимости), `obsidian` 1.16.0 (типы; peer `@codemirror/view` 6.43.13 и `@codemirror/state` 6.7.6 подтянутся автоматически), `@testing-library/jest-dom` 8.0.0 (плюс новый devDependency `@testing-library/dom` 10.4.2).
- **BREAKING** (мажор зависимости, не для пользователей): `i18next` 27.2.11 вместо 26.x. Закрывает moderate-уязвимость; использование в `src/i18n.ts` совместимо, поведение проверяется тестами.
- Зафиксировать `typescript` на `~6.0.3`: TypeScript 7.0.2 несовместим с `ts-jest` (peer `<7`) и `typescript-eslint` (peer `<6.1.0`); тильда не даёт случайно перейти на 6.1.
- Поднять `engines.node` до `>=22.13.0`: ESLint 10 и `eslint-plugin-obsidianmd` 0.6 объявляют `^22.13.0 || >=24`, текущий минимум `>=22.12.0` слишком низок.
- Удалить избыточный override `glob` (его покрывает `test-exclude@8`, который сам требует `glob ^13.0.6`); override `test-exclude` оставить.
- Не менять `minAppVersion` (1.8.7) и `versions.json`, если обновление типов Obsidian не потребует новых API; это контролируется правилом `obsidianmd/no-unsupported-api`.

Вне scope: переход на TypeScript 7, `@types/node` 26, любые функциональные изменения плагина.

## Capabilities

### New Capabilities

Нет. Изменение не меняет наблюдаемое поведение плагина, спеки не создаются; в `.openspec.yaml` устанавливается `skip_specs: true`.

### Modified Capabilities

Нет. В проекте отсутствуют существующие capability-спеки, требования не меняются.

## Impact

- `package.json`, `package-lock.json`, `node_modules`.
- `eslint.config.mjs` — только если новые правила `eslint-plugin-obsidianmd` 0.6.0 потребуют настройки; ID правил не переименованы.
- `src/**` — только исправления, которые потребуют новые lint-правила или совместимость с `i18next` 27.
- `src/i18n.ts` — вызов `i18next.init` проверяется на совместимость с 27.
- CI (`npm run ci`, `npm audit --omit=dev --audit-level=high`) — проверка после обновления.
- `manifest.json`/`versions.json` — без изменений (minAppVersion остаётся 1.8.7).
