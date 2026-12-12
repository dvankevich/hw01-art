# Notes

## Feature 1

### Prompt

```text
feature 1
Створи сторінку-каталог з картками картин.
Дані бери з   Art Institute of Chicago  API  https://api.artic.edu/api/v1/artworks
Документація API: https://api.artic.edu/docs/
Стек: Vite + React і Tailwind CSS
Готово, коли на сторінці: 
відображені картки 3 - 15(в залежності від розміру екрану) на яких є  зображення, Назва, Художник, Дата і тип твору, індикатор завантаження, повідомлення про помилку.  Поки дані завантажуються, видно індикатор.  Якщо запит не вдався, з'являється повідомлення про помилку.
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 1» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.
```

### Plan changes

- Брати документацію API з файлу `openapi.json`, а не з https://api.artic.edu/docs/.
- Додати до запитів заголовок `AIC-User-Agent` з назвою проєкту і контактним email.
- Після затвердження плану: замінити oxlint на `@biomejs/biome` як linter.
- Після затвердження плану: додати proxy у Vite dev server для запитів до API.

### Plan

#### Feature 1: каталог картин з Art Institute of Chicago API

##### Context

Репозиторій `hw01-art` зараз містить лише `README.md` і `NOTES.md`. Потрібна сторінка-каталог із картками картин. Дані приходять з `https://api.artic.edu/api/v1/artworks`. Стек: Vite + React + TypeScript + Tailwind CSS. Сторінка показує 3–15 карток. Кількість карток залежить від ширини екрану. Сторінка також показує індикатор завантаження і повідомлення про помилку.

Рішення з відповідей на питання:
- Застосунок визначає ліміт запиту за шириною екрану. Якщо ширина переходить межу breakpoint, застосунок робить новий запит.
- Текст інтерфейсу англійською.
- TypeScript.
- Проєкт у корені репозиторію.

##### Кроки

1. Додати в `NOTES.md` розділ `## Feature 1` з підрозділами `### Prompt`, `### Plan changes`, `### Plan`.
   - Prompt: промпт без змін.
   - Plan changes: «None» або перелік змін українською.
   - Plan: цей план. Кожен заголовок на 3 рівні нижчий (`#` → `####`, `##` → `#####`).
2. Створити шаблон Vite `react-ts` у scratchpad (`npm create vite@latest <tmp> -- --template react-ts`). Скопіювати файли в корінь репозиторію. Не копіювати `README.md` шаблону, щоб не перезаписати наш `README.md`.
3. Виконати `npm install`. Додати Tailwind CSS v4: `npm install -D tailwindcss @tailwindcss/vite`. Перевірити встановлені версії в `package-lock.json`.
4. Налаштувати Tailwind: плагін `tailwindcss()` у `vite.config.ts`, `@import "tailwindcss";` у `src/index.css`. Видалити демо-код шаблону (`App.css`, лічильник, логотипи в `src/assets`).
5. Написати код:
   - `src/api/artworks.ts`: тип `Artwork`, функція `fetchArtworks(limit, signal)`.
     - URL: `https://api.artic.edu/api/v1/artworks?limit=N&fields=id,title,artist_display,date_display,artwork_type_title,image_id`. Параметри `limit`, `fields` і назви полів є в `openapi.json`.
     - Заголовок запиту: `AIC-User-Agent: hw01-art (<contact>)`. Код бере значення `<contact>` зі змінної `VITE_AIC_CONTACT` (`import.meta.env`). Якщо змінна порожня, код надсилає `AIC-User-Agent: hw01-art`.
     - Додати `.env.example` з рядком `VITE_AIC_CONTACT=` без значення. `.env.local` вже ігнорує `.gitignore` шаблону Vite (`*.local`).
     - URL зображення: `{config.iiif_url}/{image_id}/full/843,/0/default.jpg`. Базу `iiif_url` брати з відповіді API.
     - Якщо `response.ok` false, кидати `Error` зі статусом HTTP і полем `detail` з відповіді (схема `Error` в `openapi.json`: `status`, `error`, `detail`).
   - `src/hooks/useCardLimit.ts`: `matchMedia` на breakpoints Tailwind. Ліміт = колонки × 3 ряди:
     - < 640px: 1 колонка → 3 картки;
     - ≥ 640px (`sm`): 2 → 6;
     - ≥ 1024px (`lg`): 3 → 9;
     - ≥ 1280px (`xl`): 4 → 12;
     - ≥ 1536px (`2xl`): 5 → 15.
   - `src/hooks/useArtworks.ts`: стан `loading | error | success`. `AbortController` скасовує попередній запит, коли ліміт змінюється.
   - `src/components/ArtworkCard.tsx`: зображення (`loading="lazy"`, `alt` = назва), Title, Artist, Date, Type. Якщо `image_id` null, показати сірий блок «No image».
   - `src/components/Loader.tsx`: спінер із текстом «Loading artworks…» і `role="status"`.
   - `src/components/ErrorMessage.tsx`: текст «Failed to load artworks» і причина, `role="alert"`.
   - `src/App.tsx`: заголовок сторінки, сітка `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5`.
