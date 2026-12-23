package com.workouts.myworkouts.repository.exercise;

import com.workouts.myworkouts.model.entity.exercise.Exercise;
import com.workouts.myworkouts.model.enums.ExerciseCategory;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ExerciseRepository extends JpaRepository<Exercise, Long> {

    @Override
    @EntityGraph(attributePaths = "pictures")
    List<Exercise> findAll();

    Optional<Exercise> findExerciseByName(String name);

    @EntityGraph(attributePaths = "pictures")
    Collection<Exercise> findByCategory(ExerciseCategory category);
}
