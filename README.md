# 🎯 Quizzy — интерактивные квизы в реальном времени

Веб-приложение для проведения live-квизов: организатор создаёт квиз и запускает игровую комнату, участники подключаются по 4-значному коду и отвечают на вопросы, зарабатывая очки за скорость. После каждого вопроса и в конце игры показывается лидерборд.

![Node](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?logo=socket.io&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![Jest](https://img.shields.io/badge/tested_with-Jest-C21325?logo=jest&logoColor=white)

## ✨ Возможности

- Регистрация и авторизация с ролями (организатор / участник), пароли хешируются `bcrypt`, сессии на JWT
- Создание и редактирование квизов: вопросы с одиночным и множественным выбором, картинки, настройка времени и баллов
- Live-игра по коду комнаты с синхронизацией всех участников через WebSocket
- Начисление очков с бонусом за скорость ответа
- Лидерборд после каждого вопроса и в конце игры
- Переподключение участника при потере связи
- Защита от двойного ответа и проверка прав организатора на игровые действия
- История проведённых игр

## 🛠 Стек

**Фронтенд:** React + Vite, React Router, socket.io-client
**Бэкенд:** Node.js, Express, Socket.IO
**База данных:** SQLite (better-sqlite3)
**Аутентификация:** JWT + bcrypt
**Тесты:** Jest (36 тестов)

## 🏗 Архитектура

Приложение состоит из двух частей, которые общаются двумя способами: обычные **REST**-запросы для данных и **WebSocket** для живой игры в реальном времени.

```mermaid
flowchart TB
    subgraph CLIENT["Client — React (браузер)"]
        app["App.jsx — маршруты"]
        pagesR["Auth · Dashboard · Editor"]
        pagesW["Join · HostGame · PlayGame"]
        apijs["api.js — обёртка REST"]
    end
    subgraph SERVER["Server — Node.js + Express"]
        index["index.js — REST + WebSocket"]
        authjs["auth.js — JWT"]
        game["gameRoom.js — логика игры, счёт"]
        dbjs["db.js — схема БД"]
    end
    DB["SQLite — quiz.db"]

    app --> pagesR & pagesW
    pagesR --> apijs
    apijs ==>|"REST"| index
    pagesW ==>|"WebSocket"| index
    index --> authjs & game & dbjs
    dbjs --> DB
```

## 🚀 Запуск локально

Нужны Node.js 18+ и два терминала под сервер и клиент.

**1. Клонировать и установить зависимости**

```bash
git clone <адрес-репозитория>
cd quizzy

cd server && npm install
cd ../client && npm install
```

**2. Настроить переменные окружения**

Скопируй примеры и заполни значения:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

В `server/.env` обязательно задай `JWT_SECRET` (любая длинная случайная строка). Сгенерировать можно так:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**3. Запустить**

Терминал 1 — сервер:

```bash
cd server && npm run dev
```

Терминал 2 — клиент:

```bash
cd client && npm run dev
```

Открой адрес, что покажет Vite (обычно `http://localhost:5173`).

## ⚙️ Переменные окружения

**server/.env**

| Переменная    | Назначение                                   | Пример                     |
| ------------- |----------------------------------------------| -------------------------- |
| `JWT_SECRET`  | Секрет для подписи JWT-токенов (обязательно) | `a1b2c3...` (32+ символа)  |
| `PORT`        | Порт сервера                                 | `3000`                     |
| `CLIENT_URL`  | Адрес фронтенда                              | `http://localhost:5173`    |
| `SERVER_URL`  | Публичный адрес сервера                      | `http://localhost:3000`    |

**client/.env**

| Переменная      | Назначение              | Пример                    |
| --------------- | ----------------------- | ------------------------- |
| `VITE_API_URL`  | Адрес бэкенда           | `http://localhost:3000`   |

## 🧪 Тесты

Проект покрыт юнит-тестами для игровой логики и аутентификации:

```bash
cd server
npm test
```

Покрыто: 
- подсчёт очков
- проверка правильности ответов
- выдача и проверка JWT
- переходы — переподключение участника, защита от двойного ответа, вход в уже идущую игру, завершение квиза

## 📁 Структура

```
quizzy/
├── client/                  # React-приложение
│   └── src/
│       ├── pages/           # экраны: Landing, Auth, Dashboard, Editor, Join, HostGame, PlayGame
│       ├── components/      # переиспользуемые компоненты
│       ├── api.js           # обёртка для REST-запросов
│       └── App.jsx          # маршрутизация
│
└── server/                  # Node.js-сервер
    ├── index.js             # REST-маршруты + WebSocket-обработчики
    ├── gameRoom.js          # игровая логика
    ├── auth.js              # JWT
    ├── db.js                # схема SQLite
    ├── gameRoom.test.js     # тесты игровой логики
    ├── auth.test.js         # тесты аутентификации
    └── transitions.test.js  # тесты игровых переходов
```
