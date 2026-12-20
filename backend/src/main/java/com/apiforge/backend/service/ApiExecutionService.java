package com.apiforge.backend.service;

import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Set;

@Service
public class ApiExecutionService {

    private static final Set<String> ALLOWED_METHODS =
        Set.of("GET", "POST", "PUT", "PATCH", "DELETE");

    private static final int MAX_RESPONSE_SIZE = 1048576;

    private final HttpClient client = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .followRedirects(HttpClient.Redirect.NEVER)
        .build();

    public Map<String, Object> execute(
            String method,
            String url,
            String body) throws Exception {

        URI uri = URI.create(url);

        if (!ALLOWED_METHODS.contains(method)) {
            throw new IllegalArgumentException("Unsupported method");
        }

        if (!"https".equalsIgnoreCase(uri.getScheme())
                || !"jsonplaceholder.typicode.com"
                    .equalsIgnoreCase(uri.getHost())
                || uri.getUserInfo() != null
                || uri.getFragment() != null
                || (uri.getPort() != -1 && uri.getPort() != 443)) {

            throw new IllegalArgumentException(
                "Only the approved public test API is allowed");
        }

        HttpRequest.Builder builder = HttpRequest.newBuilder()
            .uri(uri)
            .timeout(Duration.ofSeconds(15))
            .header("Accept", "application/json");

        if (body != null && !body.isBlank()
                && !method.equals("GET")) {

            builder.header("Content-Type", "application/json");

            builder.method(method,
                HttpRequest.BodyPublishers.ofString(body));

        } else {

            builder.method(method,
                HttpRequest.BodyPublishers.noBody());
        }

        long start = System.nanoTime();

        HttpResponse<InputStream> response = client.send(
            builder.build(),
            HttpResponse.BodyHandlers.ofInputStream());

        byte[] bytes;

        try (InputStream stream = response.body()) {
            bytes = stream.readNBytes(MAX_RESPONSE_SIZE + 1);
        }

        if (bytes.length > MAX_RESPONSE_SIZE) {
            throw new IllegalArgumentException(
                "Response exceeds the 1 MB limit");
        }

        long duration =
            (System.nanoTime() - start) / 1000000;

        return Map.of(
            "statusCode", response.statusCode(),
            "responseTime", duration,
            "responseSize", bytes.length,
            "body", new String(bytes, StandardCharsets.UTF_8),
            "headers", response.headers().map()
        );
    }
}
