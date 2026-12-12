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

## Feature 4

### Prompt

````text
feature 4 Деталі картки

## Що зробити

1. Картка твору (у списку/сітці)
   - Показує мініатюру, назву (`title`), автора (`artist_title`) і дату (`date_display`).
   - Усе картка бере зі списку `GET /artworks`. Для економії трафіку запитуй лише потрібні поля через параметр `fields`.
   - Картка клікабельна: працює і мишею, і з клавіатури (Tab, Enter/Space), має `role="button"` та видимий focus.

2. Модальне вікно (відкривається кліком на картку)
   - Додаткові дані завантаж через `GET /artworks/{id}`, поки йде запит, показуй індикатор завантаження.
   - Покажи такі дані, якщо вони є:
     - велике зображення (на основі `image_id`, див. примітку нижче) з `alt` з `thumbnail.alt_text` або з назви;
     - назва (`title`);
     - автор (`artist_display`);
     - дата створення (`date_display`);
     - місце походження (`place_of_origin`);
     - матеріал і техніка (`medium_display`);
     - розміри (`dimensions`);
     - опис (`description` або `short_description`);
     - надходження до колекції (`credit_line`);
     - розташування в музеї (`gallery_title`) і чи твір зараз експонується (`is_on_view`);
     - тип твору (`artwork_type_title`) і відділ (`department_title`).
   - Примітка про зображення: API повертає лише `image_id`. URL будуємо за IIIF:
     `https://www.artic.edu/iiif/2/{image_id}/full/843,/0/default.jpg`.
     Якщо `image_id` немає, покажи нейтральний placeholder, а не зламану картинку.
   - Поле `description` приходить з HTML-розміткою. Не вставляй її як є: або очисти від тегів, або санітизуй перед рендером.

3. Закриття модального вікна
   - кнопка «Закрити» у вікні;
   - клавіша `Esc`;
   - клік поза вікном (на затемнений фон). Клік усередині вікна його не закриває.
   - Додатково: під час відкритого вікна блокуй прокручування сторінки, переведи фокус у вікно, а після закриття поверни його на картку. Додай `role="dialog"` і `aria-modal="true"`.

4. Порожні значення
   - У вікні ніколи не з'являються `undefined`, `null`, `[object Object]` та порожні поля.
   - Якщо значення відсутнє, порожнє або складається з пробілів, не рендери ні саме поле, ні його підпис.
   - Масиви (наприклад, `artist_titles`) показуй через кому, а якщо масив порожній, пропускай поле.

## Зразок
Стиль і структуру бери з: <вкажи компонент або файл, наприклад, наявний компонент картки або модалки>. Якщо подібного компонента в проєкті немає, перевір, які компоненти та стилі вже є, і дотримуйся їхніх конвенцій. Нові залежності без потреби не додавай.

## Готово, коли
- Кожен твір у списку відображається карткою з мініатюрою, назвою, автором і датою.
- Клік (і Enter/Space при фокусі) на картку відкриває модальне вікно з докладними даними саме цього твору.
- Вікно закривається трьома способами: кнопкою, клавішею `Esc` і кліком поза вікном. Клік усередині вікна його не закриває.
- У жодному вікні немає тексту `undefined`, `null`, `[object Object]` і порожніх полів чи підписів без значення.
- Перевірено щонайменше на трьох творах: з повним набором даних, без `image_id` і з порожніми `description` та `dimensions`.

## Перевірка в браузері
Не вважай задачу виконаною лише за кодом. Запусти застосунок і перевір у браузері:
1. Відкрий список і клікни кілька карток.
2. Для кожної перевір усі три способи закриття.
3. Пройди по вікнах трьох творів з різною повнотою даних і переконайся, що немає `undefined`, `null`, порожніх рядків і підписів без значень.
4. Відкрий консоль браузера: не має бути помилок і попереджень, пов'язаних із картками та вікном.
5. Наприкінці коротко опиши, що саме перевірив і що побачив. Якщо щось не вдалося перевірити, скажи прямо.

Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 4» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.
````

### Plan changes

None

### Plan

#### Feature 4: деталі картки

##### Context

Каталог (Feature 1–3) показує картки, але картка не клікабельна і не має деталей. Потрібно: картка з мініатюрою, назвою, `artist_title` і `date_display`; модальне вікно з даними з `GET /artworks/{id}`; 3 способи закриття; жодних `undefined`, `null`, `[object Object]` і порожніх полів.