6. Оновити `<title>` в `index.html`.
7. Ваш крок: створіть `.env.local` з рядком `VITE_AIC_CONTACT=<ваш email>`. Якщо ви пропустите цей крок, застосунок працює, але заголовок не містить email.

##### Verification

1. `npm run build` і `npm run lint` без помилок.
2. `npm run dev`. Відкрити сторінку в Chrome через claude-in-chrome.
3. Перевірити картки: на кожній є зображення, назва, художник, дата, тип.
4. Змінити ширину вікна (`resize_window`) на 375, 800, 1100, 1300, 1600 px. Очікую 3, 6, 9, 12, 15 карток.
5. Індикатор: через `javascript_tool` підмінити `window.fetch` на версію із затримкою 3 s. Змінити ширину через breakpoint. Зробити скриншот індикатора.
6. Помилка: через `javascript_tool` підмінити `window.fetch` на версію, яка відхиляє запит. Змінити ширину через breakpoint. Зробити скриншот повідомлення про помилку.
7. Прочитати консоль (`read_console_messages`). Навести всі помилки.
8. У звіті: що перевірив, що побачив, чого не перевірив.

##### Ризики і рішення

- `curl` до `api.artic.edu` отримав сторінку Cloudflare challenge. Якщо Cloudflare блокує запит з браузера, я зупинюся і повідомлю вас.
- `openapi.json` не описує формат URL IIIF і поле `config.iiif_url`. Ці дані я беру з моїх знань про API. Я перевірю їх у браузері на кроці 3.
- Email для `AIC-User-Agent` ви вписуєте самі в `.env.local`. Мій privacy-плагін не дозволяє мені записати ваш email у файли. Змінні `VITE_*` Vite вбудовує в JS bundle, тому email буде видно в зібраному коді сторінки.
- `AIC-User-Agent` — нестандартний заголовок, тому браузер надсилає CORS preflight (OPTIONS). Якщо сервер відхиляє preflight, я повідомлю вас.
- `openapi.json` лежить у корені як untracked файл. Я не змінюю його.
- Тести не додаю: у проєкті немає тестового фреймворку, а завдання його не вимагає.
- Commit не роблю, поки ви не попросите.

### Code review

`/code-review` знайшов 5 проблем: 4 важливі (important) і 1 дрібну (nit).

1. `src/api/artworks.ts:2` (important): запити до `/api/aic` і `/iiif` обслуговує лише proxy у Vite (`npm run dev`, `npm run preview`). Після розгортання `dist/` на статичному хостингу сторінка показує лише помилку. Рішення: не прийнято. Потрібно вибрати хостинг і налаштувати там proxy.
2. `src/hooks/useArtworks.ts:17` (important): `.then` не перевіряє `controller.signal.aborted`, тому застаріла відповідь може замінити новий стан. Рішення: виправити.
3. `src/api/artworks.ts:58` (important): від `config.iiif_url` код брав лише шлях і відкидав хост. Якщо значення відносне або некоректне, `new URL()` кидав помилку, і каталог не показував карток. Рішення: виправити.
4. `src/hooks/useCardLimit.ts:7` (important): breakpoints у JS були в px, а в Tailwind 4 вони в rem. Якщо користувач змінить розмір шрифту браузера, кількість карток не збігається з кількістю колонок. Рішення: виправити.
5. `vite.config.ts:10` (nit): змінна з email має префікс `VITE_`. Якщо клієнтський код звернеться до неї, email потрапить у JS bundle. Рішення: не прийнято. Перейменування потребує зміни в `.env.local`.

