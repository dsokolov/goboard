# Tasks

## 1. Синхронизация и базовый прогон

- [ ] 1.1 Выполнить `npm ci` и убедиться, что `npm ls --depth=0` завершается с кодом 0 без `invalid`, `missing` и `extraneous` (в частности, появляются `@types/aria-query`, `eslint` 10.4.1, `i18next` 26.3.1, `obsidian` 1.13.0).
- [ ] 1.2 Зафиксировать базовое состояние: `npm run build`, `npm test`, `npm run lint` завершаются с кодом 0 до каких-либо обновлений.

## 2. Patch/minor-обновления

- [ ] 2.1 Обновить в `package.json` и установить: `eslint` `^10.16.0`, `jest` `^30.5.2`, `jest-environment-jsdom` `^30.5.2`, `ts-jest` `^29.4.15`, `typescript-eslint` `^8.74.0`, `esbuild` `^0.28.2`, `tslib` `^2.9.1`, `builtin-modules` `^5.5.0`, `sharp` `^0.35.6`, `@types/node` `^24.19.4`, `@types/jest` `^30.0.0`, `typescript` `~6.0.3`; поднять `engines.node` до `>=22.13.0`. Проверка: `npm ls --depth=0` без ошибок, `npm outdated` не показывает эти пакеты.
- [ ] 2.2 Проверить сборку и тесты на новом наборе: `npm run build && npm test && npm run lint` завершаются с кодом 0 (tsc на TS 6.0.3, esbuild 0.28.2, jest 30.5.2 + ts-jest 29.4.15).
- [ ] 2.3 Smoke-проверить `sharp` 0.35.6: `node -e "require('sharp')"` завершается с кодом 0 (тесты `update-*` остаются ручными и исключены из обычного прогона).

## 3. ESLint-плагин 0.6.0

- [ ] 3.1 Обновить `eslint-plugin-obsidianmd` до `^0.6.0` и установить. Проверка: `npm ls eslint-plugin-obsidianmd` показывает 0.6.0, peer-конфликтов нет.
- [ ] 3.2 Прогнать `npm run lint`; исправить новые ошибки recommended-набора в `src/**` (ID правил в `eslint.config.mjs` менять не требуется). Проверка: `npm run lint` с `--max-warnings 0` завершается с кодом 0; при несоразмерном объёме ошибок зафиксировать откат плагина на 0.3.0 отдельной задачей, не откатывая остальные обновления.
- [ ] 3.3 Убедиться, что правки линта не изменили поведение: `npm run build && npm test` завершаются с кодом 0.

## 4. Мажорные обновления

- [ ] 4.1 Обновить `obsidian` до `^1.16.0`; убедиться, что peer-пакеты установлены (`npm ls @codemirror/view @codemirror/state` — версии 6.43.13 и 6.7.6). Проверка: `npm run build` и `npm run lint` завершаются с кодом 0; если `obsidianmd/no-unsupported-api` указывает на API новее 1.8.7 — принять решение отдельно, `minAppVersion` не менять молча.
- [ ] 4.2 Обновить `@testing-library/jest-dom` до `^8.0.0` и добавить devDependency `@testing-library/dom` `^10.4.2`. Проверка: `npm test` проходит, импорт в `tests/setup.ts` работает, DOM-matchers используются в существующих тестах.
- [ ] 4.3 Обновить `i18next` до `^27.2.11`. Проверка: `npm test` и `npm run build` завершаются с кодом 0 (переводы `en/ru/zh` рендерятся); `npm audit --omit=dev` сообщает 0 уязвимостей, включая закрытие `GHSA-6jcc-5g8w-32mx`.

## 5. Финализация и интеграционная проверка

- [ ] 5.1 Удалить из `overrides` избыточный `glob`, оставить `test-exclude`, выполнить установку. Проверка: `npm ls glob` разрешается в 13.0.6 через `test-exclude`, `npm audit` без новых уязвимостей.
- [ ] 5.2 Проверить, что `npm outdated` показывает только осознанно удерживаемые пакеты: `typescript` (latest 7.x, но `~6.0.3`) и `@types/node` (latest 26.x, но `^24.19.4`). Все прочие пакеты — актуальные.
- [ ] 5.3 Выполнить полную интеграционную проверку: `npm run ci` (build + test + lint + deploy:dev) и `npm audit --omit=dev --audit-level=high` завершаются с кодом 0.
- [ ] 5.4 Убедиться, что `manifest.json` и `versions.json` не изменены (`minAppVersion` остаётся 1.8.7), версия плагина `1.1.0` не менялась. Проверка: `git diff -- manifest.json versions.json package.json` не содержит изменения версий.

## Workflow follow-up

- Закоммитить всю change одним итоговым коммитом после зелёного `npm run ci` (bundled milestone, без дробления по фазам).
- Архивировать change после ревью.
