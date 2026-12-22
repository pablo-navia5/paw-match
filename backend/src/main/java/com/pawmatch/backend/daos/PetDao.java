package com.pawmatch.backend.daos;

import com.pawmatch.backend.models.PetModel;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PetDao extends JpaRepository<PetModel,Long> {

    List<PetModel> findByShelterId(Long id);

    @Query("SELECT p FROM pet p WHERE p.status = 'AVAILABLE' AND p.id NOT IN (SELECT pi.petId FROM interaction pi WHERE pi.userId = :userId)")
    List<PetModel> findUnseenPetsForUser(@Param("userId") Long userId);

    @Query("""
        SELECT p FROM pet p
        WHERE p.status = 'AVAILABLE'
          AND (:lastId IS NULL OR p.id > :lastId)
          AND NOT EXISTS (
              SELECT 1 FROM interaction pi
              WHERE pi.userId = :userId AND pi.petId = p.id
          )
          AND (
              (CASE WHEN :species IS NULL OR LOWER(p.species) = LOWER(:species) THEN 1 ELSE 0 END)
            + (CASE WHEN :minAge IS NULL OR p.age >= :minAge THEN 1 ELSE 0 END)
            + (CASE WHEN :maxAge IS NULL OR p.age <= :maxAge THEN 1 ELSE 0 END)
          ) >= :minScore
        ORDER BY p.id ASC
    """)
    List<PetModel> findSwipeFeedForUser(
            @Param("userId") Long userId,
            @Param("species") String species,
            @Param("minAge") Integer minAge,
            @Param("maxAge") Integer maxAge,
            @Param("minScore") int minScore,
            @Param("lastId") Long lastId,
            Pageable pageable
    );
}
