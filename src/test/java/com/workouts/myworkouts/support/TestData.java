package com.workouts.myworkouts.support;

import com.workouts.myworkouts.model.dto.exercise.ExerciseDto;
import com.workouts.myworkouts.model.dto.workout.WorkoutDto;
import com.workouts.myworkouts.model.dto.workout.WorkoutExerciseDto;
import com.workouts.myworkouts.model.dto.workout.WorkoutSetDto;
import com.workouts.myworkouts.model.entity.exercise.Exercise;
import com.workouts.myworkouts.model.entity.workout.Workout;
import com.workouts.myworkouts.model.entity.workout.WorkoutExercise;
import com.workouts.myworkouts.model.entity.workout.WorkoutSet;
import com.workouts.myworkouts.model.enums.ExerciseCategory;
import com.workouts.myworkouts.model.enums.ExerciseType;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public final class TestData {

    private TestData() {
    }

    public static Exercise exercise(long id, String name) {
        final Exercise exercise = new Exercise();
        exercise.setId(id);
        exercise.setName(name);
        exercise.setCategory(ExerciseCategory.CHEST);
        exercise.setType(ExerciseType.WEIGHTED_REPS);
        return exercise;
    }

    public static ExerciseDto exerciseDto(Long id, String name) {
        final ExerciseDto exercise = new ExerciseDto();
        exercise.setId(id);
        exercise.setName(name);
        exercise.setCategory(ExerciseCategory.CHEST);
        exercise.setType(ExerciseType.WEIGHTED_REPS);
        exercise.setSecondaryMuscles(List.of());
        return exercise;
    }

    public static WorkoutSet workoutSet(int reps, double weight) {
        final WorkoutSet set = new WorkoutSet();
        set.setReps(reps);
        set.setWeight(weight);
        return set;
    }

    public static WorkoutSet timedWorkoutSet(int duration, int distance) {
        final WorkoutSet set = new WorkoutSet();
        set.setDuration(duration);
        set.setDistance(distance);
        return set;
    }

    public static WorkoutSetDto workoutSetDto(int reps, double weight) {
        final WorkoutSetDto set = new WorkoutSetDto();
        set.setReps(reps);
        set.setWeight(weight);
        return set;
    }

    public static WorkoutExercise workoutExercise(Long id, Exercise exercise, WorkoutSet... sets) {
        final WorkoutExercise workoutExercise = new WorkoutExercise();
        workoutExercise.setId(id);
        workoutExercise.setExercise(exercise);
        List.of(sets).forEach(workoutExercise::addWorkoutSet);
        return workoutExercise;
    }

    public static WorkoutExerciseDto workoutExerciseDto(Long id, ExerciseDto exercise, WorkoutSetDto... sets) {
        final WorkoutExerciseDto workoutExercise = new WorkoutExerciseDto();
        workoutExercise.setId(id);
        workoutExercise.setExercise(exercise);
        workoutExercise.setWorkoutSets(new ArrayList<>(List.of(sets)));
        return workoutExercise;
    }

    public static Workout workout(long id, LocalDate date, WorkoutExercise... exercises) {
        final Workout workout = new Workout();
        workout.setId(id);
        workout.setDate(date);
        List.of(exercises).forEach(workout::addWorkoutExercise);
        return workout;
    }

    public static WorkoutDto workoutDto(LocalDate date, WorkoutExerciseDto... exercises) {
        return WorkoutDto.builder()
                .date(date)
                .workoutExercises(new ArrayList<>(List.of(exercises)))
                .build();
    }
}
