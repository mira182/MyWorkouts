package com.workouts.myworkouts.service.workout;

import com.workouts.myworkouts.exceptions.ExerciseNotFoundException;
import com.workouts.myworkouts.exceptions.WorkoutNotFoundException;
import com.workouts.myworkouts.model.dto.export.ExerciseExportDto;
import com.workouts.myworkouts.model.dto.export.WorkoutExerciseExportDto;
import com.workouts.myworkouts.model.dto.export.WorkoutSetExportDto;
import com.workouts.myworkouts.model.dto.workout.WorkoutDto;
import com.workouts.myworkouts.model.entity.exercise.Exercise;
import com.workouts.myworkouts.model.entity.workout.Workout;
import com.workouts.myworkouts.model.entity.workout.WorkoutExercise;
import com.workouts.myworkouts.model.entity.workout.WorkoutSet;
import com.workouts.myworkouts.repository.exercise.ExerciseRepository;
import com.workouts.myworkouts.repository.workout.WorkoutExerciseRepository;
import com.workouts.myworkouts.repository.workout.WorkoutRepository;
import com.workouts.myworkouts.support.TestMappers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static com.workouts.myworkouts.support.TestData.exercise;
import static com.workouts.myworkouts.support.TestData.exerciseDto;
import static com.workouts.myworkouts.support.TestData.timedWorkoutSet;
import static com.workouts.myworkouts.support.TestData.workout;
import static com.workouts.myworkouts.support.TestData.workoutDto;
import static com.workouts.myworkouts.support.TestData.workoutExercise;
import static com.workouts.myworkouts.support.TestData.workoutExerciseDto;
import static com.workouts.myworkouts.support.TestData.workoutSet;
import static com.workouts.myworkouts.support.TestData.workoutSetDto;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkoutServiceImplTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    private static final LocalDate LAST_WEEK = LocalDate.of(2026, 3, 3);

    @Mock
    private WorkoutRepository workoutRepository;

    @Mock
    private WorkoutExerciseRepository workoutExerciseRepository;

    @Mock
    private ExerciseRepository exerciseRepository;

    private WorkoutServiceImpl workoutService;

    @BeforeEach
    void setUp() {
        workoutService = new WorkoutServiceImpl(
                workoutRepository,
                workoutExerciseRepository,
                TestMappers.workoutExerciseMapper(),
                TestMappers.workoutExerciseExportMapper(exerciseRepository),
                TestMappers.workoutMapper());
    }

    @Test
    void findByDateReturnsNullWhenThereIsNoWorkout() {
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.empty());

        assertThat(workoutService.findByDate(TODAY)).isNull();
    }

    @Test
    void findByDateReturnsTheWorkoutWithItsExercisesAndSets() {
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.of(
                workout(1, TODAY, workoutExercise(11L, exercise(5, "Bench Press"), workoutSet(8, 60)))));

        final WorkoutDto found = workoutService.findByDate(TODAY);

        assertThat(found.getDate()).isEqualTo(TODAY);
        assertThat(found.getWorkoutExercises()).singleElement().satisfies(workoutExercise -> {
            assertThat(workoutExercise.getExercise().getName()).isEqualTo("Bench Press");
            assertThat(workoutExercise.getWorkoutSets()).singleElement().satisfies(set -> {
                assertThat(set.getReps()).isEqualTo(8);
                assertThat(set.getWeight()).isEqualTo(60);
            });
        });
    }

    @Test
    void addingToADayWithAWorkoutKeepsTheExistingExercises() {
        final Workout existing = workout(1, TODAY,
                workoutExercise(11L, exercise(5, "Bench Press"), workoutSet(8, 60)));
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.of(existing));
        when(workoutRepository.save(existing)).thenReturn(existing);

        final WorkoutDto result = workoutService.addWorkoutExerciseToWorkout(
                workoutDto(TODAY, workoutExerciseDto(null, exerciseDto(6L, "Squat"), workoutSetDto(5, 100))));

        assertThat(result.getId()).isEqualTo(1);
        assertThat(result.getWorkoutExercises())
                .extracting(workoutExercise -> workoutExercise.getExercise().getName())
                .containsExactly("Bench Press", "Squat");
        assertThat(existing.getWorkoutExercises()).allSatisfy(workoutExercise ->
                assertThat(workoutExercise.getWorkout()).isSameAs(existing));
    }

    @Test
    void addingToAnEmptyDayCreatesAWorkoutWithLinkedExercisesAndSets() {
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.empty());

        workoutService.addWorkoutExerciseToWorkout(
                workoutDto(TODAY, workoutExerciseDto(null, exerciseDto(6L, "Squat"), workoutSetDto(5, 100))));

        final Workout saved = savedWorkout();
        assertThat(saved.getDate()).isEqualTo(TODAY);
        assertThat(saved.getWorkoutExercises()).singleElement().satisfies(workoutExercise -> {
            assertThat(workoutExercise.getWorkout()).isSameAs(saved);
            assertThat(workoutExercise.getExercise().getId()).isEqualTo(6);
            assertThat(workoutExercise.getWorkoutSets()).singleElement().satisfies(set ->
                    assertThat(set.getWorkoutExercise()).isSameAs(workoutExercise));
        });
    }

    @Test
    void movingAStoredExerciseToAnEmptyDayReusesTheStoredExercise() {
        final WorkoutExercise stored = workoutExercise(11L, exercise(5, "Bench Press"), workoutSet(8, 60));
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.empty());
        when(workoutExerciseRepository.findById(11L)).thenReturn(Optional.of(stored));

        workoutService.addWorkoutExerciseToWorkout(
                workoutDto(TODAY, workoutExerciseDto(11L, exerciseDto(5L, "Bench Press"))));

        final Workout saved = savedWorkout();
        assertThat(saved.getWorkoutExercises()).containsExactly(stored);
        assertThat(stored.getWorkout()).isSameAs(saved);
    }

    @Test
    void copyLastWorkoutCopiesEveryValueOfEverySet() {
        final Exercise benchPress = exercise(5, "Bench Press");
        final Exercise plank = exercise(6, "Plank");
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.empty());
        when(workoutRepository.findFirstByDateLessThanOrderByDateDesc(TODAY)).thenReturn(Optional.of(
                workout(1, LAST_WEEK,
                        workoutExercise(11L, benchPress, workoutSet(8, 60), workoutSet(6, 62.5)),
                        workoutExercise(12L, plank, timedWorkoutSet(90, 15)))));

        workoutService.copyLastWorkout(TODAY);

        final Workout copy = savedWorkout();
        assertThat(copy.getDate()).isEqualTo(TODAY);
        assertThat(copy.getWorkoutExercises()).extracting(WorkoutExercise::getExercise)
                .containsExactly(benchPress, plank);
        assertThat(copy.getWorkoutExercises().get(0).getWorkoutSets())
                .extracting(WorkoutSet::getReps, WorkoutSet::getWeight)
                .containsExactly(tuple(8, 60.0), tuple(6, 62.5));
        assertThat(copy.getWorkoutExercises().get(1).getWorkoutSets())
                .extracting(WorkoutSet::getDuration, WorkoutSet::getDistance)
                .containsExactly(tuple(90, 15));
    }

    @Test
    void copyLastWorkoutLeavesTheSourceUntouchedAndCreatesNewRows() {
        final WorkoutExercise sourceExercise = workoutExercise(11L, exercise(5, "Bench Press"), workoutSet(8, 60));
        final Workout source = workout(1, LAST_WEEK, sourceExercise);
        source.setNote("Felt strong");
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.empty());
        when(workoutRepository.findFirstByDateLessThanOrderByDateDesc(TODAY)).thenReturn(Optional.of(source));

        workoutService.copyLastWorkout(TODAY);

        final Workout copy = savedWorkout();
        assertThat(copy.getId()).isNull();
        assertThat(copy.getNote()).isNull();
        assertThat(copy.getWorkoutExercises()).singleElement().satisfies(exerciseCopy -> {
            assertThat(exerciseCopy).isNotSameAs(sourceExercise);
            assertThat(exerciseCopy.getId()).isNull();
        });
        assertThat(source.getDate()).isEqualTo(LAST_WEEK);
        assertThat(source.getWorkoutExercises()).containsExactly(sourceExercise);
        assertThat(sourceExercise.getWorkout()).isSameAs(source);
        assertThat(sourceExercise.getWorkoutSets()).hasSize(1);
    }

    @Test
    void copyLastWorkoutRefusesToOverwriteAnExistingWorkout() {
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.of(workout(1, TODAY)));

        assertThatThrownBy(() -> workoutService.copyLastWorkout(TODAY))
                .isInstanceOf(IllegalStateException.class);
        verify(workoutRepository, never()).save(any());
    }

    @Test
    void copyLastWorkoutFailsWhenThereIsNoEarlierWorkout() {
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.empty());
        when(workoutRepository.findFirstByDateLessThanOrderByDateDesc(TODAY)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> workoutService.copyLastWorkout(TODAY))
                .isInstanceOf(WorkoutNotFoundException.class);
        verify(workoutRepository, never()).save(any());
    }

    @Test
    void updateNoteChangesOnlyTheNote() {
        final Workout workout = workout(1, TODAY, workoutExercise(11L, exercise(5, "Bench Press")));
        when(workoutRepository.findById(1L)).thenReturn(Optional.of(workout));

        workoutService.updateNote(1, "Shoulder hurts");

        assertThat(workout.getNote()).isEqualTo("Shoulder hurts");
        assertThat(workout.getWorkoutExercises()).hasSize(1);
    }

    @Test
    void updateNoteFailsForAnUnknownWorkout() {
        when(workoutRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> workoutService.updateNote(1, "Note"))
                .isInstanceOf(WorkoutNotFoundException.class);
    }

    @Test
    void importAddsToTheWorkoutOfTheSameDay() {
        final Workout existing = workout(1, TODAY, workoutExercise(11L, exercise(5, "Bench Press")));
        final Exercise squat = exercise(6, "Squat");
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.of(existing));
        when(exerciseRepository.findExerciseByName("Squat")).thenReturn(Optional.of(squat));

        workoutService.importWorkoutExercises(exportedExercise("Squat"));

        verify(workoutRepository).save(existing);
        assertThat(existing.getWorkoutExercises()).hasSize(2);
        assertThat(existing.getWorkoutExercises().get(1).getExercise()).isSameAs(squat);
        assertThat(existing.getWorkoutExercises().get(1).getWorkoutSets()).singleElement().satisfies(set -> {
            assertThat(set.getReps()).isEqualTo(5);
            assertThat(set.getWeight()).isEqualTo(100);
        });
    }

    @Test
    void importCreatesAWorkoutForANewDay() {
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.empty());
        when(exerciseRepository.findExerciseByName("Squat")).thenReturn(Optional.of(exercise(6, "Squat")));

        workoutService.importWorkoutExercises(exportedExercise("Squat"));

        final Workout saved = savedWorkout();
        assertThat(saved.getDate()).isEqualTo(TODAY);
        assertThat(saved.getWorkoutExercises()).hasSize(1);
    }

    @Test
    void importFailsForAnUnknownExercise() {
        when(workoutRepository.findByDate(TODAY)).thenReturn(Optional.empty());
        when(exerciseRepository.findExerciseByName("Squat")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> workoutService.importWorkoutExercises(exportedExercise("Squat")))
                .isInstanceOf(ExerciseNotFoundException.class);
        verify(workoutRepository, never()).save(any());
    }

    private Workout savedWorkout() {
        final ArgumentCaptor<Workout> saved = ArgumentCaptor.forClass(Workout.class);
        verify(workoutRepository).save(saved.capture());
        return saved.getValue();
    }

    private static WorkoutExerciseExportDto exportedExercise(String name) {
        final ExerciseExportDto exercise = new ExerciseExportDto();
        exercise.setName(name);
        final WorkoutSetExportDto set = new WorkoutSetExportDto();
        set.setReps(5);
        set.setWeight(100);
        final WorkoutExerciseExportDto exported = new WorkoutExerciseExportDto();
        exported.setDate(TODAY);
        exported.setExercise(exercise);
        exported.setWorkoutSets(List.of(set));
        return exported;
    }
}
