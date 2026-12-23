package com.workouts.myworkouts.model.mapper;

import com.workouts.myworkouts.model.dto.workout.WorkoutExerciseDto;
import com.workouts.myworkouts.support.TestMappers;
import org.junit.jupiter.api.Test;

import static com.workouts.myworkouts.support.TestData.exerciseDto;
import static com.workouts.myworkouts.support.TestData.workoutExerciseDto;
import static com.workouts.myworkouts.support.TestData.workoutSetDto;
import static org.assertj.core.api.Assertions.assertThat;

class WorkoutExerciseMapperTest {

    private final WorkoutExerciseMapper mapper = TestMappers.workoutExerciseMapper();

    @Test
    void chartValuesAreCalculatedFromTheSets() {
        final WorkoutExerciseDto squat = workoutExerciseDto(1L, exerciseDto(1L, "Squat"),
                workoutSetDto(3, 120), workoutSetDto(10, 100), workoutSetDto(15, 50));

        assertThat(mapper.workoutExerciseWeightMax(squat)).isEqualByComparingTo("120");
        assertThat(mapper.workoutExerciseRepsMax(squat)).isEqualByComparingTo("15");
        assertThat(mapper.workoutExerciseVolumeMax(squat)).isEqualByComparingTo("1000");
        assertThat(mapper.workoutExerciseReps(squat)).isEqualByComparingTo("28");
        assertThat(mapper.workoutExerciseVolume(squat)).isEqualByComparingTo("2110");
    }

    @Test
    void chartValuesAreZeroWithoutSets() {
        final WorkoutExerciseDto squat = workoutExerciseDto(1L, exerciseDto(1L, "Squat"));

        assertThat(mapper.workoutExerciseWeightMax(squat)).isZero();
        assertThat(mapper.workoutExerciseRepsMax(squat)).isZero();
        assertThat(mapper.workoutExerciseVolumeMax(squat)).isZero();
        assertThat(mapper.workoutExerciseReps(squat)).isZero();
        assertThat(mapper.workoutExerciseVolume(squat)).isZero();
    }
}
