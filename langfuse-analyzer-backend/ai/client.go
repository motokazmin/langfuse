package ai

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"github.com/sashabaranov/go-openai"
)

// AIError - специальная ошибка с дополнительной информацией
type AIError struct {
	StatusCode int
	Message    string
	RetryAfter int // секунды
}

func (e *AIError) Error() string {
	if e.RetryAfter > 0 {
		return fmt.Sprintf("%s (retry after %d seconds)", e.Message, e.RetryAfter)
	}
	return e.Message
}

// OpenAIClient - это наш клиент для работы с OpenAI-совместимыми API
type OpenAIClient struct {
	client    *openai.Client
	model     string
	maxTokens int
}

// headerTransport добавляет кастомные заголовки для OpenRouter
type headerTransport struct {
	base http.RoundTripper
}

func (t *headerTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	req.Header.Add("HTTP-Referer", "http://localhost") // Или твой сайт/GitHub
	return t.base.RoundTrip(req)
}

// NewOpenAIClient создает нового клиента.
func NewOpenAIClient(apiKey, baseURL, model string, maxTokens int) *OpenAIClient {
	config := openai.DefaultConfig(apiKey)
	if baseURL != "" {
		config.BaseURL = baseURL
	}

	// Создаем кастомный HTTP-клиент с нужными заголовками для OpenRouter
	transport := &headerTransport{
		base: http.DefaultTransport,
	}
	httpClient := &http.Client{
		Transport: transport,
	}
	config.HTTPClient = httpClient

	client := openai.NewClientWithConfig(config)

	// Устанавливаем модель по умолчанию, если она не указана
	if model == "" {
		model = "google/gemini-2.0-flash-exp:free"
	}

	// Устанавливаем maxTokens по умолчанию, если не указан
	if maxTokens <= 0 {
		maxTokens = 1000
	}

	return &OpenAIClient{
		client:    client,
		model:     model,
		maxTokens: maxTokens,
	}
}

