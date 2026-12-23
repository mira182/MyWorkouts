package com.workouts.myworkouts.model.dto.workout.projections;

import java.time.LocalDate;

public record ExerciseLastUsedDto(Long exerciseId, LocalDate lastUsed) {
}
