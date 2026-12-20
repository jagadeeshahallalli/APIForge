package com.apiforge.backend.controller;

import com.apiforge.backend.service.AuthService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    public record RegisterInput(

        @NotBlank
        @Size(max = 100)
        String name,

        @NotBlank
        @Email
        @Size(max = 254)
        String email,

        @NotBlank
        @Size(min = 8, max = 72)
        String password

    ) {}

    public record LoginInput(

        @NotBlank
        @Email
        @Size(max = 254)
        String email,

        @NotBlank
        @Size(min = 8, max = 72)
        String password

    ) {}

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthService.AuthResponse register(
            @Valid @RequestBody RegisterInput input) {

        return auth.register(
            input.name(),
            input.email(),
            input.password()
        );
    }

    @PostMapping("/login")
    public AuthService.AuthResponse login(
            @Valid @RequestBody LoginInput input) {

        return auth.login(
            input.email(),
            input.password()
        );
    }
}
