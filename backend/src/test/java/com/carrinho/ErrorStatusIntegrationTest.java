package com.carrinho;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Com o servidor a sério (o MockMvc não passa pela página de erro do Spring):
 * um erro num pedido com sessão válida tem de manter o seu estado (ex.: 404) e não virar 401,
 * porque a app trata o 401 como "sessão expirada".
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.datasource.url=jdbc:h2:mem:errortest;DB_CLOSE_DELAY=-1")
class ErrorStatusIntegrationTest {

    @LocalServerPort
    int port;

    @Autowired
    ObjectMapper json;

    private final HttpClient http = HttpClient.newHttpClient();

    @Test
    void missingRouteWithValidSessionIsNotFoundNotUnauthorized() throws Exception {
        HttpResponse<String> registered = send(HttpRequest.newBuilder(uri("/api/auth/register"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"username\":\"rui\",\"password\":\"segredo123\"}")));
        assertEquals(201, registered.statusCode());
        String token = json.readTree(registered.body()).get("token").asText();

        // Rota que não existe, com sessão válida: 404 (antes chegava como 401 e a app saía da sessão)
        assertEquals(404, send(HttpRequest.newBuilder(uri("/api/rota-que-nao-existe"))
                .header("Authorization", "Bearer " + token).GET()).statusCode());

        // Sem sessão continua a ser 401
        assertEquals(401, send(HttpRequest.newBuilder(uri("/api/rota-que-nao-existe")).GET()).statusCode());
        assertEquals(401, send(HttpRequest.newBuilder(uri("/api/me")).GET()).statusCode());

        // Com sessão válida, /api/me responde
        assertEquals(200, send(HttpRequest.newBuilder(uri("/api/me"))
                .header("Authorization", "Bearer " + token).GET()).statusCode());
    }

    private URI uri(String path) {
        return URI.create("http://localhost:" + port + path);
    }

    private HttpResponse<String> send(HttpRequest.Builder request) throws Exception {
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
}
