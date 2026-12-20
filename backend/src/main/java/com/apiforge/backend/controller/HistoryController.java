package com.apiforge.backend.controller;

import com.apiforge.backend.model.RequestHistory;
import com.apiforge.backend.repository.RequestHistoryRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/history")
public class HistoryController {

    private final RequestHistoryRepository repository;

    public HistoryController(RequestHistoryRepository repository) {
        this.repository = repository;
    }

    public record HistoryInput(
        @NotBlank
        @Pattern(regexp = "GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS")
        String method,

        @NotBlank
        @Size(max = 2048)
        String url,

        @Min(100) @Max(599)
        int statusCode,

        @PositiveOrZero
        long responseTime,

        @PositiveOrZero
        long responseSize
    ) {}

    @GetMapping
    public List<RequestHistory> getHistory(@AuthenticationPrincipal Jwt jwt) {
        return repository.findTop100ByOwnerIdOrderByCreatedAtDesc(Long.valueOf(jwt.getSubject()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RequestHistory saveHistory(
            @Valid @RequestBody HistoryInput input, @AuthenticationPrincipal Jwt jwt) {

        String safeUrl;

        try {
            URI uri = URI.create(input.url());

            if (uri.getHost() == null ||
                !("http".equalsIgnoreCase(uri.getScheme()) ||
                  "https".equalsIgnoreCase(uri.getScheme()))) {
                throw new IllegalArgumentException();
            }

            safeUrl = new URI(
                uri.getScheme(),
                null,
                uri.getHost(),
                uri.getPort(),
                uri.getPath(),
                null,
                null
            ).toString();

        } catch (Exception e) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Invalid URL");
        }

        RequestHistory history = new RequestHistory(
            input.method(),
            safeUrl,
            input.statusCode(),
            input.responseTime(),
            input.responseSize()
        );

        history.setOwnerId(Long.valueOf(jwt.getSubject()));
        return repository.save(history);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteHistory(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        if (repository.findByIdAndOwnerId(id, Long.valueOf(jwt.getSubject())).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        repository.deleteById(id);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void clearHistory(@AuthenticationPrincipal Jwt jwt) {
        repository.deleteByOwnerId(Long.valueOf(jwt.getSubject()));
    }
}

