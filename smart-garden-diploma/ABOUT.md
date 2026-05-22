# Умный Сад — мобильное приложение для ухода за растениями

Дипломный проект. Полноценное мобильное приложение для Android с собственным сервером: позволяет вести список комнатных растений, отслеживать полив и хранить заметки по каждому растению.

---

## Что умеет приложение

- Регистрация и вход по email + пароль
- Согласие на обработку персональных данных (152-ФЗ), оформленное в виде прокручиваемой модалки
- Личный список растений с иконками и индивидуальным интервалом полива
- Кнопка «полил» — фиксирует дату последнего полива
- Заметки к каждому растению (например, «пересадил», «появились новые листья»)
- Настройка имени сада и темы оформления (светлая/тёмная)
- Авторизация по JWT-токену, токен хранится локально через AsyncStorage

---

## Из чего состоит проект

```
smart-garden-diploma/
├── backend/    — сервер (Node.js + Express + SQLite)
└── frontend/   — мобильное приложение (React Native + Expo)
```

### Backend ([backend/](backend/))

Лёгкий REST-сервер на Node.js. Хранит данные пользователей в SQLite, никаких внешних БД не требует — файл `garden.sqlite` создаётся автоматически.

**Технологии:**
- **Express 5** — HTTP-сервер и маршрутизация
- **SQLite3** — встроенная база данных (один файл на диске)
- **bcryptjs** — хеширование паролей (пароли никогда не хранятся в открытом виде)
- **jsonwebtoken** — выдача и проверка JWT-токенов для авторизации
- **dotenv** — секреты (JWT_SECRET) подгружаются из `.env`
- **cors** — разрешает запросы с мобильного клиента

**Схема БД** (см. [backend/db.js](backend/db.js)):
- `users` — id, email, хеш пароля, имя сада, тема, согласие на обработку ПД
- `plants` — id, владелец, имя, иконка-эмодзи, интервал полива (дни), дата последнего полива
- `notes` — id, привязка к растению и пользователю, текст, дата создания

**API-эндпоинты** (см. [backend/server.js](backend/server.js)):

| Метод и путь | Что делает |
|---|---|
| `POST /api/auth/register` | Регистрация: создаёт пользователя, возвращает JWT |
| `POST /api/auth/login`    | Вход: проверяет пароль через bcrypt, возвращает JWT |
| `GET  /api/me`            | Профиль текущего пользователя |
| `PUT  /api/me`            | Изменить имя сада или тему |
| `GET  /api/plants`        | Список растений пользователя |
| `GET  /api/plants/:id`    | Одно растение по id |
| `POST /api/plants`        | Добавить растение |
| `PUT  /api/plants/:id`    | Изменить растение |
| `DELETE /api/plants/:id`  | Удалить растение (с его заметками) |
| `POST /api/plants/:id/water` | Отметить полив (обновляет `last_watered`) |
| `GET  /api/notes/:plant_id`  | Заметки по растению |
| `POST /api/notes`         | Добавить заметку |
| `DELETE /api/notes/:id`   | Удалить заметку |

Все эндпоинты, кроме регистрации и логина, защищены middleware `protect`: он берёт JWT из заголовка `Authorization: Bearer <token>` и подкладывает в запрос `req.user.id`. Без валидного токена сервер отвечает 401.

### Frontend ([frontend/](frontend/))

Мобильное приложение на React Native, собранное через Expo. Поддерживает Android (под него и собирается APK), при желании запускается и на iOS.

**Технологии:**
- **React Native 0.81 + React 19** — UI-фреймворк
- **Expo SDK 54** — обвязка вокруг RN: упрощает сборку, иконки, чекбоксы, push-уведомления
- **React Navigation** — стек экранов + нижние табы (главный экран / настройки)
- **AsyncStorage** — локальное хранилище для JWT-токена и пользовательских настроек
- **expo-checkbox, expo-notifications, @expo/vector-icons (Ionicons)** — UI-компоненты

**Структура:**
- [frontend/App.js](frontend/App.js) — корень: навигация, провайдер темы, проверка наличия токена при старте
- [frontend/src/api.js](frontend/src/api.js) — обёртка `apiFetch` над `fetch`, автоматически подставляет токен в заголовки, плюс именованные функции на каждый эндпоинт (`apiGetPlants`, `apiCreatePlant` и т.д.)
- [frontend/src/screens/RegisterScreen.js](frontend/src/screens/RegisterScreen.js) — экран регистрации/входа с модалкой 152-ФЗ. Кнопка «Принять» становится активной только после прокрутки текста до конца
- [frontend/src/screens/Stubs.js](frontend/src/screens/Stubs.js) — экраны: список растений, детали растения, добавление, настройки
- [frontend/src/theme.js](frontend/src/theme.js) — контекст светлой/тёмной темы

