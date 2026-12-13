![Cloudhood](https://github.com/cloud-ru-tech/cloudhood/assets/24465747/0a026d8b-be14-4f1f-9be3-d4e6056aea20)

<a href="https://chrome.google.com/webstore/detail/cloudhood/hohljodjndmmaiedadcdmnelgdfnbfgp"><img alt="Chrome Web Store Rating" src="https://img.shields.io/chrome-web-store/rating/hohljodjndmmaiedadcdmnelgdfnbfgp?label=Chrome%20Web%20Store%20Rating"></a>
<a href="https://chrome.google.com/webstore/detail/cloudhood/hohljodjndmmaiedadcdmnelgdfnbfgp"><img alt="Chrome Web Store Users" src="https://img.shields.io/chrome-web-store/users/hohljodjndmmaiedadcdmnelgdfnbfgp?label=Chrome%20Web%20Store%20Users&color=%2325c2a0"></a>
<a href="https://chrome.google.com/webstore/detail/cloudhood/hohljodjndmmaiedadcdmnelgdfnbfgp"><img alt="Chrome Web Store Version" src="https://img.shields.io/chrome-web-store/v/hohljodjndmmaiedadcdmnelgdfnbfgp?label=Chrome%20Web%20Store%20Version"></a>
<a href="https://github.com/cloud-ru-tech/cloudhood/releases"><img alt="GitHub Release Date" src="https://img.shields.io/github/release-date/cloud-ru-tech/cloudhood?label=Release%20Date" /></a>

## 🌐 Язык / Language

- **[Русский](README.ru.md)** (Русская версия)
- **[English](README.md)** (International version)

---

## О Cloudhood

Cloudhood — это мощное браузерное расширение, которое позволяет пользователям управлять HTTP заголовками запросов, которые будут встроены во все веб-запросы. Построено на современных веб-технологиях с использованием архитектуры Feature-Sliced Design.

### Основные возможности

- **Управление заголовками**: Создание, редактирование и управление пользовательскими HTTP заголовками
- **Система профилей**: Организация заголовков в переиспользуемые профили
- **Кроссплатформенность**: Работает в Chrome, Firefox и Safari на macOS
- **Импорт/Экспорт**: Обмен профилями между устройствами и участниками команды
- **Применение в реальном времени**: Заголовки применяются мгновенно к веб-запросам
- **Современный UI**: Чистый, интуитивный интерфейс на React и TypeScript

### Как это работает

Cloudhood сохраняет профили в локальном хранилище браузера. Браузер применяет правила активного профиля к исходящим запросам через API `declarativeNetRequest`.

## 📚 Документация

- **[Карта проекта](PROJECT_MAP.md)** - Подробная карта архитектуры и структуры проекта
- **[Диаграммы архитектуры](ARCHITECTURE_DIAGRAMS.md)** - Визуальные схемы архитектуры и потоков данных
- **[Руководство разработчика](DEVELOPER_GUIDE.md)** - Полное руководство для разработчиков

## 🚀 Быстрый старт

### Предварительные требования

- Node.js >= 20.0.0
- pnpm >= 10.10.0
- Chrome, Firefox или Safari на macOS

### Установка

```bash
# Клонирование репозитория
git clone https://github.com/cloud-ru-tech/cloudhood.git
cd cloudhood

# Установка зависимостей
pnpm install

# Запуск сервера разработки для Chrome
pnpm dev:chrome

# Запуск сервера разработки для Firefox
pnpm dev:firefox
```

### Загрузка расширения

#### Chrome
1. Откройте `chrome://extensions/`
2. Включите "Режим разработчика"
3. Нажмите "Загрузить распакованное расширение"
4. Выберите папку `build/chrome`

#### Firefox
1. Соберите расширение и запустите watcher для разработки:
   ```bash
   pnpm build:firefox
   pnpm dev:firefox
   ```
2. Откройте `about:debugging#/runtime/this-firefox`
3. Нажмите "Загрузить временное дополнение"
4. Выберите файл `build/firefox/manifest.json`

Watcher пересобирает popup при изменении его исходных файлов. Автоматический reload для Firefox сейчас не поддерживается, поэтому после пересборки нажмите "Перезагрузить" для Cloudhood на странице `about:debugging`. Если изменился `src/background.ts`, остановите watcher, выполните `pnpm build:firefox` и снова запустите `pnpm dev:firefox`.

#### Safari на macOS

[Сборка, тестирование, обновления и GitHub Actions](safari/README.ru.md)

**Установка приложения для команды**

1. Откройте `Cloudhood-<версия>.dmg`, перетащите Cloudhood в «Программы» и запустите приложение. Оно содержит расширение для Apple Silicon и Intel. Оставьте приложение в «Программах».
2. Откройте Safari Technology Preview → Settings → Extensions и включите Cloudhood. Для тестовых сборок сначала прочитайте ограничения ниже.
3. Разрешите доступ к нужным сайтам, включая домены API. Задайте URL-фильтр до добавления рабочих заголовков. Без фильтра они действуют на всех разрешённых сайтах.

Локальная сборка `-test.dmg` и образы из PR и GitHub Releases используют тестовую подпись ad hoc. macOS или политика компании может запретить запуск на другом Mac. Для тестирования Safari требует включить функции разработчика в Advanced и выбирать Developer → Allow unsigned extensions после каждого запуска браузера. Для обычной установки используйте сборку с Developer ID и нотариальным заверением Apple.

При переходе с временной версии экспортируйте профили в JSON, отключите временную копию, включите расширение из приложения и импортируйте профили. Две копии используют отдельные хранилища. Файлы профилей могут содержать секреты.

Для кастомных заголовков вроде `cp-front-header` используйте [Safari Technology Preview](https://developer.apple.com/safari/download/) версии [257 или новее](https://webkit.org/blog/18652/release-notes-for-safari-technology-preview-257/). В Safari 27.2 WebKit отклоняет такие имена. Cloudhood покажет их в предупреждении и применит остальные поддерживаемые правила.

**Временная установка без приложения**

1. Выполните `pnpm build:safari` и `pnpm check:safari-build` или скачайте Safari ZIP из GitHub Releases.
2. В дополнительных настройках браузера включите функции для веб-разработчиков. На вкладке Developer выберите **Add Temporary Extension…** и укажите папку `build/safari` или ZIP.
3. Включите Cloudhood и разрешите доступ к нужным сайтам. Если страница обращается к API на другом домене, разрешите доступ и к нему.
4. В профиле сначала задайте URL-фильтр, затем добавьте тестовый заголовок. Проверьте запрос в Network и повторите его на паузе. Без активных фильтров заголовки действуют на всех разрешённых сайтах.

Safari удаляет [временное расширение](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension) через 24 часа или при выходе из браузера. Экспортируйте профиль перед выходом.

**Сборка приложения**

На Mac с Xcode выполните `pnpm build:safari-app`. Команда создаёт `build/Cloudhood.app` и образ DMG. Для проверки выполните `pnpm test:safari-app` на macOS 15.4 или новее с Safari Technology Preview в каталоге «Программы». Тест использует отдельное хранилище WebKit. Инструкция для [подписи и выпуска](safari/README.md).

## 🧪 Тестирование

### Unit тесты

```bash
# Запуск unit тестов
pnpm test:unit

# Запуск с покрытием
pnpm test:unit --coverage
```

### E2E тесты

```bash
# Установка браузеров (только первый раз)
pnpm exec playwright install

# Запуск E2E тестов
pnpm test:e2e

# Запуск в CI режиме
pnpm test:e2e:ci
```

Для E2E тестов всегда импортируйте фикстуры:

```typescript
import { expect, test } from './fixtures';
```

## 🛠️ Разработка

### Команды разработки

```bash
# Разработка для Chrome с hot reload
pnpm dev:chrome

# Watcher для разработки под Firefox
pnpm dev:firefox

# Сборка для Chrome
pnpm build:chromium

# Сборка для Firefox
pnpm build:firefox

# Сборка для всех браузеров
pnpm build

# Линтинг кода
pnpm lint
```

### Архитектура

Проект следует архитектуре **Feature-Sliced Design**:

```
src/
├── app/          # Инициализация приложения
├── pages/        # Страницы (композиция виджетов)
├── widgets/      # UI блоки высокого уровня
├── features/     # Пользовательские функции
├── entities/     # Бизнес-сущности
└── shared/       # Общие ресурсы
```

### Технологический стек

- **Frontend**: React 18 + TypeScript
- **Управление состоянием**: Effector
- **UI библиотека**: @cloud-ru/ds-* (дизайн-система Cloud.ru)
- **Сборщик**: Vite
- **Тестирование**: Vitest + Playwright
- **Архитектура**: Feature-Sliced Design

## 📦 Сборка расширений

### Chrome Extension

```bash
pnpm build:chromium
```

Расширение будет собрано в директории `build/chrome`.

### Firefox Extension

```bash
pnpm build:firefox
```

Расширение будет собрано в директории `build/firefox`.

### Архив исходного кода Firefox

```bash
npm run build:firefox-sources
```

Создает ZIP архив с исходным кодом, необходимым для подачи в Firefox Add-ons. Mozilla требует предоставления исходного кода для расширений, использующих инструменты сборки или минификацию.

## 🚀 Релизы

Запустите workflow `Release` из ветки `main`, чтобы опубликовать синхронный релиз. Workflow:

1. Определяет следующую общую версию по коммитам после последнего тега `v*`
2. Применяет одинаковую версию к `package.json` и манифестам трёх браузеров
3. Собирает расширения для Chrome, Firefox и Safari
4. Создает ZIP архивы для трёх браузеров
5. Создает архив исходного кода для подачи в Firefox Add-ons
6. Создаёт GitHub Release со всеми ZIP-архивами и списком коммитов
7. Публикует в Chrome Web Store и Firefox Add-ons (с исходным кодом)
8. Параллельно с публикацией в магазинах собирает приложение для macOS из опубликованного Safari ZIP и прикрепляет к релизу проверенный DMG. Ошибка сборки DMG не блокирует магазины

См. [настройку релизов](RELEASE_SETUP.ru.md) для подробностей автоматизации.

## 🤝 Контрибьюция

### Процесс разработки

1. Создайте feature branch от `main`
2. Внесите изменения следуя архитектуре FSD
3. Добавьте тесты для новой функциональности
4. Запустите `pnpm lint` и исправьте ошибки
5. Запустите `pnpm test:unit && pnpm test:e2e`
6. Создайте Pull Request

### Стандарты кода

- Используйте TypeScript строго
- Следуйте архитектуре Feature-Sliced Design
- Добавляйте комментарии к сложной логике
- Используйте Effector для управления состоянием
- Пишите тесты для новой функциональности

### Коммиты

Используйте conventional commits:

```
feat: добавить функциональность экспорта профилей
fix: исправить ошибку сохранения заголовков
docs: обновить документацию
test: добавить тесты для утилит
```

## 🔗 Ссылки

- **Chrome Web Store**: [Установить Cloudhood](https://chrome.google.com/webstore/detail/cloudhood/hohljodjndmmaiedadcdmnelgdfnbfgp)
- **Firefox Add-ons**: [Установить Cloudhood](https://addons.mozilla.org/en-US/firefox/addon/cloudhood/)
- **GitHub Releases**: [Последние релизы](https://github.com/cloud-ru-tech/cloudhood/releases)
- **Privacy Policy**: [Cloudhood Privacy Policy](PRIVACY_POLICY.md)

## 📄 Лицензия

[Apache License 2.0](LICENSE)

---

## 🏢 О Cloud.ru

Cloudhood разработан командой [Cloud.ru](https://cloud.ru/) — ведущего российского облачного провайдера, предлагающего комплексные облачные решения и сервисы.

**Сделано с ❤️ командой Cloud.ru**
