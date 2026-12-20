package com.apiforge.backend.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "saved_requests")
public class SavedRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "collection_id", nullable = false)
    private ApiCollection collection;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 10)
    private String method;

    @Column(nullable = false, length = 2048)
    private String url;

    private Instant createdAt;

    public SavedRequest() {}

    public SavedRequest(ApiCollection collection,
                        String name,
                        String method,
                        String url) {

        this.collection = collection;
        this.name = name;
        this.method = method;
        this.url = url;
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getCollectionId() {
        return collection.getId();
    }

    public String getName() {
        return name;
    }

    public String getMethod() {
        return method;
    }

    public String getUrl() {
        return url;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
