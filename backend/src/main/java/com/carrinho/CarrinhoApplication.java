package com.carrinho;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

// A autenticação é feita por JWT (ver auth/), por isso não usamos o utilizador em memória do Spring.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
@ConfigurationPropertiesScan
public class CarrinhoApplication {

    public static void main(String[] args) {
        SpringApplication.run(CarrinhoApplication.class, args);
    }
}
