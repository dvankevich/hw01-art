# hw01-art

Вебзастосунок для перегляду творів мистецтва з колекції [Art Institute of Chicago](https://www.artic.edu/).
Дані беруться з публічного [AIC API](https://api.artic.edu/docs/).

## Можливості

- Головна сторінка показує випадковий твір, кнопка «Show another» завантажує інший.
- Пошук за назвою твору. Результати показуються по 4 картки на сторінку з пагінацією.
- Запит і номер сторінки зберігаються в URL (`?q=cat&page=2`), тому працюють кнопки «Назад»/«Вперед» браузера.
- Клік по зображенню картки відкриває модальне вікно з деталями твору.
- Світла й темна тема.

## Стек

- React 19, TypeScript, Vite.
- Tailwind CSS 4.
- Vitest і Testing Library для тестів, Biome для lint.
- `server.js`: production-сервер на Node.js без залежностей.

Браузер не може сам додати заголовок `AIC-User-Agent`, без якого сервери AIC відповідають HTTP 403.
Тому запити до API (`/api/aic/…`) і зображень (`/iiif/…`) йдуть через proxy, який додає цей заголовок:
у розробці це proxy Vite (`vite.config.ts`), у production — `server.js`.

## Розгортання dev-середовища на Ubuntu / Debian

Потрібен Node.js 22.22.2 або новіший у гілці 22, чи 24.15+ (вимоги `vitest` і `jsdom`).
Пакет `nodejs` з apt у Debian і Ubuntu старіший, тому нижче Node.js встановлюється через [nvm](https://github.com/nvm-sh/nvm).

1. Встановіть системні пакети:

   ```bash
   sudo apt update
   sudo apt install -y git curl ca-certificates
   ```

2. Встановіть nvm:

   ```bash
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.42.0/install.sh | bash
   ```

3. Перезапустіть термінал або виконайте `source ~/.bashrc`, щоб з'явилась команда `nvm`.

4. Встановіть Node.js 24 і перевірте версію:

   ```bash
   nvm install 24
   node -v
   ```

5. Клонуйте репозиторій і перейдіть у нього:

   ```bash
   git clone https://github.com/dvankevich/hw01-art.git
   cd hw01-art
   ```

6. Встановіть залежності точно за `package-lock.json`:

   ```bash
   npm ci
   ```

7. Необов'язково: вкажіть контакт для заголовка `AIC-User-Agent`.
   AIC просить вказувати контакт в автоматизованих запитах. Без нього застосунок теж працює.

   ```bash
   cp .env.example .env.local
   ```

   Відкрийте `.env.local` і впишіть значення, наприклад `AIC_CONTACT=you@example.com`.
   Файли `*.local` git ігнорує. Змінна має префікс `AIC_`, а не `VITE_`, тому Vite не додає її в клієнтський код.

8. Запустіть dev-сервер:

   ```bash
   npm run dev
   ```

9. Відкрийте в браузері адресу, яку виведе Vite (за замовчуванням http://localhost:5173).

## Команди

| Команда | Що робить |
| --- | --- |
| `npm run dev` | Dev-сервер Vite з hot reload і proxy до AIC. |
| `npm test` | Усі тести один раз. |
| `npm run test:watch` | Тести в режимі спостереження. |
| `npm run test:coverage` | Тести зі звітом покриття. |
| `npm run lint` | Перевірка коду Biome. |
| `npm run build` | Перевірка типів і production-збірка в `dist/`. |
| `npm start` | Production-сервер (`server.js`) для `dist/`; спершу виконайте `npm run build`. |

## Production-запуск

```bash
npm run build
npm start
```

Сервер слухає порт `3000`; інший порт задає змінна `PORT`, наприклад `PORT=8080 npm start`.
`npm start` читає `AIC_CONTACT` і `PORT` з `.env`, `.env.local`, `.env.production`, `.env.production.local`
(пізніший файл перекриває попередній, змінні оболонки перекривають файли).

## Структура

```text
src/
  api/          запити до AIC API
  components/   React-компоненти (картка, модальне вікно, пошук, пагінація…)
  hooks/        завантаження даних і тема
  utils/        URL-стан, пагінація, форматування
server.js       production-сервер і proxy
start.js        точка входу для npm start
vite.config.ts  налаштування Vite, dev-proxy і Vitest
NOTES.md        промпти, плани й нотатки до кожної функції
```