Рішення з відповідей на питання:
- Картка показує мініатюру, назву, `artist_title`, `date_display`. Поле Type зникає з картки. Якщо значення немає, картка не показує рядок (без «Unknown»).
- `description` санітизує бібліотека DOMPurify (нова залежність `dompurify`, ви її вибрали). Вікно рендерить санітизований HTML.
- Текст інтерфейсу англійською, як у Feature 1–3.

##### Кроки

1. Додати в `NOTES.md` розділ `## Feature 4` з підрозділами `### Prompt`, `### Plan changes`, `### Plan`.
   - Prompt: промпт без змін.
   - Plan changes: «None» або перелік змін українською.
   - Plan: цей план. Кожен заголовок на 3 рівні нижчий (`#` → `####`, `##` → `#####`).
2. `npm install dompurify`. Перевірити версію в `package-lock.json`. DOMPurify 3.x має власні типи, тому `@types/dompurify` не потрібен (перевірю в `node_modules/dompurify/package.json`).
3. Новий `src/utils/display.ts`:
   - `displayValue(value: unknown): string | null`. Рядок → `trim()`, порожній → `null`. Число → рядок. Масив → елементи через `displayValue`, без порожніх, через `", "`; порожній масив → `null`. `null`, `undefined`, об'єкти, boolean → `null`.
   - `sanitizeHtml(html): string | null`: `DOMPurify.sanitize` з allowlist тегів (`p`, `br`, `em`, `i`, `strong`, `b`, `a`, `ul`, `ol`, `li`) і атрибутів (`href`). Посилання отримують `target="_blank" rel="noopener noreferrer"` через hook DOMPurify. Якщо текст результату порожній або з пробілів → `null`.
4. `src/api/artworks.ts`:
   - Список: `FIELDS` = `id,title,artist_title,date_display,image_id`. Тип `Artwork` змінюється відповідно (`artist_title` замість `artist_display`, без `artwork_type_title`). Пошук (Feature 2) використовує ті самі поля.
   - Новий тип `ArtworkDetail` і функція `fetchArtworkDetail(id, signal)`: `GET /api/aic/artworks/{id}?fields=...` з полями `id,title,artist_display,date_display,place_of_origin,medium_display,dimensions,description,short_description,credit_line,gallery_title,is_on_view,artwork_type_title,department_title,image_id,thumbnail`. Відповідь: `{ data, config }`.
   - Винести обробку помилок HTTP з `requestArtworks` у спільну функцію. Функція `getIiifBase` і формат `.../full/843,/0/default.jpg` використовуються повторно.
   - Примітка: промпт дає URL `https://www.artic.edu/iiif/2/...`. Проєкт бере зображення через proxy `/iiif` (vite.config.ts, server.js), бо без заголовка `AIC-User-Agent` сервер повертає 403. Я лишаю proxy; шлях `/iiif/2/{image_id}/full/843,/0/default.jpg` той самий.
