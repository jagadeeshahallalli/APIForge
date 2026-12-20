package com.apiforge.backend.service;

import com.apiforge.backend.model.AppUser;
import com.apiforge.backend.repository.AppUserRepository;

import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;

import java.time.Instant;
import java.util.Locale;
import java.nio.charset.StandardCharsets;

@Service
public class AuthService {

    private final AppUserRepository users;
    private final PasswordEncoder passwords;
    private final JwtEncoder encoder;
    private final String dummyHash;

    public AuthService(
            AppUserRepository users,
            PasswordEncoder passwords,
            JwtEncoder encoder) {

        this.users = users;
        this.passwords = passwords;
        this.encoder = encoder;
        this.dummyHash = passwords.encode("unused-dummy-password");
    }

    public record AuthResponse(
        Long id,
        String name,
        String email,
        String token
    ) {}

    public AuthResponse register(
            String name,
            String email,
            String password) {

        email = email.trim().toLowerCase(Locale.ROOT);

        validatePassword(password);

        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Email already registered");
        }

        AppUser user;

        try {
            user = users.saveAndFlush(
                new AppUser(
                    name.trim(),
                    email,
                    passwords.encode(password)
                )
            );
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Unable to register account");
        }

        return createToken(user);
    }

    public AuthResponse login(
            String email,
            String password) {

        email = email.trim().toLowerCase(Locale.ROOT);

        validatePassword(password);

        AppUser user = users.findByEmail(email)
            .orElse(null);

        String hash = user == null
            ? dummyHash : user.passwordHash();

        boolean valid = passwords.matches(password, hash);

        if (user == null || !valid) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid email or password");
        }

        return createToken(user);
    }

    private void validatePassword(String password) {

        if (password.length() < 8 ||
            password.getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid password length");
        }
    }

    private AuthResponse createToken(AppUser user) {

        Instant now = Instant.now();

        JwtClaimsSet claims = JwtClaimsSet.builder()
            .issuer("APIForge")
            .subject(user.getId().toString())
            .issuedAt(now)
            .expiresAt(now.plusSeconds(3600))
            .build();

        JwsHeader header = JwsHeader
            .with(MacAlgorithm.HS256)
            .build();

        String token = encoder.encode(
            JwtEncoderParameters.from(header, claims)
        ).getTokenValue();

        return new AuthResponse(
            user.getId(),
            user.getName(),
            user.getEmail(),
            token
        );
    }
}
