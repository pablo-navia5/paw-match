package com.pawmatch.backend.services;

import com.pawmatch.backend.models.MatchModel;

import java.util.List;
import java.util.Optional;

public interface MatchService {

    List<MatchModel> getAllMatcherByShelterId(Long shelterId);

    List<MatchModel> getAllMatchesByUserId(Long userId);

    void updateMatchStatus(Long matchId, String newStatus);

    List<MatchModel> getAllMatchesByPetId(Long petId);

    Optional<MatchModel> getById(Long matchId);
}
