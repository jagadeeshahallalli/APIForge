package com.apiforge.backend.controller;

import com.apiforge.backend.model.ApiCollection;
import com.apiforge.backend.model.SavedRequest;
import com.apiforge.backend.repository.ApiCollectionRepository;
import com.apiforge.backend.repository.SavedRequestRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/collections")
public class CollectionController {

    private final ApiCollectionRepository collections;
    private final SavedRequestRepository requests;

    public CollectionController(
            ApiCollectionRepository collections,
            SavedRequestRepository requests) {

        this.collections = collections;
        this.requests = requests;
    }

    public record CollectionInput(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 500) String description
    ) {}

    public record RequestInput(
        @NotBlank @Size(max = 100) String name,

        @NotBlank
        @Pattern(regexp = "GET|POST|PUT|PATCH|DELETE")
        String method,

        @NotBlank @Size(max = 2048) String url
    ) {}

    private ApiCollection findCollection(Long id, Jwt jwt) {
        return collections.findByIdAndOwnerId(id, Long.valueOf(jwt.getSubject()))
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Collection not found"));
    }

    @GetMapping
    public List<ApiCollection> getCollections(@AuthenticationPrincipal Jwt jwt) {
        return collections.findAllByOwnerId(Long.valueOf(jwt.getSubject()));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiCollection createCollection(
            @Valid @RequestBody CollectionInput input, @AuthenticationPrincipal Jwt jwt) {

        ApiCollection collection = new ApiCollection(
            input.name().trim(),
            input.description()
        );

        collection.setOwnerId(Long.valueOf(jwt.getSubject()));

        return collections.save(collection);
    }

    @DeleteMapping("/{id}")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCollection(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {

        findCollection(id, jwt);
        requests.deleteByCollection_Id(id);
        collections.deleteById(id);
    }

    @GetMapping("/{id}/requests")
    public List<SavedRequest> getRequests(
            @PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {

        findCollection(id, jwt);

        return requests
            .findByCollection_IdOrderByCreatedAtDesc(id);
    }

    @PostMapping("/{id}/requests")
    @ResponseStatus(HttpStatus.CREATED)
    public SavedRequest saveRequest(
            @PathVariable Long id,
            @Valid @RequestBody RequestInput input, @AuthenticationPrincipal Jwt jwt) {

        ApiCollection collection = findCollection(id, jwt);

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

        return requests.save(
            new SavedRequest(
                collection,
                input.name().trim(),
                input.method(),
                safeUrl
            )
        );
    }

    @DeleteMapping("/{id}/requests/{requestId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRequest(
            @PathVariable Long id,
            @PathVariable Long requestId, @AuthenticationPrincipal Jwt jwt) {

        findCollection(id, jwt);

        SavedRequest request = requests.findById(requestId)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND));

        if (!request.getCollectionId().equals(id)) {
            throw new ResponseStatusException(
                HttpStatus.NOT_FOUND);
        }

        requests.delete(request);
    }
}