### After review

- Виправити пункти 2, 3 і 4 з Code review.
  - Пункт 2: `.then` у `useArtworks.ts` виходить, якщо запит скасовано.
  - Пункт 3: нова функція `getIiifBase` у `artworks.ts`. Порожнє або некоректне значення дає `/iiif/2`, інший хост дає повний URL.
  - Пункт 4: breakpoints у `useCardLimit.ts` тепер `40rem`, `64rem`, `80rem`, `96rem`.

### Browser check

Браузер: Chrome через claude-in-chrome. Кліків і введення тексту не було. Дії: відкриття або перезавантаження сторінки, зміна розміру вікна, JavaScript у сторінці.

- До proxy. Відкрив `http://localhost:5173` → повідомлення «Failed to load artworks / Failed to fetch», 0 карток.
- До proxy. Перезавантажив сторінку і прочитав мережеві запити → `OPTIONS` до `api.artic.edu` повертає 403. Інструмент не показав помилок у консолі.
- До proxy. Виконав у сторінці `fetch` до API без заголовка `AIC-User-Agent` і з ним → обидва запити дали «Failed to fetch».
- До proxy. Підмінив `fetch` на тестові дані і змінив розмір вікна на 375 px → viewport лишився 1920 px, 15 карток. `resize_window` не змінює viewport.
- До proxy. Відкрив сторінку в `iframe` з тестовими даними, ширини 375 / 800 / 1100 / 1300 / 1600 px → 3 / 6 / 9 / 12 / 15 карток, 1 / 2 / 3 / 4 / 5 колонок.
- До proxy. Тестова відповідь із затримкою 4 s → «Loading artworks…», 0 карток, потім 9 карток.
- До proxy. Тестова помилка мережі → «Failed to load artworks — TypeError: Failed to fetch (mock)».
- До proxy. Тестова відповідь HTTP 500 з `detail` → «Failed to load artworks — HTTP 500: Mock detail».
- Proxy лише для API. Перезавантажив сторінку → 15 карток зі справжніми даними, але 15 запитів зображень IIIF дали `net::ERR_BLOCKED_BY_ORB`.
- Proxy для API і `/iiif`. Перезавантажив сторінку → 15 карток, 15 з 15 зображень завантажилися, 0 помилок у консолі. Один запит `/api/aic` скасовано (`ERR_ABORTED`) через `StrictMode`.
- Proxy для API і `/iiif`. Виміряв блок зображення → `aspect-ratio: 4 / 3`, але висота 714 px при ширині 332 px. Зображення різної висоти.
- Proxy для API і `/iiif`. Справжні дані в `iframe`, ширини 375 / 800 / 1100 / 1300 / 1600 px → 3 / 6 / 9 / 12 / 15 карток, 1 / 2 / 3 / 4 / 5 колонок.
- Proxy для API і `/iiif`. Справжні дані, затримка `fetch` 4 s → «Loading artworks…», 0 карток, потім 9 карток.
- Proxy для API і `/iiif`. Імітація помилки мережі → «Failed to load artworks — Failed to fetch (simulated)».
- Після `overflow-hidden`. Перезавантажив сторінку → у всіх 15 блоків зображень пропорція 1.333, 15 з 15 зображень завантажилися, 0 помилок у консолі.
- Після виправлень з рев'ю. Перезавантажив сторінку (її віддав інший процес Vite, PID 16580) → 15 карток, 15 з 15 зображень. Тест ширин в `iframe` з перевіркою кожні 300 ms показав розбіжності між кількістю карток і колонок.
- Після виправлень з рев'ю, мій сервер. Перезавантажив сторінку. `iframe`, ширини 375 / 639 / 640 / 1023 / 1024 / 1279 / 1280 / 1535 / 1536 px, очікування 2.5 s → карток щоразу колонки × 3, від 3 до 15. 0 помилок у консолі.