**Адрес сервера** задаётся в двух местах: [frontend/src/api.js](frontend/src/api.js#L3) и [frontend/src/screens/RegisterScreen.js](frontend/src/screens/RegisterScreen.js#L7). Сейчас стоит `http://45.153.68.194:3000`.

---

## Как это всё работает вместе

1. Пользователь открывает приложение. Если в `AsyncStorage` лежит сохранённый JWT — сразу попадает на главный экран. Если нет — на экран регистрации.
2. После регистрации/входа сервер отдаёт JWT, приложение сохраняет его и переходит на главный экран.
3. Каждый последующий запрос (`/api/plants`, `/api/notes` и т.д.) `apiFetch` автоматически дополняет заголовком `Authorization: Bearer <token>`.
4. Сервер проверяет токен, достаёт из него `user.id` и работает только с данными этого пользователя — чужие растения увидеть нельзя.
5. Все изменения (добавил растение, полил, написал заметку) сразу уходят на сервер; никакого офлайн-режима пока нет.

---

## Развёртывание сервера

Сервер развёрнут на VPS с Arch Linux по адресу `45.153.68.194`.

- Код лежит в `/opt/smart-garden/backend/`
- Запущен через **systemd**-юнит `smart-garden.service` (автозапуск при перезагрузке, перезапуск при падении)
- Слушает порт **3000**, доступен по всем интерфейсам
- `JWT_SECRET` лежит в `/opt/smart-garden/backend/.env` (случайные 32 байта в hex)

**Полезные команды на сервере:**
```bash
systemctl status smart-garden       # статус
journalctl -u smart-garden -f       # живые логи
systemctl restart smart-garden      # перезапуск после обновления кода
```

**Чтобы залить новую версию:**
```bash
scp -r backend/* root@45.153.68.194:/opt/smart-garden/backend/
ssh root@45.153.68.194 'systemctl restart smart-garden'
```

База данных лежит в `/opt/smart-garden/backend/garden.sqlite` — не забывать бэкапить.

---

## Сборка APK

В `frontend/android/` уже сгенерирован нативный Android-проект (через `npx expo prebuild -p android`).

**Требования к машине разработчика:**
- JDK 17 (`jdk17-openjdk`)
- Android SDK Command-line Tools (без Android Studio, ставится в `~/Android/Sdk`)
- Установленные SDK-пакеты: `platform-tools`, `platforms;android-36`, `build-tools;36.0.0`, `ndk;27.1.12297006`

**Сборка:**
```bash
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH
cd frontend/android
./gradlew assembleRelease
```

Готовый APK: `frontend/android/app/build/outputs/apk/release/app-release.apk` (~66 МБ).

APK подписан дебажным ключом, которого хватает для установки на телефон вручную (через «Установка из неизвестных источников»). Для публикации в Google Play потребуется собственный keystore.

---

## Важные технические моменты

**Cleartext HTTP.** Сервер работает по `http://` без TLS. Android 9+ по умолчанию блокирует такие запросы в release-сборках, поэтому в [frontend/app.json](frontend/app.json) и в [frontend/android/app/src/main/AndroidManifest.xml](frontend/android/app/src/main/AndroidManifest.xml) прописан флаг `android:usesCleartextTraffic="true"`.

**Безопасность.** Для дипломной демонстрации это нормально, но в реальной эксплуатации нужно:
- поставить nginx + бесплатный сертификат от Let's Encrypt, перейти на `https://`
- сменить root-пароль на сервере, настроить вход только по SSH-ключу
- не хранить `JWT_SECRET` в открытом виде на сервере, использовать секрет-менеджер

**152-ФЗ.** Согласие на обработку персональных данных оформлено по требованию закона: пользователь должен прокрутить текст политики до конца, и только потом кнопка «Принять» становится активной. Факт согласия сохраняется в БД в колонке `users.agreed_to_terms`.

---

## Запуск в режиме разработки

**Сервер локально:**
```bash
cd backend
npm install
node server.js
# → http://localhost:3000
```

**Приложение в Expo Go (без сборки APK):**
```bash
cd frontend
npm install
npx expo start
# отсканировать QR-код приложением Expo Go на телефоне
```

Для локальной разработки нужно поменять `API_URL` в [frontend/src/api.js](frontend/src/api.js) на IP компьютера в локальной сети (например, `http://192.168.0.101:3000`), чтобы телефон видел сервер.
