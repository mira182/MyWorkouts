package com.workouts.myworkouts.service.workout;

import com.workouts.myworkouts.exceptions.WorkoutNotFoundException;
import com.workouts.myworkouts.model.dto.workout.WorkoutDto;
import com.workouts.myworkouts.model.dto.workout.WorkoutExerciseDto;
import com.workouts.myworkouts.model.dto.workout.projections.WorkoutExerciseDateDto;
import com.workouts.myworkouts.model.entity.workout.Workout;
import com.workouts.myworkouts.model.entity.workout.WorkoutExercise;
import com.workouts.myworkouts.model.entity.workout.WorkoutSet;
import com.workouts.myworkouts.repository.workout.WorkoutExerciseRepository;
import com.workouts.myworkouts.repository.workout.WorkoutRepository;
import com.workouts.myworkouts.support.TestMappers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.workouts.myworkouts.support.TestData.exercise;
import static com.workouts.myworkouts.support.TestData.exerciseDto;
import static com.workouts.myworkouts.support.TestData.workout;
import static com.workouts.myworkouts.support.TestData.workoutExercise;
import static com.workouts.myworkouts.support.TestData.workoutExerciseDto;
import static com.workouts.myworkouts.support.TestData.workoutSet;
import static com.workouts.myworkouts.support.TestData.workoutSetDto;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.entry;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkoutExerciseServiceImplTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    private static final LocalDate TOMORROW = LocalDate.of(2026, 3, 11);

    @Mock
    private WorkoutRepository workoutRepository;

    @Mock
    private WorkoutExerciseRepository workoutExerciseRepository;

    @Mock
    private WorkoutService workoutService;

    private WorkoutExerciseServiceImpl workoutExerciseService;

    @BeforeEach
    void setUp() {
        workoutExerciseService = new WorkoutExerciseServiceImpl(
                workoutRepository,
                workoutExerciseRepository,
                TestMappers.workoutExerciseMapper(),
                TestMappers.workoutSetMapper(),
                workoutService);
    }

    @Test
    void updatingReplacesTheSetsAndStaysOnTheSameDay() {
        final WorkoutExercise stored = workoutExercise(11L, exercise(5, "Bench Press"), workoutSet(8, 60), workoutSet(8, 60));
        final Workout today = workout(1, TODAY, stored);
        when(workoutExerciseRepository.findById(11L)).thenReturn(Optional.of(stored));
        when(workoutExerciseRepository.save(stored)).thenReturn(stored);

        final WorkoutExerciseDto result = workoutExerciseService.updateWorkout(edited(TODAY));

        assertThat(stored.getWorkout()).isSameAs(today);
        assertThat(stored.getWorkoutSets())
                .extracting(WorkoutSet::getReps, WorkoutSet::getWeight, WorkoutSet::getWorkoutExercise)
                .containsExactly(tuple(5, 80.0, stored), tuple(4, 82.5, stored), tuple(3, 85.0, stored));
        assertThat(result.getWorkoutSets()).hasSize(3);
        verifyNoInteractions(workoutRepository, workoutService);
    }

    @Test
    void changingTheDateMovesTheExerciseToTheWorkoutOfThatDay() {
        final WorkoutExercise stored = workoutExercise(11L, exercise(5, "Bench Press"), workoutSet(8, 60));
        workout(1, TODAY, stored);
        final Workout tomorrow = workout(2, TOMORROW, workoutExercise(12L, exercise(6, "Squat")));
        when(workoutExerciseRepository.findById(11L)).thenReturn(Optional.of(stored));
        when(workoutRepository.findByDate(TOMORROW)).thenReturn(Optional.of(tomorrow));

        workoutExerciseService.updateWorkout(edited(TOMORROW));

        assertThat(stored.getWorkout()).isSameAs(tomorrow);
        assertThat(tomorrow.getWorkoutExercises()).hasSize(2).contains(stored);
        assertThat(stored.getWorkoutSets()).hasSize(3);
        removesTheOldWorkoutOnlyAfterSaving(stored);
        verifyNoInteractions(workoutService);
    }

    @Test
    void changingTheDateToAnEmptyDayAsksForANewWorkoutThere() {
        final WorkoutExercise stored = workoutExercise(11L, exercise(5, "Bench Press"), workoutSet(8, 60));
        workout(1, TODAY, stored);
        final WorkoutExerciseDto edited = edited(TOMORROW);
        when(workoutExerciseRepository.findById(11L)).thenReturn(Optional.of(stored));
        when(workoutRepository.findByDate(TOMORROW)).thenReturn(Optional.empty());

        workoutExerciseService.updateWorkout(edited);

        final ArgumentCaptor<WorkoutDto> requested = ArgumentCaptor.forClass(WorkoutDto.class);
        verify(workoutService).addWorkoutExerciseToWorkout(requested.capture());
        assertThat(requested.getValue().getDate()).isEqualTo(TOMORROW);
        assertThat(requested.getValue().getWorkoutExercises()).containsExactly(edited);
        assertThat(stored.getWorkoutSets()).hasSize(3);
        removesTheOldWorkoutOnlyAfterSaving(stored);
    }

    @Test
    void updatingAnUnknownExerciseFails() {
        when(workoutExerciseRepository.findById(11L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> workoutExerciseService.updateWorkout(edited(TODAY)))
                .isInstanceOf(WorkoutNotFoundException.class);
        verify(workoutExerciseRepository, never()).save(any());
    }

    @Test
    void deletingOneOfSeveralExercisesKeepsTheWorkout() {
        final WorkoutExercise removed = workoutExercise(11L, exercise(5, "Bench Press"));
        final WorkoutExercise kept = workoutExercise(12L, exercise(6, "Squat"));
        final Workout workout = workout(1, TODAY, removed, kept);
        when(workoutExerciseRepository.findById(11L)).thenReturn(Optional.of(removed));

        workoutExerciseService.deleteWorkoutExercise(11);

        assertThat(workout.getWorkoutExercises()).containsExactly(kept);
        verify(workoutRepository).save(workout);
        verify(workoutRepository, never()).delete(any());
    }

    @Test
    void deletingTheLastExerciseDeletesTheWorkout() {
        final WorkoutExercise only = workoutExercise(11L, exercise(5, "Bench Press"));
        final Workout workout = workout(1, TODAY, only);
        when(workoutExerciseRepository.findById(11L)).thenReturn(Optional.of(only));

        workoutExerciseService.deleteWorkoutExercise(11);

        verify(workoutRepository).delete(workout);
        verify(workoutRepository, never()).save(any());
    }

    @Test
    void findByExerciseKeepsTheOrderOfTheDays() {
        when(workoutExerciseRepository.findByExerciseBetweenWorkoutDate("Squat", TODAY, TOMORROW)).thenReturn(List.of(
                new WorkoutExerciseDateDto(TOMORROW, workoutExercise(12L, exercise(6, "Squat"), workoutSet(5, 110))),
                new WorkoutExerciseDateDto(TODAY, workoutExercise(11L, exercise(6, "Squat"), workoutSet(5, 100)))));

        final Map<LocalDate, BigDecimal> weights = workoutExerciseService.findByExerciseBetweenDates("Squat", TODAY, TOMORROW,
                workoutExercise -> BigDecimal.valueOf(workoutExercise.getWorkoutSets().get(0).getWeight()));

        assertThat(weights).containsExactly(
                entry(TOMORROW, BigDecimal.valueOf(110.0)),
                entry(TODAY, BigDecimal.valueOf(100.0)));
    }

    private void removesTheOldWorkoutOnlyAfterSaving(WorkoutExercise moved) {
        final InOrder order = inOrder(workoutExerciseRepository, workoutRepository);
        order.verify(workoutExerciseRepository).save(moved);
        order.verify(workoutRepository).deleteIfEmpty(1);
    }

    private static WorkoutExerciseDto edited(LocalDate date) {
        final WorkoutExerciseDto edited = workoutExerciseDto(11L, exerciseDto(5L, "Bench Press"),
                workoutSetDto(5, 80), workoutSetDto(4, 82.5), workoutSetDto(3, 85));
        edited.setDate(date);
        return edited;
    }
}