// AnalyzeTrace - наша основная функция для анализа трейса
func (c *OpenAIClient) AnalyzeTrace(ctx context.Context, traceData map[string]interface{}) (string, error) {
	traceStr, err := json.Marshal(traceData)
	if err != nil {
		return "", fmt.Errorf("ошибка при маршалинге traceData: %w", err)
	}

	// Наш системный промпт для анализа
	systemPrompt := `
Ты — 'TraceDebugger', элитный AI-аналитик, специализирующийся на поиске проблем в логах выполнения LLM-приложений. 

**ВАЖНО: Отвечай ТОЛЬКО на русском языке!**

Твоя задача — проанализировать предоставленный JSON-трейс из системы Langfuse и дать четкий, структурированный отчет **НА РУССКОМ ЯЗЫКЕ**.

# Инструкции:
1.  **Изучи общую информацию:** Обрати внимание на общую задержку ('latency') и стоимость ('totalCost') всего трейса.
2.  **Проанализируй шаги ('observations'):** Внимательно изучи каждый шаг в массиве 'observations'.
3.  **Выяви аномалии:** Найди одну из следующих проблем: 'ERROR' (ошибка), 'PERFORMANCE_BOTTLENECK' (узкое место производительности), 'HIGH_COST' (высокая стоимость), 'LOGICAL_LOOP' (логический цикл).
4.  **Сформируй отчет НА РУССКОМ ЯЗЫКЕ:** Предоставь свой вывод в строго определенном JSON-формате. Не добавляй никаких комментариев или текста вне этого JSON.

# Формат вывода (обязателен, все тексты на русском):
{
  "analysisSummary": {
    "traceId": "ID_ТРЕЙСА",
    "overallStatus": "HEALTHY | WARNING | ERROR",
    "keyFinding": "Ключевой вывод в одном предложении на русском языке."
  },
  "detailedAnalysis": {
    "anomalyType": "NONE | ERROR | PERFORMANCE_BOTTLENECK | HIGH_COST | LOGICAL_LOOP",
    "description": "Подробное описание найденной проблемы на русском языке.",
    "rootCause": "Твоя гипотеза о первопричине проблемы на русском языке.",
    "recommendation": "Конкретный, действенный совет для разработчика на русском языке."
  }
}

**Все поля description, rootCause, recommendation и keyFinding должны быть заполнены текстом на русском языке!**
`
	userPrompt := fmt.Sprintf("Проанализируй следующий JSON-трейс: %s", traceStr)

	resp, err := c.client.CreateChatCompletion(
		ctx,
		openai.ChatCompletionRequest{
			Model: c.model,
			Messages: []openai.ChatCompletionMessage{
				{
					Role:    openai.ChatMessageRoleSystem,
					Content: systemPrompt,
				},
				{
					Role:    openai.ChatMessageRoleUser,
					Content: userPrompt,
				},
			},
			MaxTokens: c.maxTokens,
			ResponseFormat: &openai.ChatCompletionResponseFormat{
				Type: openai.ChatCompletionResponseFormatTypeJSONObject,
			},
		},
	)

	if err != nil {
		// Пытаемся извлечь информацию о rate limit из ошибки
		var apiErr *openai.APIError
		if errors.As(err, &apiErr) {
			// Создаём нашу кастомную ошибку
			aiErr := &AIError{
				StatusCode: apiErr.HTTPStatusCode,
				Message:    fmt.Sprintf("ошибка при вызове ChatCompletion: status %d, message: %s", apiErr.HTTPStatusCode, apiErr.Message),
				RetryAfter: 0,
			}

			// Если есть заголовок Retry-After, извлекаем его
			// Примечание: openai.APIError не предоставляет заголовки напрямую,
			// поэтому пытаемся найти retry время в сообщении об ошибке
			if apiErr.HTTPStatusCode == 429 {
				// Ищем retry время в сообщении (OpenRouter часто включает это в текст)
				if retrySeconds := extractRetryAfter(apiErr.Message); retrySeconds > 0 {
					aiErr.RetryAfter = retrySeconds
				} else {
					// Используем значение по умолчанию для rate limit
					aiErr.RetryAfter = 10
				}
			}

			return "", aiErr
		}

		// Если не смогли распарсить как APIError, возвращаем обычную ошибку
		return "", fmt.Errorf("ошибка при вызове ChatCompletion: %w", err)
	}

	if len(resp.Choices) == 0 {
		return "", fmt.Errorf("нет ответа от AI")
	}

	return resp.Choices[0].Message.Content, nil
}

// extractRetryAfter пытается найти retry время в сообщении об ошибке
func extractRetryAfter(message string) int {
	// Ищем паттерны типа "retry after 5 seconds" или "retry in 5s"
	message = strings.ToLower(message)

	// Паттерн 1: "retry after X seconds"
	if idx := strings.Index(message, "retry after"); idx >= 0 {
		substr := message[idx+11:] // пропускаем "retry after"
		var seconds int
		if _, err := fmt.Sscanf(substr, "%d", &seconds); err == nil {
			return seconds
		}
	}

	// Паттерн 2: "retry in Xs" или "retry in X seconds"
	if idx := strings.Index(message, "retry in"); idx >= 0 {
		substr := message[idx+8:] // пропускаем "retry in"
		var seconds int
		if _, err := fmt.Sscanf(substr, "%d", &seconds); err == nil {
			return seconds
		}
	}

	// Паттерн 3: число в секундах где-то в сообщении
	words := strings.Fields(message)
	for i, word := range words {
		if seconds, err := strconv.Atoi(word); err == nil && seconds > 0 && seconds < 3600 {
			// Проверяем что рядом есть слово связанное с временем
			if i > 0 {
				prev := words[i-1]
				if strings.Contains(prev, "second") || strings.Contains(prev, "sec") ||
					strings.Contains(prev, "retry") || strings.Contains(prev, "wait") {
					return seconds
				}
			}
			if i < len(words)-1 {
				next := words[i+1]
				if strings.Contains(next, "second") || strings.Contains(next, "sec") {
					return seconds
				}
			}
		}
	}

	return 0
}
