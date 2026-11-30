package com.carrinho.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Propriedades "app.*" do application.yml. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Cors cors) {

    public record Jwt(String secret, int expirationDays) {
    }

    public record Cors(List<String> allowedOrigins) {
    }
}
