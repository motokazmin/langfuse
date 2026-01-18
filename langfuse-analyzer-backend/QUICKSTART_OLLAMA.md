# Быстрый старт с Ollama

## За 5 минут от установки до работающего сервера

### Шаг 1: Установка Ollama (2 минуты)

```bash
# macOS / Linux
curl -fsSL https://ollama.com/install.sh | sh

# Или скачайте с https://ollama.com/download
```

### Шаг 2: Загрузка модели (1 минута)

```bash
ollama pull llama3.2
```

### Шаг 3: Запуск Ollama (10 секунд)

```bash
ollama serve
```

Оставьте этот терминал открытым!

### Шаг 4: Настройка проекта (1 минута)

В новом терминале:

```bash
# Создайте .env файл
cp env.example .env

# Отредактируйте .env (минимальная конфигурация)
nano .env
```

Минимальный `.env`:

```env
# AI
AI_PROVIDER=ollama
OLLAMA_MODEL=llama3.2

# Langfuse (замените на свои ключи)
LANGFUSE_PUBLIC_KEY=pk-lf-xxx
LANGFUSE_SECRET_KEY=sk-lf-xxx
LANGFUSE_HOST=https://cloud.langfuse.com

# Chrome Extension (замените на свой ID)
CHROME_EXTENSION_ID=your-extension-id
```

### Шаг 5: Запуск сервера (30 секунд)

```bash
go run main.go
```

Вы должны увидеть:

```
🤖 Используется AI провайдер: OLLAMA
📍 Ollama URL: http://localhost:11434
🧠 Модель Ollama: llama3.2
✅ AI клиент успешно инициализирован
🚀 Go-сервис запущен на http://localhost:8080
```

### Шаг 6: Тестирование (30 секунд)

```bash
curl -X POST http://localhost:8080/analyze \
  -H "Content-Type: application/json" \
  -H "Origin: chrome-extension://your-extension-id" \
  -d '{"traceId": "your-trace-id"}'
```

## 🎉 Готово!

Теперь у вас работает:
- ✅ Ollama с моделью llama3.2
- ✅ Backend сервер на порту 8080
- ✅ API для анализа трейсов

## 📝 Что дальше?

### Попробуйте другие модели

```bash
# Более мощная модель (требует больше RAM)
ollama pull mistral
# Обновите .env: OLLAMA_MODEL=mistral

# Легкая и быстрая модель
ollama pull phi
# Обновите .env: OLLAMA_MODEL=phi
```

### Оптимизация производительности

Если модель работает медленно:

1. **Используйте GPU**: Ollama автоматически использует GPU, если доступен
2. **Уменьшите токены**: В `.env` установите `AI_MAX_TOKENS=500`
3. **Выберите меньшую модель**: `phi` вместо `llama3.2`

### Переключение на OpenRouter

Если нужна более мощная модель:

```env
AI_PROVIDER=openrouter
AI_API_KEY=your-openrouter-key
AI_MODEL=google/gemini-2.0-flash-exp:free
```

## ❓ Проблемы?

### Ollama не запускается

```bash
# Проверьте, что порт свободен
lsof -i :11434

# Или используйте другой порт
OLLAMA_HOST=0.0.0.0:11435 ollama serve

# Обновите .env: OLLAMA_BASE_URL=http://localhost:11435
```

### Модель не найдена

```bash
# Посмотрите список загруженных моделей
ollama list

# Загрузите нужную модель
ollama pull llama3.2
```

### Сервер не видит Ollama

```bash
# Проверьте, что Ollama отвечает
curl http://localhost:11434/api/tags

# Если не отвечает - перезапустите Ollama
pkill ollama
ollama serve
```

## 💡 Полезные команды Ollama

```bash
# Список всех моделей
ollama list

# Информация о модели
ollama show llama3.2

# Удалить модель
ollama rm llama3.2

# Интерактивный чат с моделью
ollama run llama3.2

# Обновить все модели
ollama pull llama3.2
```