5. Новий `src/hooks/useArtworkDetail.ts`: стан `loading | error | success`, `AbortController` скасовує запит, коли `id` змінюється або вікно закривається. Як `useArtworks`.
6. `src/components/ArtworkCard.tsx`:
   - `<article role="button" tabIndex={0}>`, `onClick`, `onKeyDown` (Enter і Space; для Space `preventDefault`, щоб сторінка не прокручувалась). Prop `onOpen(artwork, element)`.
   - Видимий focus: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-500 dark:focus-visible:ring-stone-300`, плюс `cursor-pointer` і hover-тінь.
   - Рядки Artist (`artist_title`) і Date рендеряться лише якщо `displayValue` не `null`. Мініатюра і placeholder «No image» як зараз.
7. Новий `src/components/ArtworkModal.tsx`:
   - Розмітка: backdrop (`fixed inset-0 bg-black/60`) → панель `role="dialog" aria-modal="true" aria-labelledby` на заголовок, `tabIndex={-1}`, `max-h-[90vh] overflow-y-auto`, стиль як у картки (stone, `dark:`).
   - Поки йде запит: заголовок з картки і `Loader` (додати prop `label`, щоб текст був «Loading details…»; за замовчуванням лишається «Loading artworks…»). Помилка: `ErrorMessage` (додати prop `title`, за замовчуванням лишається «Failed to load artworks»).
   - Дані: зображення (`alt` = `thumbnail.alt_text` або назва; якщо немає `image_id` або `onError` → placeholder «No image»), назва, потім `<dl>` з рядками: Artist (`artist_display`), Date, Place of origin, Medium, Dimensions, Credit line, Gallery (`gallery_title`), On view (`is_on_view` → «Yes»/«No»; якщо не boolean, рядок пропускається), Type, Department. Опис: `description` через `sanitizeHtml`, інакше `short_description` через `sanitizeHtml`; якщо обидва `null`, блок не рендериться. Рядок рендериться лише якщо значення не `null` (функція-хелпер `rows.filter`).
   - Кнопка «Close» (`<button type="button">`) у верхньому правому куті з `aria-label="Close"`.
   - Закриття: кнопка; `Esc` (`keydown` на `document`); клік на backdrop — закриває, лише якщо `mousedown` і `click` обидва були на backdrop (`event.target === event.currentTarget`), щоб виділення тексту зсередини вікна не закривало його.
   - При відкритті: `document.body.style.overflow = 'hidden'` (старе значення відновлюється при закритті), focus на панель. Tab і Shift+Tab циклічно ходять по фокусованих елементах панелі (простий focus trap без бібліотеки).
   - При закритті: focus повертається на картку (елемент передає `ArtworkCard` через `onOpen`).
8. `src/App.tsx`: стан `selected: { artwork, trigger: HTMLElement } | null`. Картки отримують `onOpen`. Якщо `selected` не `null`, рендериться `ArtworkModal`.

Тести не додаю: у проєкті немає тестового фреймворку. Commit не роблю, поки ви не попросите.

##### Ризики

- Biome a11y-правила можуть скаржитися на `role="button"` на `<article>` (`useSemanticElements`) або на `onClick` на backdrop (`useKeyWithClickEvents`, `noStaticElementInteractions`). Промпт прямо вимагає `role="button"`. Якщо lint дасть помилку, я не вимикатиму правило: я зупинюся і запропоную варіанти (наприклад, `<div role="button">` або listener на backdrop через `ref` в `useEffect`).
- `dangerouslySetInnerHTML` для опису отримує лише вихід DOMPurify з allowlist.
- Зміна полів списку (`artist_title` замість `artist_display`) змінює вигляд карток із Feature 1: у `artist_title` немає дат і національності художника.
- Твір без `image_id` або з порожніми `description` і `dimensions` може не потрапити на першу сторінку списку. Я знайду такі твори через API і відкрию їх через пошук за назвою (Feature 2).

##### Verification

1. `npm run build` і `npm run lint` без помилок.
2. Через API (`/api/aic/artworks/search` у браузері) знайти 3 твори: з повним набором даних (наприклад, id 27992), без `image_id`, з порожніми `description` і `dimensions`.
3. `npm run dev`. Відкрити сторінку в Chrome через claude-in-chrome.
4. Картки: мініатюра, назва, автор, дата; немає «Unknown» і порожніх рядків.
5. Клікнути кілька карток мишею. Відкрити картку з клавіатури: Tab до картки (видно focus ring), Enter; потім Space на іншій картці.
6. Для кожного вікна: індикатор завантаження (підміна `fetch` із затримкою через `javascript_tool`), дані саме цього твору, `role="dialog"`, `aria-modal="true"`, focus у вікні, сторінка не прокручується.
7. Закриття: кнопка «Close», `Esc`, клік на backdrop. Клік усередині вікна не закриває. Після закриття focus на картці, прокручування повертається.
8. Для 3 творів з кроку 2: перевірити через `javascript_tool`, що текст вікна не містить `undefined`, `null`, `[object Object]`, і що немає `<dt>` без `<dd>` або порожніх `<dd>`. Перевірити placeholder замість зображення і що в описі немає сирих тегів.
9. Перевірити вікно в темній темі.
10. Прочитати консоль (`read_console_messages`). Навести всі помилки і попередження.
11. У звіті: що перевірив, що побачив, чого не перевірив. Додати розділ «Browser check» у `NOTES.md` для Feature 4.

### Code review

`/code-review` знайшов 1 важливу (important) проблему.

1. `src/components/RichText.tsx:27`: `RichText` копіював `href` з опису без змін. Відносне посилання, наприклад `/artists/35809`, вело на host застосунку (`http://localhost:5173/artists/35809`), а не на artic.edu. Рішення: виправити.

