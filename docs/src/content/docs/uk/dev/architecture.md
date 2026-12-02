---
title: Архітектура
description: Як організований вихідний код Re-Tube.
---

## 🛠️ Стек технологій

| Задача | Інструмент |
| --- | --- |
| Рантайм та пакети | [Bun](https://bun.sh) |
| Мова | TypeScript |
| Збірка userscript | [Vite](https://vite.dev) + [vite-plugin-monkey](https://github.com/lisonge/vite-plugin-monkey) |
| Лінтер і форматування | [Biome](https://biomejs.dev) |
| Unit-тести | [Vitest](https://vitest.dev) + happy-dom |
| E2E-тести | [Playwright](https://playwright.dev) (Chromium та Firefox) |
| Документація | [Astro Starlight](https://starlight.astro.build) |
| Таск-раннер | [just](https://just.systems) |

## 📁 Структура

```
src/
  core/        конфіг, налаштування, пресети, прапорці, рантайм, DOM-хелпери
  ui/          панель налаштувань, палітра команд, вікно підписок
  styles/      тема Fluent та стилі класичного макета
  features/    тека під модулі фіч (контракт для етапу 3)
  main.ts      точка входу
legacy/        однофайловий скрипт v2.9.0 (еталон для тестів)
tests/         unit (Vitest), e2e (Playwright) та live-перевірки
docs/          сайт документації
```

## 🔄 Статус міграції

Усі функції вже працюють напряму з TypeScript-модулів у `src/core/` та `src/ui/` через `src/main.ts`.
Файл `legacy/youtube-classic-plus.user.js` зберігається як еталон v2.9.0 для E2E-тестів, доки фічі не буде рознесено по `src/features/<name>/`.

## ⚙️ Рантайм

1. На етапі `document-start` функція `initFlags()` блокує прапорці експериментів YouTube до того, як YouTube їх прочитає.
2. Налаштування завантажуються з `localStorage` через `loadSettings()` (міграції за `_v`) і застосовують кореневі класи.
3. `MutationObserver` та `ResizeObserver` планують прохід у простої браузера в `src/core/runtime.ts`.
4. Кожен крок обгорнуто в `try/catch`. Помилки та таймінги кроків потрапляють у `collectDiagnostics()` і не зупиняють інші кроки.

## 🎯 Селектори

CSS-селектори YouTube зараз знаходяться поруч зі своїми кроками в `src/core/runtime.ts`, `src/core/config.ts` та `src/ui/`. Винесення їх у `src/core/selectors.ts` зі звітом збігів у діагностиці заплановано в [плані розвитку](../../roadmap/).

## 📌 Правила

- Код, коментарі, назви налаштувань і підказки пишуться англійською. Кирилиця дозволена лише в даних розпізнавання (фрази спаму, підписи кнопок, суфікси лічильників).
- Створюйте DOM через `h()` та `icon()`. YouTube застосовує Trusted Types, тому `innerHTML` не працює. Плагін Biome блокує його використання.
- Зберігайте префікс класів `ytc-` та ключ сховища `ytc:settings:v2`. Їх зміна зламає збережені налаштування користувачів.
