package com.apiforge.backend.controller;

import com.apiforge.backend.service.ApiExecutionService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.net.http.HttpTimeoutException;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ApiExecutionController {

    private final ApiExecutionService service;

    public ApiExecutionController(ApiExecutionService service) {
        this.service = service;
    }

    public record ExecutionRequest(

        @NotBlank
        @Pattern(regexp = "GET|POST|PUT|PATCH|DELETE")
        String method,

        @NotBlank
        @Size(max = 2048)
        String url,

        @Size(max = 100000)
        String body

    ) {}

    @PostMapping("/execute")
    public Map<String, Object> execute(
            @Valid @RequestBody ExecutionRequest request) {

        try {

            return service.execute(
                request.method(),
                request.url(),
                request.body()
            );

        } catch (IllegalArgumentException e) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid or unsupported request"
            );

        } catch (HttpTimeoutException e) {

            throw new ResponseStatusException(
                HttpStatus.GATEWAY_TIMEOUT,
                "External API timed out"
            );

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Request interrupted"
            );

        } catch (Exception e) {

            throw new ResponseStatusException(
                HttpStatus.BAD_GATEWAY,
                "External API execution failed"
            );
        }
    }
}
