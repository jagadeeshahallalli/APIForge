package com.apiforge.backend.repository;

import com.apiforge.backend.model.ApiCollection;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ApiCollectionRepository
        extends JpaRepository<ApiCollection, Long> {

    List<ApiCollection> findAllByOwnerId(Long ownerId);

    Optional<ApiCollection> findByIdAndOwnerId(
        Long id, Long ownerId
    );
}
