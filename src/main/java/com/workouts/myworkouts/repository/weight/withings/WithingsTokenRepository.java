package com.workouts.myworkouts.repository.weight.withings;

import com.workouts.myworkouts.model.entity.withings.WithingsToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface WithingsTokenRepository extends JpaRepository<WithingsToken, Long> {

    Optional<WithingsToken> findTopByOrderByIdDesc();
}