## Feature 1 refactoring

### Code review

`/code-review` знайшов 6 важливих (important) проблем.

1. `.env.example:1`: після перейменування `VITE_AIC_CONTACT` на `AIC_CONTACT` старого імені ніхто не читає, і код про це не попереджає. `NOTES.md:57-58` і `NOTES.md:73` досі згадують `VITE_AIC_CONTACT`. Рішення: не включено в запит на виправлення. Ці рядки є в підрозділі «Plan», який не можна змінювати.
2. `server.js:56`: `AbortSignal.timeout` на 15 s обривав і передачу тіла відповіді, а не лише очікування заголовків. Рішення: виправити.
3. `server.js:71`: коли клієнт закривав з'єднання, запит до AIC не скасовувався. Рішення: виправити.
4. `server.js:120`: `createReadStream(...).pipe(res)` не мав обробника `error`. Помилка читання файлу завершувала весь процес Node. Рішення: виправити.
5. `package.json:11`: `npm start` читав лише `.env.local`, а Vite читає також `.env`, `.env.production` і `.env.production.local`. Рішення: виправити.
6. `server.js:19`: якщо `AIC_CONTACT` містить символи поза Latin-1, `fetch()` кидав помилку, і кожен запит через proxy давав 502. Vite proxy мав ту саму проблему. Рішення: виправити.

### After review

- Виправити timeout: 15 s тепер діють лише до отримання заголовків відповіді.
- Виправити скасування запиту: `AbortController` скасовує запит до AIC, коли клієнт закриває з'єднання.
- Виправити помилку читання файлу: статичні файли тепер передає `stream.pipeline`, помилка обриває лише цей запит.
- Виправити `.env`: `npm start` читає `.env`, `.env.local`, `.env.production`, `.env.production.local`.
- Виправити перевірку `AIC_CONTACT`: якщо є символи поза друкованим ASCII, сервер пише попередження і надсилає лише `hw01-art`. Перевірка є в `server.js` і `vite.config.ts`.

### Browser check

- Production-сервер (`npm start`, порт 3100). Відкрив і перезавантажив `http://localhost:3100` → 15 карток, 15 з 15 зображень завантажилися, `/api/aic` дав 200, 0 помилок у консолі.

## Feature 2

### Prompt

```text
feature 2. Пошук
Додай над каталогом поле пошуку за назвою в ресурсі artworks.
використай GET /artworks/search для пошуку
Коли нічого не знайдено, сторінка показує повідомлення про це.
Готово, коли на сторінці відображаються результати пошуку або повідомлення про відсутність результатів. 
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 2» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.
```

### Plan changes

None

### Plan

#### Feature 2: пошук картин за назвою

##### Context

Каталог (Feature 1) показує 3–15 карток з `GET /artworks`. Потрібне поле пошуку над каталогом. Пошук іде за назвою через `GET /artworks/search`. Якщо API не знаходить картин, сторінка показує повідомлення про це.

Рішення з відповідей на питання:
- Пошук лише за назвою: параметр `query[match][title]=<текст>` (Elasticsearch syntax, параметр `query` в `openapi.json`).
- Пошук починається після submit: кнопка «Search» або Enter.
- Кількість результатів: той самий ліміт 3–15 з `useCardLimit`. Якщо поле порожнє, сторінка показує звичайний каталог.
- Текст інтерфейсу англійською, як у Feature 1.

##### Кроки

1. Додати в `NOTES.md` розділ `## Feature 2` з підрозділами `### Prompt`, `### Plan changes`, `### Plan`.
   - Prompt: промпт без змін.
   - Plan changes: «None» або перелік змін українською.
   - Plan: цей план. Кожен заголовок на 3 рівні нижчий (`#` → `####`, `##` → `#####`).
2. `src/api/artworks.ts`:
   - Нова функція `searchArtworks(title, limit, signal)`. URL: `/api/aic/artworks/search` з параметрами `query[match][title]`, `limit`, `fields` (ті самі `FIELDS`). URL будує `URLSearchParams`.
   - Винести в спільну функцію перевірку `response.ok`, розбір `ApiError` і побудову `imageUrl` (зараз вони в `fetchArtworks`). `fetchArtworks` використовує спільну функцію, поведінка не змінюється.
   - Proxy змінювати не треба: `/api/aic/*` у `vite.config.ts` і `server.js` вже пересилає будь-який шлях під `/api/v1/`.
