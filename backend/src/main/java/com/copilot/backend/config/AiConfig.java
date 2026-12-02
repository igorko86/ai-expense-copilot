package com.copilot.backend.config;

import jakarta.annotation.PostConstruct;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.ollama.OllamaChatModel;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.beans.factory.annotation.Value;

@Configuration
public class AiConfig {
    // 1. Потужний хмарний клієнт (Gemini 2.5 Flash) — для SQL Tools, парсингу та аудиту
    @Bean
    @Primary
    @Qualifier("smartCloudClient")
    public ChatClient smartCloudChatClient(OpenAiChatModel openAiChatModel, @Value("${spring.ai.openai.api-key}") String apiKey) {
        String masked = apiKey.length() > 6 ? apiKey.substring(0, 6) + "***" : apiKey;
        System.out.println("🔑 GEMINI_API_KEY status: " + masked);
        return ChatClient.builder(openAiChatModel)
                .defaultOptions(OpenAiChatOptions.builder()
                        .model("gemini-2.5-flash")
                        .temperature(0.1))
                .build();
    }

    // 2. Надшвидкий хмарний клієнт (Gemini 2.5 Flash-Lite) — для миттєвого Router
    @Bean
    @Qualifier("fastCloudClient")
    public ChatClient fastCloudChatClient(OpenAiChatModel openAiChatModel) {
        return ChatClient.builder(openAiChatModel)
                .defaultOptions(OpenAiChatOptions.builder()
                        .model("gemini-2.5-flash-lite")
                        .temperature(0.0))
                .build();
    }

    // 3. Локальний клієнт (Ollama llama3.2) — для офлайн-роботи чи приватних даних
    @Bean
    @Qualifier("localOllamaClient")
    public ChatClient localOllamaChatClient(OllamaChatModel ollamaChatModel) {
        return ChatClient.builder(ollamaChatModel)
                .build();
    }
}
