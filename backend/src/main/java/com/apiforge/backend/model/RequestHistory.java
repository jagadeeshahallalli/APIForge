package com.apiforge.backend.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "request_history")
public class RequestHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_id")
    private Long ownerId;

    @Column(nullable = false, length = 10)
    private String method;

    @Column(nullable = false, length = 2048)
    private String url;

    private int statusCode;
    private long responseTime;
    private long responseSize;
    private Instant createdAt;

    public RequestHistory() {
    }

    public RequestHistory(String method, String url,
                          int statusCode, long responseTime,
                          long responseSize) {
        this.method = method;
        this.url = url;
        this.statusCode = statusCode;
        this.responseTime = responseTime;
        this.responseSize = responseSize;
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Long getOwnerId() {
        return ownerId;
    }

    public void setOwnerId(Long ownerId) {
        this.ownerId = ownerId;
    }

    public String getMethod() {
        return method;
    }

    public String getUrl() {
        return url;
    }

    public int getStatusCode() {
        return statusCode;
    }

    public long getResponseTime() {
        return responseTime;
    }

    public long getResponseSize() {
        return responseSize;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