3. `src/hooks/useArtworks.ts`: сигнатура `useArtworks(limit, query)`. Якщо `query.trim()` порожній, hook викликає `fetchArtworks`. Інакше hook викликає `searchArtworks`. `query` додати в залежності `useEffect`.
4. Новий `src/components/SearchForm.tsx`: `<form role="search">`, `<input type="search">` з `aria-label="Search by title"` і placeholder «Search by title…», кнопка «Search». На submit форма передає `trim()` тексту в `onSearch`.
5. Новий `src/components/EmptyMessage.tsx`: текст «No artworks found for "<query>".» з `role="status"`.
6. `src/App.tsx`: стан `query`. `SearchForm` над каталогом у `<main>`. Якщо статус `success` і масив порожній, показати `EmptyMessage`. Інакше сітка карток як зараз.

Тести не додаю: у проєкті немає тестового фреймворку. Commit не роблю, поки ви не попросите.

##### Ризики

- `openapi.json` не описує параметри `fields` і `limit` для `/artworks/search`, а схема `SearchResult` не має полів `artist_display`, `date_display`, `image_id`. Я знаю, що API приймає `fields` і `limit` для search. Я перевірю відповідь у браузері. Якщо API ігнорує `fields`, я зупинюся і повідомлю вас.
- `ErrorMessage` показує «Failed to load artworks» і для помилки пошуку. Я не змінюю цей текст.

##### Verification

1. `npm run build` і `npm run lint` без помилок.
2. `npm run dev`. Відкрити сторінку в Chrome через claude-in-chrome.
3. Ввести «cat» і натиснути «Search». Очікую: картки з «cat» у назві, на кожній зображення, назва, художник, дата, тип. Перевірити мережевий запит до `/api/aic/artworks/search`.
4. Ввести текст без збігів (наприклад «zzxqvwk») і натиснути Enter. Очікую: «No artworks found for "zzxqvwk".», 0 карток.
5. Очистити поле і натиснути «Search». Очікую: звичайний каталог.
6. Під час пошуку: індикатор завантаження (підміна `fetch` із затримкою) і помилка (підміна `fetch`, яка відхиляє запит).
7. Прочитати консоль (`read_console_messages`). Навести всі помилки.
8. У звіті: що перевірив, що побачив, чого не перевірив. Додати розділ «Browser check» у `NOTES.md` для Feature 2.

### Code review

`/code-review` знайшов 1 важливу (important) проблему.

1. `src/App.tsx:24`: якщо пошук дав помилку, повторний submit з тим самим текстом не робив нового запиту. `setQuery` отримував той самий рядок, React не оновлював стан, і `useEffect` у `useArtworks.ts` не запускався. Рішення: виправити.

### After review

- Виправити пункт 1 з Code review. `App.tsx` тепер зберігає `{ query, id }`, кожен submit збільшує `id`. Hook `useArtworks` бере об'єкт `search` у залежності `useEffect`, тому кожен submit робить новий запит.
- Показувати заглушку, якщо зображення немає. Заглушка «No image» вже була для `image_id: null`. Тепер `ArtworkCard` показує заглушку і тоді, коли зображення не завантажилося (`onError`, наприклад HTTP 404).

### Browser check

Браузер: Chrome через claude-in-chrome, `npm run dev`, `http://localhost:5173`, ширина viewport 1568 px. Дії: кліки, введення тексту, Enter, перезавантаження сторінки, JavaScript у сторінці.

