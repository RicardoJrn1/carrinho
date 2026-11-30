package com.carrinho.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Propriedades "app.*" do application.yml.
 * Validadas no arranque: em produção, se faltar uma variável de ambiente, a app não arranca
 * e diz exatamente qual (em vez de um erro técnico confuso).
 */
@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Cors cors) {

    public record Jwt(String secret, int expirationDays) {
        public Jwt {
            if (secret == null || secret.contains("${") || secret.length() < 32) {
                throw new IllegalStateException(
                        "Defina a variável JWT_SECRET com pelo menos 32 caracteres aleatórios (ver DEPLOY.md)");
            }
        }
    }

    public record Cors(List<String> allowedOrigins) {
        public Cors {
            if (allowedOrigins == null || allowedOrigins.isEmpty()
                    || allowedOrigins.stream().anyMatch(o -> o.isBlank() || o.contains("${"))) {
                throw new IllegalStateException(
                        "Defina a variável CORS_ORIGINS com o endereço do site, ex.: https://carrinho.vercel.app (ver DEPLOY.md)");
            }
        }
    }
}
