package com.apiforge.backend.repository;

import com.apiforge.backend.model.SavedRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SavedRequestRepository
        extends JpaRepository<SavedRequest, Long> {

    List<SavedRequest>
        findByCollection_IdOrderByCreatedAtDesc(Long collectionId);

    void deleteByCollection_Id(Long collectionId);
}