- Відкрив сторінку → поле «Search by title…» і кнопка «Search» над каталогом, 15 карток каталогу.
- Клік у поле, ввів «cat», клік на «Search» → 15 карток, у всіх 15 назвах є «cat», 15 з 15 зображень завантажилися, поля художник, дата, тип заповнені.
- Потрійний клік у поле, ввів «zzxqvwk», Enter → «No artworks found for "zzxqvwk".», 0 карток, запит `/api/aic/artworks/search?query[match][title]=zzxqvwk&limit=15&fields=...` дав 200.
- Потрійний клік у поле, Delete, Enter → запит `/api/aic/artworks?limit=15&...` дав 200, 15 карток каталогу.
- JavaScript у сторінці: затримка `fetch` для search 4 s, submit «water» → «Loading artworks…» і 0 карток, потім 15 карток, перша «Water Lilies».
- JavaScript у сторінці: імітація помилки мережі для search, submit «tree» → «Failed to load artworks — Failed to fetch (simulated)».
- Перезавантажив сторінку, JavaScript у сторінці: submit «cat», потім «zzxqvwk» → 15 карток, потім «No artworks found for "zzxqvwk".», у консолі 0 помилок і 0 попереджень.
- Після виправлень. Перезавантажив сторінку, JavaScript у сторінці: перший запит search дає помилку мережі, submit «tree» → повідомлення про помилку, 0 карток.
- Після виправлень. JavaScript у сторінці: повторний submit «tree» без зміни тексту → другий запит, 15 карток, повідомлення про помилку зникло.
- Після виправлень. JavaScript у сторінці: у відповіді для «cat» картка 1 має неіснуючий `image_id`, картка 2 має `image_id: null`, submit «cat» → запит `/iiif/2/does-not-exist-0000/...` дав 404, картки 1 і 2 показують «No image», 13 інших зображень завантажилися, 0 зламаних зображень.
- Після виправлень. Прочитав консоль → 0 помилок, інструмент не показав повідомлення браузера про 404 зображення.

## Feature 3

### Prompt

```text
feature 3 Світла і темна тема
Додай перемикач світлої і темної теми.
Вибрана тема зберігається після перезавантаження сторінки.
Готово, коли на сторінці є перемикач світлої і темної теми. Вибрана тема лишається після перезавантаження.
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 3» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.
```

### Plan changes

None

### Plan

#### Feature 3: світла і темна тема

##### Context

Каталог (Feature 1, 2) має лише світлу тему. Потрібен перемикач світлої і темної теми. Сторінка зберігає вибрану тему після перезавантаження.

Рішення з відповідей на питання:
- Якщо в `localStorage` немає вибору, сторінка бере тему ОС (`prefers-color-scheme`).
- Перемикач має 2 стани: Light і Dark. Одна кнопка з іконкою сонця або місяця.
- Перемикач стоїть у header праворуч, навпроти заголовка «Artworks».
- Текст інтерфейсу англійською, як у Feature 1 і 2.

##### Кроки

1. Додати в `NOTES.md` розділ `## Feature 3` з підрозділами `### Prompt`, `### Plan changes`, `### Plan`.
   - Prompt: промпт без змін.
   - Plan changes: «None» або перелік змін українською.
   - Plan: цей план. Кожен заголовок на 3 рівні нижчий (`#` → `####`, `##` → `#####`).
2. `src/index.css`: додати `@custom-variant dark (&:where(.dark, .dark *));`. Tailwind v4 тоді вмикає варіант `dark:` за класом `.dark` на `<html>`, а не за медіазапитом.
3. `index.html`: inline `<script>` у `<head>` до завантаження React.
   - Скрипт читає `localStorage.getItem('theme')`. Якщо значення `'dark'` або `'light'`, скрипт бере його. Інакше скрипт бере `matchMedia('(prefers-color-scheme: dark)')`.
   - Скрипт ставить клас `dark` на `<html>` і `style.colorScheme`.
   - Мета: сторінка не блимає світлою темою перед темною.
   - `try/catch` навколо `localStorage`: якщо браузер блокує сховище, сторінка бере тему ОС.
4. Новий `src/hooks/useTheme.ts`:
   - Початковий стан: `document.documentElement.classList.contains('dark')` (значення від скрипта з кроку 3).
   - `toggleTheme()`: змінює клас `dark` і `colorScheme` на `<html>`, записує `'light'` або `'dark'` у `localStorage` (ключ `theme`, `try/catch`).
