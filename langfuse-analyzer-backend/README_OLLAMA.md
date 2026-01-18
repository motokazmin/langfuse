# Langfuse Analyzer Backend с поддержкой Ollama

Backend-сервис для анализа трейсов из Langfuse с использованием AI (OpenRouter или Ollama).

## 🆕 Что нового

✅ **Поддержка Ollama** - теперь можно использовать локальные LLM модели  
✅ **Автоматический выбор провайдера** - переключение между OpenRouter и Ollama через переменную окружения  
✅ **Улучшенная обработка ошибок** - специальные сообщения для каждого типа ошибок  
✅ **Единый интерфейс** - одинаковый API для всех провайдеров

## 📋 Требования

- Go 1.19+
- Langfuse аккаунт с API ключами
- **Один из:**
  - OpenRouter API ключ (для облачных моделей)
  - Ollama установлен локально (для локальных моделей)

## 🚀 Установка

### 1. Установка Ollama (опционально)

Если вы хотите использовать локальные модели:

```bash
# macOS / Linux
curl -fsSL https://ollama.com/install.sh | sh

# Windows - скачайте установщик с https://ollama.com/download
```

### 2. Загрузка моделей в Ollama

```bash
# Рекомендуемая модель
ollama pull llama3.2

# Другие варианты
ollama pull mistral
ollama pull codellama
ollama pull phi
ollama pull gemma
```

### 3. Запуск Ollama

```bash
ollama serve
```

По умолчанию Ollama запускается на `http://localhost:11434`

### 4. Клонирование и настройка проекта

```bash
# Клонируйте репозиторий
git clone <your-repo>
cd langfuse-analyzer-backend

# Установите зависимости
go mod download

# Создайте .env файл
cp .env.example .env
```

### 5. Настройка .env файла

```env
# Выберите провайдера
AI_PROVIDER=ollama  # или openrouter

# Для Ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2

# Для OpenRouter (если используете)
AI_API_KEY=your-openrouter-api-key
AI_MODEL=google/gemini-2.0-flash-exp:free

# Langfuse
LANGFUSE_PUBLIC_KEY=your-public-key
LANGFUSE_SECRET_KEY=your-secret-key
LANGFUSE_HOST=https://cloud.langfuse.com

# Chrome Extension
CHROME_EXTENSION_ID=your-extension-id
```

## 🎯 Использование

### Запуск сервера

```bash
go run main.go
```

Сервер запустится на `http://localhost:8080`

### Переключение между провайдерами

#### Использование Ollama (локально, бесплатно)

```env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
```

**Преимущества:**
- ✅ Полностью бесплатно
- ✅ Работает офлайн
- ✅ Нет лимитов на запросы
- ✅ Приватность данных

**Недостатки:**
- ⚠️ Требует локальные ресурсы (RAM, CPU/GPU)
- ⚠️ Медленнее облачных моделей
- ⚠️ Качество зависит от модели

#### Использование OpenRouter (облако)

```env
AI_PROVIDER=openrouter
AI_API_KEY=your-api-key
AI_MODEL=google/gemini-2.0-flash-exp:free
```

**Преимущества:**
- ✅ Быстрые ответы
- ✅ Мощные модели (GPT-4, Claude и т.д.)
- ✅ Не нагружает локальную систему

**Недостатки:**
- ⚠️ Требует API ключ
- ⚠️ Может быть платным (зависит от модели)
- ⚠️ Rate limits

## 🔧 Настройка моделей

### Рекомендуемые модели Ollama

| Модель | Размер | Скорость | Качество | Рекомендация |
|--------|--------|----------|----------|--------------|
| `llama3.2` | ~2GB | 🟢 Быстро | 🟢 Хорошо | ✅ Лучший выбор |
| `mistral` | ~4GB | 🟡 Средне | 🟢 Отлично | Для качества |
| `phi` | ~1.6GB | 🟢 Очень быстро | 🟡 Средне | Для скорости |
| `codellama` | ~4GB | 🟡 Средне | 🟢 Хорошо | Для кода |

### Рекомендуемые модели OpenRouter

```env
# Бесплатные
AI_MODEL=google/gemini-2.0-flash-exp:free

# Платные, но качественные
AI_MODEL=anthropic/claude-3.5-sonnet
AI_MODEL=openai/gpt-4-turbo
AI_MODEL=meta-llama/llama-3.2-90b-vision-instruct
```

## 📊 API

### POST /analyze

Анализирует трейс из Langfuse

**Request:**
```json
{
  "traceId": "your-trace-id"
}
```

**Response (успех):**
```json
{
  "data": {
    "analysisSummary": {
      "traceId": "your-trace-id",
      "overallStatus": "HEALTHY",
      "keyFinding": "Система работает нормально"
    },
    "detailedAnalysis": {
      "anomalyType": "NONE",
      "description": "...",
      "rootCause": "...",
      "recommendation": "..."
    }
  }
}
```

**Response (ошибки):**

Rate limit:
```json
{
  "error": "Слишком много запросов к AI",
  "code": "RATE_LIMIT",
  "retryAfter": 10
}
```

Ollama недоступна:
```json
{
  "error": "Ошибка при подключении к Ollama...",
  "code": "SERVICE_UNAVAILABLE"
}
```

## 🐛 Отладка

### Проверка работы Ollama

```bash
# Проверить, что Ollama запущена
curl http://localhost:11434/api/tags

# Протестировать модель
ollama run llama3.2 "Привет!"
```

### Логи сервера

Сервер выводит детальные логи:

```
🤖 Используется AI провайдер: OLLAMA
📍 Ollama URL: http://localhost:11434
🧠 Модель Ollama: llama3.2
📊 Максимум токенов для AI: 1000
✅ AI клиент успешно инициализирован
```

### Частые проблемы

**"Ошибка при подключении к Ollama"**
- Убедитесь, что Ollama запущена: `ollama serve`
- Проверьте URL: `curl http://localhost:11434/api/tags`

**"Ollama вернула ошибку 404"**
- Модель не загружена: `ollama pull llama3.2`
- Проверьте список моделей: `ollama list`

**"Rate limit от AI провайдера"**
- Для Ollama: не должно быть проблем (нет лимитов)
- Для OpenRouter: подождите или поменяйте модель

## 🔄 Миграция с OpenRouter на Ollama

1. Установите Ollama (см. выше)
2. Загрузите модель: `ollama pull llama3.2`
3. Обновите `.env`:
   ```env
   AI_PROVIDER=ollama
   OLLAMA_MODEL=llama3.2
   ```
4. Перезапустите сервер

## 📝 Структура проекта

```
langfuse-analyzer-backend/
├── main.go              # Основной файл сервера
├── ai/
│   └── client.go        # AI клиенты (OpenRouter, Ollama)
├── .env                 # Конфигурация (не коммитить!)
├── .env.example         # Пример конфигурации
└── README.md            # Эта документация
```

## 🤝 Вклад

Pull requests приветствуются!

## 📝 Лицензия

MIT
