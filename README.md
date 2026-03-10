# DressAI Web Application

Веб-версия приложения DressAI - AI-powered платформа для управления гардеробом и создания образов.

## 🚀 Технологии

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Custom CSS с темной/светлой темой
- **API**: REST API (Django backend)
- **State Management**: React Context API
- **Routing**: React Router

## 📋 Требования

- Node.js 18+ 
- npm или yarn
- Backend API (должен быть запущен)

## 🛠️ Установка и запуск

### Разработка

```bash
# Установка зависимостей
npm install

# Запуск dev сервера
npm run dev

# Приложение будет доступно на http://localhost:5173
```

### Production сборка

```bash
# Сборка для продакшна
npm run build

# Предпросмотр production сборки
npm run preview
```

## 🔧 Конфигурация

### Переменные окружения

Создайте файл `.env` в корне проекта:

```bash
# API URLs
VITE_API_URL=http://localhost:8080
VITE_OAUTH_BACKEND_URL=http://localhost:3010
```

### Для продакшна

Создайте `.env.production`:

```bash
VITE_API_URL=https://api.ваш-домен.com
VITE_OAUTH_BACKEND_URL=https://api.ваш-домен.com
```

## 📁 Структура проекта

```
web/
├── src/
│   ├── components/      # Переиспользуемые компоненты
│   ├── pages/          # Страницы приложения
│   │   ├── Home/
│   │   ├── Wardrobe/
│   │   ├── Calendar/
│   │   ├── CreateOutfit/
│   │   └── Profile/
│   ├── config/         # Конфигурация (API endpoints)
│   ├── context/        # React Context (Auth, Theme)
│   └── styles/         # Глобальные стили
├── public/             # Статические файлы
├── index.html
├── package.json
└── vite.config.ts
```

## 🎨 Основные функции

### Гардероб
- Добавление вещей с фото
- AI-анализ одежды
- Категоризация и фильтрация
- Редактирование атрибутов

### AI Генератор образов
- Создание образов по случаю
- Учет погоды и локации
- Асинхронная генерация через Celery
- Сохранение в избранное

### Календарь
- Планирование образов на даты
- Просмотр истории
- Интеграция с избранными образами

### Профиль
- Управление аккаунтом
- OAuth авторизация (Google, VK, Telegram)
- Избранные образы
- Настройки темы

## 🔐 Авторизация

Поддерживаемые методы:
- Google OAuth
- VK OAuth
- Telegram OAuth
- Гостевой режим (ограниченный функционал)

## 🎨 Темы

Приложение поддерживает:
- 🌙 Темная тема (по умолчанию)
- ☀️ Светлая тема
- 🎨 Автоматическое переключение

## 📱 Адаптивность

- Desktop (1920px+)
- Laptop (1366px - 1920px)
- Tablet (768px - 1366px)
- Mobile (до 768px)

## 🐛 Отладка

```bash
# Запуск с логами
npm run dev -- --debug

# Проверка типов
npx tsc --noEmit

# Линтинг
npm run lint
```

## 📦 Сборка Docker

```bash
# Сборка образа
docker build -f Dockerfile.frontend -t dressai-web .

# Запуск контейнера
docker run -p 3000:80 dressai-web
```

## 🔗 API Endpoints

Все endpoints настраиваются в `src/config/api.ts`:

- `/api/users/` - Пользователи
- `/api/wardrobe/` - Гардероб
- `/api/outfits/` - Образы
- `/api/ai/` - AI сервис
- `/api/calendar-events/` - События календаря

## 🤝 Связь с другими компонентами

- **Backend**: Django microservices (../backend.django/)
- **Mobile**: iOS приложение (../ios-app/)
- **OAuth**: Node.js OAuth сервер

## 📝 Лицензия

Proprietary - DressAI © 2024-2026

## 👥 Команда

Разработка: DressAI Team

---

**Для запуска полного стека смотрите основной README.md в корне проекта**
