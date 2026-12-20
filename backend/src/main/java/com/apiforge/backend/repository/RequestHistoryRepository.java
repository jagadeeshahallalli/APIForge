package com.apiforge.backend.repository;

import com.apiforge.backend.model.RequestHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RequestHistoryRepository
        extends JpaRepository<RequestHistory, Long> {

    List<RequestHistory> findTop100ByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    Optional<RequestHistory> findByIdAndOwnerId(Long id, Long ownerId);

    void deleteByOwnerId(Long ownerId);
}