### After review

- Виправити пункт 1 з Code review. Нова функція `resolveLinkHref` у `RichText.tsx` будує URL від `https://www.artic.edu`. Якщо `href` порожній або URL не `http:` і не `https:` (наприклад `mailto:`, `javascript:`), `RichText` рендерить текст посилання як `<span>`.
- Додати в NOTES.md розділи Code review і After review для Feature 4.

### Browser check

Середовище: Chrome через claude-in-chrome, `npm run dev`, `http://localhost:5173`, ширина viewport 1568 px. «JS» означає код, який я виконав у сторінці через `javascript_tool`.

1. Відкрив `http://localhost:5173` → 15 карток, на кожній мініатюра, назва, Artist, Date, без «Unknown».
2. Клік мишею на 1-шу картку «Study of a Standing Male Nude» → вікно цього твору: зображення, назва, 9 рядків; JS показав `role="dialog"`, `aria-modal="true"`, focus у вікні, `body.style.overflow` = `hidden`.
3. Клік мишею на текст усередині вікна → вікно лишилося відкритим.
4. Клік мишею на затемнений фон → вікно закрилося, focus на 1-й картці, `overflow` порожній.
5. Клавіша Tab → на 2-й картці «Scene from Bohemian Life» видно focus ring.
6. Клавіша Enter → вікно 2-го твору з його даними.
7. Клавіша Tab 3 рази у вікні → focus лишився у вікні, на кнопці «Close».
8. Клавіша Esc → вікно закрилося, focus на 2-й картці.
9. JS: затримка `fetch` 4 s і focus на 3-тю картку; клавіша Space → вікно «Alfred Stieglitz and Georgia O'Keeffe, New York City» з назвою і «Loading details…», `scrollY` = 0.
10. Клік на кнопку «Close» → вікно закрилося, focus на 3-й картці.
11. JS: пошук «Kneeling Figure» (введення в поле і submit) → на картці 70207 немає рядка Artist; JS `click()` на картку → «No image» замість зображення, 9 рядків, опис з 1 абзацу.
12. JS: подія Esc, пошук «Tassels», `click()` на картку 2068 → зображення, 7 рядків, немає Medium, Dimensions, Gallery і опису.
13. JS: клік на перемикач теми (світла), пошук «A Sunday on La Grande Jatte», `click()` на картку 27992 → 10 рядків з Gallery «Gallery 240» і On view «Yes», `alt` з `thumbnail.alt_text`, опис з 2 абзаців з `<em>`.
14. JS: перевірка тексту вікон з кроків 2, 6, 9, 11, 12, 13 → немає `undefined`, `null`, `[object Object]`, сирих тегів і порожніх `<dd>`.
15. JS: `sanitizeHtml` з `onclick`, `<img onerror>`, `<script>`, `href="javascript:..."` → лишилися лише `<p>`, текст, `<a>` без `href` і посилання `https`.
16. JS: `displayValue` для `'  '`, `[]`, `{}`, `null`, `true` → `null`; для `['a', ' ', null, 'b']` → `a, b`.
17. JS: `fetch` деталей повертає 404, `click()` на картку → «Failed to load details» і «HTTP 404: The item you requested cannot be found.».
18. Прочитав консоль → лише повідомлення Vite і підказка React DevTools, без помилок і попереджень.
19. JS: клік на перемикач теми → темна тема повернулася.
20. Після виправлення з After review: перезавантажив сторінку; JS: `resolveLinkHref` → `/artists/35809` дає `https://www.artic.edu/artists/35809`; `mailto:`, `javascript:`, порожній рядок і `null` дають `undefined`; `http`/`https` URL без змін.
21. JS: рендер `RichText` з `<a href="/artists/35809">` і `<a href="mailto:...">` → `<a href="https://www.artic.edu/artists/35809" target="_blank" rel="noopener noreferrer">` і `<span>`.
22. Прочитав консоль (лише помилки) після кроку 21 → помилок немає. Читання почалося після завантаження сторінки, тому помилки під час завантаження не враховані.

Не перевірив:
- Посилання в справжньому описі AIC: у 3 тестових творах описи без `<a>`.
- Screen reader: лише дерево accessibility через `find`.
- Ширину вікна менше 1568 px.
- Production-збірку через `npm start`.