5. Новий `src/components/ThemeToggle.tsx`: `<button type="button">` з inline SVG (сонце в темній темі, місяць у світлій), `aria-label` «Switch to dark theme» / «Switch to light theme», `title` з тим самим текстом.
6. Додати класи `dark:` до наявних компонентів. Палітра stone: фон `dark:bg-stone-900`, картки і header `dark:bg-stone-800`, рамки `dark:border-stone-700`, текст `dark:text-stone-100` / `dark:text-stone-300` / `dark:text-stone-400`.
   - `src/App.tsx`: фон сторінки, header, заголовок; header стає `flex justify-between` з `ThemeToggle` праворуч.
   - `src/components/ArtworkCard.tsx`, `SearchForm.tsx`, `Loader.tsx`, `ErrorMessage.tsx` (`dark:bg-red-950`, `dark:text-red-200`, `dark:border-red-900`), `EmptyMessage.tsx`.

Нових залежностей немає. Тести не додаю: у проєкті немає тестового фреймворку. Commit не роблю, поки ви не попросите.

##### Ризики

- Якщо користувач ще не вибрав тему, а потім змінює тему ОС під час роботи сторінки, сторінка не реагує до перезавантаження. Я вважаю це прийнятним для 2 станів.
- Biome може перевіряти `index.html`. Якщо lint дасть помилку на inline-скрипт, я повідомлю вас і не вимикатиму правило.

##### Verification

1. `npm run build` і `npm run lint` без помилок.
2. `npm run dev`. Відкрити сторінку в Chrome через claude-in-chrome.
3. Перевірити: кнопка перемикача є в header праворуч.
4. Клік на перемикач → темна тема (фон, header, картки, поле пошуку). Перевірити `localStorage.theme === 'dark'` і клас `dark` на `<html>`.
5. Перезавантажити сторінку → темна тема лишилася.
6. Клік на перемикач → світла тема. Перезавантажити → світла тема лишилася.
7. Видалити `localStorage.theme`, перезавантажити → тема відповідає `prefers-color-scheme` браузера.
8. Подивитися стан помилки і «No artworks found» у темній темі (підміна `fetch`, пошук «zzxqvwk»).
9. Прочитати консоль (`read_console_messages`). Навести всі помилки.
10. У звіті: що перевірив, що побачив, чого не перевірив. Додати розділ «Browser check» у `NOTES.md` для Feature 3.

### Code review

`/code-review` не знайшов проблем (0 знахідок). Рішень щодо знахідок немає.

### After review

None

### Browser check

Браузер: Chrome через claude-in-chrome, `npm run dev`, `http://localhost:5173`, ширина viewport 1565 px. Тема ОС у браузері: темна (`prefers-color-scheme: dark`). Дії: кліки, введення тексту, Enter, перезавантаження сторінки, JavaScript у сторінці.

- Відкрив сторінку без `localStorage.theme` → темна тема (тема ОС), клас `dark` на `<html>`, кнопка з іконкою сонця в header праворуч, 15 карток.
- Клік на перемикач → світла тема, `localStorage.theme = "light"`, `colorScheme = "light"`, `aria-label` «Switch to dark theme», іконка місяця.
- Перезавантажив сторінку → світла тема лишилася, хоча тема ОС темна.
- Клік на перемикач → темна тема, `localStorage.theme = "dark"`. Перезавантажив → темна тема лишилася, `aria-label` «Switch to light theme».
- Темна тема, ввів «zzxqvwk», Enter → «No artworks found for "zzxqvwk".» читається на темному фоні.
- Темна тема, JavaScript у сторінці: помилка мережі для search, submit «tree» → темно-червоний блок «Failed to load artworks — Failed to fetch (simulated)».
- Видалив `localStorage.theme`, перезавантажив, клік на перемикач → збережено `"light"`. Отже, після перезавантаження сторінка була темною, як тема ОС.
- Прочитав консоль після 2 перезавантажень → 0 помилок, 0 попереджень. Є лише повідомлення Vite (`[vite] connected.`) і React DevTools (INFO).
- Після перевірки видалив `localStorage.theme`.

Не перевірив:
- Світла тема ОС без збереженого вибору: я не можу змінити `prefers-color-scheme` у браузері через claude-in-chrome.
- Блимання світлої теми перед темною: скриншот не показує перший кадр.
- Заблокований `localStorage` (гілка `try/catch`).
- Production-збірка через `npm start`.
