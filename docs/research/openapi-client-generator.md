# Генератор TypeScript-клиента из OpenAPI 3.1 для React + Vite

Тикет: [#6](https://github.com/Corwinenin/ai-for-developers-project-386/issues/6). Дата проверки: 2026-12-01.

Контракт: `backend/main.tsp` (шаблон Widget service, TypeSpec + `@typespec/openapi3` 1.18.0, выход `openapi: 3.1.0`). Проверяли файл `backend/tsp-output/server/schema/openapi.yaml`: 6 операций (list, create, read, update через `application/merge-patch+json`, delete с 204, analyze), ответ по умолчанию `Error`. Это шаблонный контракт, а не доменный контракт бронирования.

Frontend: React 19.3.1, Vite 8, TypeScript `~7.0.2` (зафиксирован в `frontend/package-lock.json`), `tsconfig.app.json` без `strict`, с `erasableSyntaxOnly` и `noUnusedLocals`.

## Итог

- **Рекомендация: Orval** (`orval` 8.51.0, клиент `fetch`). Причина: это один пакет без собственного рантайма в выходе и без связки версий генератора и плагинов; выход — обычные типизированные функции на `fetch`. На нашем контракте прошёл все проверки: компилируется под TypeScript 7.0.2, PATCH уходит с `application/merge-patch+json`.
- **Запасной вариант: Kubb** (`kubb` 5.29.2 + `@kubb/plugin-fetch` 6.7.5 + `@kubb/plugin-ts` 6.0.5). Тоже проходит все проверки. Минусы: на 4xx/5xx бросает исключение по умолчанию, тянет свой рантайм в `.kubb/` и требует согласованных версий core и плагинов.
- **Hey API** (`@hey-api/openapi-ts`) — сильный вариант, но стабильная `0.99.0` падает при TypeScript 7.0.2, то есть при нашем pin. Рабочая только prerelease `0.0.0-next-20260930190945`.
- **Не брать**: `swagger-typescript-api` (PATCH уходит как `application/json`), `openapi-typescript-codegen` (устарел, заявлен OpenAPI 3.0, ломает `erasableSyntaxOnly`), `openapi-typescript` + `openapi-fetch` (в режиме maintenance без обновлений, peer-зависимость TypeScript `^5`, падает на TS 7).
- `openapi-generator` (typescript-fetch) не проверен: на машине нет Java, а npm-обёртка запускает JAR, которому нужна Java.

## Кандидаты

| Инструмент (версия на npm) | OpenAPI 3.1 | Клиент | Совместимость с TypeScript 7.0.2 | Статус | Вердикт |
| --- | --- | --- | --- | --- | --- |
| **Orval** `orval` 8.51.0 | Да, по спецификации: «any valid OpenAPI v3 or Swagger v2» ([orval.dev](https://orval.dev/docs)). Проверено на нашем файле | `fetch` (без зависимостей в выходе) | Работает, peer-зависимостей нет (`typedoc`, `prettier` опциональны) | Активен, MIT, Node ≥ 22.18 | **Рекомендован** |
| **Kubb** `kubb` 5.29.2 + `@kubb/plugin-fetch` 6.7.5 | Да: «OpenAPI 2.0, 3.0, 3.1, or 3.2» ([kubb.dev](https://kubb.dev/extensions/kubb-labs/adapter-oas.md)) | `fetch`, рантайм копируется в `.kubb/` | Работает: `plugin-ts` берёт компилятор через peer-зависимость `@typescript/typescript6`, сам TS 7 не трогает | Активен, MIT, Node ≥ 22.22 | Запасной |
| **Hey API** `@hey-api/openapi-ts` 0.99.0 | Да: «supports all valid OpenAPI versions» ([heyapi.dev](https://heyapi.dev/docs/openapi/typescript/configuration)) | `@hey-api/client-fetch` (встроен в генератор, отдельный пакет устарел) | **Падает**: `ts.SyntaxKind` undefined при TS 7.0.2. Prerelease `@next` работает | Активен, MIT, Node ≥ 22.18 | Ждать стабильного релиза с TS 7 |
| openapi-typescript 7.13.0 + openapi-fetch 0.17.0 | Да: «OpenAPI 3.0 & 3.1» ([openapi-ts.dev](https://openapi-ts.dev/introduction)) | `openapi-fetch` (ручная обёртка над fetch, 6 kB) | **Генератор падает** под TS 7 и требует `typescript@^5` (peer) | **Maintenance mode**: «won't be getting any more updates» с 19.09.2026 ([issue #2874](https://github.com/openapi-ts/openapi-typescript/issues/2874)) | Не брать |
| swagger-typescript-api 13.15.0 | Нет в README: «Support for OpenAPI 3.0, 2.0» ([GitHub](https://github.com/acacode/swagger-typescript-api)) | `fetch` или `axios` | Работает | Активен, MIT | Не брать: неверный Content-Type у PATCH |
| openapi-typescript-codegen 0.31.0 | Нет: «Supports OpenAPI specification v2.0 and v3.0» ([npm](https://www.npmjs.com/package/openapi-typescript-codegen)) | `fetch`, `axios`, `xhr` и другие | Ломает `erasableSyntaxOnly` (enum через `namespace`) | **Unmaintained**, рекомендуют мигрировать на `@hey-api/openapi-ts` ([npm](https://www.npmjs.com/package/openapi-typescript-codegen)) | Не брать |
| openapi-generator typescript-fetch (`@openapitools/openapi-generator-cli` 2.44.0) | Частично: в документации помечены как не поддерживаемые `Union`, `anyOf`, `oneOf` и тип `Null` для OAS3 ([docs](https://openapi-generator.tech/docs/generators/typescript-fetch/)) | `fetch` | Не проверено (нужна Java) | Stable, но Java 11+ обязательна ([docs](https://openapi-generator.tech/docs/installation/)) | Не проверен |

Смежный инструмент, не OpenAPI-генератор: `@typespec/http-client-js` 0.16.4 генерирует клиент прямо из TypeSpec ([npm](https://www.npmjs.com/package/@typespec/http-client-js)). В задачу тикета не входил, не проверялся.

## Совместимость с TypeScript 7

TypeScript 7.0 не имеет стабильного программного API: по официальному анонсу, новый API ожидается в 7.1. Для инструментов, которые импортируют компилятор, Microsoft советует держать `@typescript/typescript6` рядом ([devblogs](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0)).

Что это дало на практике:
- Генераторы, которые вызывают `import ts from 'typescript'` напрямую, падают под TS 7: Hey API `0.99.0` (`ts.SyntaxKind` undefined) и openapi-typescript 7.13.0 (`ts.factory` undefined). Hey API знает об этом: [issue #4235](https://github.com/hey-api/hey-api/issues/4235), workaround там — `@next`.
- Kubb берёт компилятор через peer-зависимость `@typescript/typescript6`, поэтому работает при установленном TS 7.
- Orval, swagger-typescript-api и openapi-typescript-codegen генерировались под TS 7 без ошибок.
- Сгенерированный код любого из проверенных генераторов компилируется под TS 7.0.2 (кроме `openapi-typescript-codegen`, см. ниже).

## Как проверяли

- Ветка `research/openapi-client-generator` создана из `origin/main` во временном worktree. Рабочая копия пользователя не менялась.
- Генерация выполнялась в отдельных временных каталогах (вне репозитория). `openapi.yaml` из `origin/main` совпадает с файлом в рабочей копии.
- Для каждого генератора проверено: генерация, компиляция сгенерированного кода и usage-файла (вызовы всех 6 операций, плюс `// @ts-expect-error` на `color: 'green'`, чтобы подтвердить строгую типизацию enum). Конфиг: как в `frontend/tsconfig.app.json`. Отдельный прогон с `strict: true` (для него `erasableSyntaxOnly` выключен, иначе не проходит openapi-typescript-codegen).
- Рантайм: локальный HTTP-сервер Node на порту 3999 отдавал ответы по контракту, usage-файлы бандлились `esbuild` и выполнялись. Записывались Content-Type и тело запроса PATCH, а также поведение при 404.
- Версии: `npm view` в npm registry (2026-11-30). Версии генераторов зафиксированы точно.

### Результаты

| Клиент | Генерация | `tsc` (конфиг frontend) | `tsc` strict | PATCH: Content-Type (рантайм) | 404 `GET /widgets/{id}` |
| --- | --- | --- | --- | --- | --- |
| Orval 8.51.0 | OK | OK | OK | `application/merge-patch+json` | Возвращает `{ data, status }`, не бросает |
| Kubb 5.29.2 + plugin-fetch 6.7.5 | OK | OK | OK | `application/merge-patch+json` | Бросает `ResponseError` (status 404, тело `Error`) |
| Hey API 0.99.0 | **Падает под TS 7.0.2**; под TS 6.0.2 OK | OK (сгенерировано под TS 6) | OK | `application/merge-patch+json` | Возвращает `{ error, response }` |
| Hey API `0.0.0-next-20260930190945` | OK под TS 7.0.2 | OK | OK | `application/merge-patch+json` | Возвращает `{ error }` |
| openapi-typescript 7.13.0 + openapi-fetch 0.17.0 | **Падает под TS 7.0.2**; под TS 5.9.3 OK | OK | OK | В коде openapi-fetch по умолчанию `application/json`; в проверке заголовок задан вручную | Возвращает `{ error, response }` |
| swagger-typescript-api 13.15.0 | OK (файл с `@ts-nocheck`) | OK (через usage-файл) | OK (через usage-файл) | **`application/json`** (ошибка) | Бросает |
| openapi-typescript-codegen 0.31.0 | OK | **Ошибка** TS1294 (`namespace` с `enum`) при `erasableSyntaxOnly`; без него OK | OK при `erasableSyntaxOnly: false` | `application/merge-patch+json` | Бросает `ApiError` |
| openapi-generator typescript-fetch | Не запускался: нет Java | — | — | — | — |

Во всех проверенных клиентах `color: 'green'` отклоняется на уровне типов: директива `@ts-expect-error` сработала везде. Для swagger-typescript-api это касается публичных типов, а не содержимого файла (там `@ts-nocheck`).

### Как выглядит fetch-вызов

Orval (`widgetsUpdate`, сгенерированный файл, сокращено):

```ts
const res = await fetch(getWidgetsUpdateUrl(id), {
  ...options,
  method: 'PATCH',
  headers: getHeaders({ 'Content-Type': 'application/merge-patch+json' }, options?.headers),
  body: JSON.stringify(widgetMergePatchUpdate)
})
```

Вызов из кода:

```ts
import { widgetsList, widgetsUpdate } from './gen/orval/api/widgetService';

const res = await widgetsList();          // { data, status, headers }: union по статусу
if (res.status === 200) res.data.items;   // WidgetList
await widgetsUpdate('1', { color: 'blue' }); // PATCH, merge-patch+json
```

Hey API:

```ts
import { widgetsList, widgetsUpdate } from './gen/hey-api';

const { data, error } = await widgetsList();   // не бросает на 4xx/5xx
await widgetsUpdate({ path: { id: '1' }, body: { color: 'blue' } });
```

Kubb:

```ts
import { widgetsList, widgetsUpdate } from './gen/kubb/clients';

const list = await widgetsList();          // result с полем data; на 4xx/5xx бросает ResponseError
list.data.items;
await widgetsUpdate({ body: { color: 'blue' }, path: { id: '1' } });
```

openapi-fetch:

```ts
const { data, error } = await client.GET('/widgets');
await client.PATCH('/widgets/{id}', {
  params: { path: { id: '1' } },
  headers: { 'Content-Type': 'application/merge-patch+json' },
  body: { color: 'blue' },
});
```

## Нюансы, которые важны при выборе

- **Base URL.** У спеки нет `servers`. Hey API по умолчанию ставит `baseUrl: 'openapi.yaml'`, это неработающее значение, его нужно задать через `client.setConfig`. Orval без опции `baseUrl` генерирует относительные пути (`/widgets`), они совпадают с proxy Vite в dev-режиме (это ожидаемо, но в проверке Vite не запускался). С опцией `baseUrl` выдаёт абсолютные URL (проверено). Kubb принимает `baseURL` в конфиге плагина.
- **Content-Type для PATCH.** Контракт требует `application/merge-patch+json`. Hey API, Orval, Kubb и openapi-typescript-codegen выставляют его по спеке. swagger-typescript-api — нет. openapi-fetch ставит `application/json` по умолчанию, заголовок нужно передавать вручную.
- **Ошибки.** Hey API, Orval и openapi-fetch возвращают ответы с ошибкой как значение: проверять `error` или `status`. Kubb, swagger-typescript-api и openapi-typescript-codegen бросают исключение по умолчанию.
- **Тип `Error`.** Модель `Error` из контракта затеняет глобальный тип `Error` в модулях, где её импортируют. Это касается всех генераторов.
- **Ограничения спецификации.** По документации openapi-generator (typescript-fetch) не поддерживает `oneOf`, `anyOf`, `Union` и тип `Null` для OAS3. Наш шаблонный контракт этого не использует. Доменный контракт бронирования может использовать, его нужно проверить отдельно.
- **Документация и вывод Orval расходятся в деталях.** В примере на docs/guides/fetch показан `res.json()`, а версия 8.51.0 генерирует `res.text()` + `JSON.parse` (проверено на выводе).

## Что дальше (решение за пользователем)

- Выбрать генератор. Рекомендация: Orval. Запасной вариант: Kubb.
- Не подключать ни один генератор во frontend до решения. Hey API в стабильной версии под TypeScript 7.0.2 не запускается.
- Повторить проверку, когда в `backend/main.tsp` появится доменный контракт (бронирование, слоты, 14-дневное окно). Сейчас там шаблон Widget.

## Источники

- openapi-typescript, введение, OpenAPI 3.0/3.1: https://openapi-ts.dev/introduction
- openapi-fetch, документация (OpenAPI 3.0 & 3.1, data/error/response): https://openapi-ts.dev/openapi-fetch/
- openapi-typescript, maintenance mode: https://github.com/openapi-ts/openapi-typescript/issues/2874
- Hey API, начало работы: https://heyapi.dev/docs/openapi/typescript/get-started
- Hey API, конфигурация (все версии OpenAPI): https://heyapi.dev/docs/openapi/typescript/configuration
- Hey API, fetch-клиент: https://heyapi.dev/docs/openapi/typescript/clients/fetch
- Hey API, TypeScript 7 (issue #4235): https://github.com/hey-api/hey-api/issues/4235
- Orval, обзор: https://orval.dev/docs
- Orval, fetch: https://orval.dev/docs/guides/fetch
- Orval, custom client (mutator): https://orval.dev/docs/guides/custom-client
- Orval, репозиторий (Node ≥ 22.18, OpenAPI v3/Swagger v2): https://github.com/orval-labs/orval
- Kubb, OpenAPI-адаптер (2.0, 3.0, 3.1, 3.2): https://kubb.dev/extensions/kubb-labs/adapter-oas.md
- Kubb, плагин fetch: https://kubb.dev/extensions/kubb-labs/plugin-fetch.md
- Kubb, clients 6.0 (общее ядро, требуется Kubb ≥ 5.16): https://kubb.dev/blog/clients-v6.md
- openapi-generator, typescript-fetch: https://openapi-generator.tech/docs/generators/typescript-fetch/
- openapi-generator, установка (Java 11+ для JAR): https://openapi-generator.tech/docs/installation/
- swagger-typescript-api, README (OpenAPI 3.0, 2.0): https://github.com/acacode/swagger-typescript-api
- openapi-typescript-codegen, npm (unmaintained, OpenAPI 2.0/3.0): https://www.npmjs.com/package/openapi-typescript-codegen
- @typespec/http-client-js (npm): https://www.npmjs.com/package/@typespec/http-client-js
- TypeScript 7.0, анонс (нет стабильного API, `@typescript/typescript6`): https://devblogs.microsoft.com/typescript/announcing-typescript-7-0
- Версии, engines и peerDependencies: npm registry (`npm view`) для всех пакетов из таблицы, например https://www.npmjs.com/package/orval, https://www.npmjs.com/package/kubb, https://www.npmjs.com/package/@hey-api/openapi-ts, https://www.npmjs.com/package/openapi-typescript

## Ограничения проверки

- Тесты только на шаблонном контракте Widget. Доменный контракт бронирования не проверялся.
- `openapi-generator` не запускался (нет Java). Вердикт по нему основан на документации.
- Сборка Vite и React Query-генерация не проверялись. Проверено: генерация, `tsc` и рантайм-вызовы.
- Hey API `@next` — prerelease. Стабильного релиза с поддержкой TypeScript 7 на момент проверки нет.
- Проверка на macOS, Node 26.13.1 (через mise), npm 11.20.0.
