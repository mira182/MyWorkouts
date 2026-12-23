package com.workouts.myworkouts.service.training;

import com.workouts.myworkouts.exceptions.TrainingNotFoundException;
import com.workouts.myworkouts.model.dto.training.TrainingExerciseDto;
import com.workouts.myworkouts.model.dto.training.TrainingPlanDto;
import com.workouts.myworkouts.model.dto.training.TrainingSetDto;
import com.workouts.myworkouts.model.dto.workout.WorkoutDto;
import com.workouts.myworkouts.model.dto.workout.WorkoutSetDto;
import com.workouts.myworkouts.model.entity.training.TrainingExercise;
import com.workouts.myworkouts.model.entity.training.TrainingPlan;
import com.workouts.myworkouts.model.entity.training.TrainingSet;
import com.workouts.myworkouts.repository.training.TrainingRepository;
import com.workouts.myworkouts.service.workout.WorkoutService;
import com.workouts.myworkouts.support.TestMappers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static com.workouts.myworkouts.support.TestData.exercise;
import static com.workouts.myworkouts.support.TestData.exerciseDto;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TrainingServiceImplTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    @Mock
    private TrainingRepository trainingRepository;

    @Mock
    private WorkoutService workoutService;

    private TrainingServiceImpl trainingService;

    @BeforeEach
    void setUp() {
        trainingService = new TrainingServiceImpl(
                trainingRepository,
                TestMappers.trainingMapper(),
                TestMappers.trainingExerciseMapper(),
                TestMappers.exerciseMapper(),
                workoutService);
    }

    @Test
    void createTrainingLinksExercisesAndSetsToTheirParents() {
        when(trainingRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        final TrainingPlanDto requested = new TrainingPlanDto();
        requested.setName("Push day");
        requested.setTrainingExercises(List.of(trainingExerciseDto(5L, "Bench Press")));

        final TrainingPlanDto created = trainingService.createTraining(requested);

        final ArgumentCaptor<TrainingPlan> saved = ArgumentCaptor.forClass(TrainingPlan.class);
        verify(trainingRepository).save(saved.capture());
        assertThat(saved.getValue().getTrainingExercises()).singleElement().satisfies(trainingExercise -> {
            assertThat(trainingExercise.getTrainingPlan()).isSameAs(saved.getValue());
            assertThat(trainingExercise.getTrainingSets()).singleElement().satisfies(set ->
                    assertThat(set.getTrainingExercise()).isSameAs(trainingExercise));
        });
        assertThat(created.getName()).isEqualTo("Push day");
        assertThat(created.getTrainingExercises()).hasSize(1);
    }

    @Test
    void theListOfTrainingsLeavesOutTheExercises() {
        when(trainingRepository.findAll()).thenReturn(List.of(pushDay()));

        assertThat(trainingService.getAllTrainings()).singleElement().satisfies(training -> {
            assertThat(training.getName()).isEqualTo("Push day");
            assertThat(training.getTrainingExercises()).isNull();
        });
    }

    @Test
    void addExerciseKeepsTheExercisesAlreadyInTheTraining() {
        final TrainingPlan training = pushDay();
        when(trainingRepository.findById(1L)).thenReturn(Optional.of(training));
        when(trainingRepository.save(training)).thenReturn(training);

        final TrainingPlanDto result = trainingService.addExerciseToTraining(1, trainingExerciseDto(7L, "Dips"));

        assertThat(result.getTrainingExercises())
                .extracting(trainingExercise -> trainingExercise.getExercise().getName())
                .containsExactly("Bench Press", "Plank", "Dips");
        assertThat(training.getTrainingExercises().get(2).getTrainingPlan()).isSameAs(training);
    }

    @Test
    void applyTrainingSendsEveryValueOfEverySetToTheWorkout() {
        final TrainingPlan training = pushDay();
        when(trainingRepository.findById(1L)).thenReturn(Optional.of(training));

        assertThat(trainingService.applyTraining(1, TODAY)).isTrue();

        final ArgumentCaptor<WorkoutDto> applied = ArgumentCaptor.forClass(WorkoutDto.class);
        verify(workoutService).addWorkoutExerciseToWorkout(applied.capture());
        assertThat(applied.getValue().getDate()).isEqualTo(TODAY);
        assertThat(applied.getValue().getWorkoutExercises())
                .extracting(workoutExercise -> workoutExercise.getId(), workoutExercise -> workoutExercise.getExercise().getName())
                .containsExactly(tuple(null, "Bench Press"), tuple(null, "Plank"));
        assertThat(applied.getValue().getWorkoutExercises().get(0).getWorkoutSets())
                .extracting(WorkoutSetDto::getReps, WorkoutSetDto::getWeight)
                .containsExactly(tuple(8, 60.0), tuple(6, 62.5));
        assertThat(applied.getValue().getWorkoutExercises().get(1).getWorkoutSets())
                .extracting(WorkoutSetDto::getDuration, WorkoutSetDto::getDistance)
                .containsExactly(tuple(90, 15));
        assertThat(training.isApplied()).isTrue();
    }

    @Test
    void applyingAnUnknownTrainingChangesNoWorkout() {
        when(trainingRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> trainingService.applyTraining(1, TODAY))
                .isInstanceOf(TrainingNotFoundException.class);
        verifyNoInteractions(workoutService);
    }

    @Test
    void updateWithoutExercisesKeepsTheStoredOnes() {
        final TrainingPlan training = pushDay();
        when(trainingRepository.findById(1L)).thenReturn(Optional.of(training));
        final TrainingPlanDto changes = new TrainingPlanDto();
        changes.setName("Chest day");
        changes.setTrainingDay(DayOfWeek.FRIDAY);
        changes.setTrainingTime(LocalTime.of(18, 30));
        changes.setStartDate(TODAY);
        changes.setScheduled(true);

        trainingService.updateTraining(1, changes);

        assertThat(training.getName()).isEqualTo("Chest day");
        assertThat(training.getTrainingDay()).isEqualTo(DayOfWeek.FRIDAY);
        assertThat(training.getTrainingTime()).isEqualTo(LocalTime.of(18, 30));
        assertThat(training.getStartDate()).isEqualTo(TODAY);
        assertThat(training.isScheduled()).isTrue();
        assertThat(training.getTrainingExercises()).hasSize(2);
    }

    @Test
    void updateWithExercisesReplacesTheStoredOnes() {
        final TrainingPlan training = pushDay();
        when(trainingRepository.findById(1L)).thenReturn(Optional.of(training));
        final TrainingPlanDto changes = new TrainingPlanDto();
        changes.setTrainingExercises(List.of(trainingExerciseDto(7L, "Dips")));

        trainingService.updateTraining(1, changes);

        assertThat(training.getTrainingExercises()).singleElement().satisfies(trainingExercise -> {
            assertThat(trainingExercise.getExercise().getName()).isEqualTo("Dips");
            assertThat(trainingExercise.getTrainingPlan()).isSameAs(training);
        });
    }

    @Test
    void updateWithAnEmptyListRemovesEveryExercise() {
        final TrainingPlan training = pushDay();
        when(trainingRepository.findById(1L)).thenReturn(Optional.of(training));
        final TrainingPlanDto changes = new TrainingPlanDto();
        changes.setTrainingExercises(List.of());

        trainingService.updateTraining(1, changes);

        assertThat(training.getTrainingExercises()).isEmpty();
    }

    @Test
    void resetMarksEveryTrainingAsNotApplied() {
        final TrainingPlan first = pushDay();
        final TrainingPlan second = pushDay();
        first.setApplied(true);
        second.setApplied(true);
        when(trainingRepository.findAll()).thenReturn(List.of(first, second));

        trainingService.resetTrainings();

        assertThat(List.of(first, second)).noneMatch(TrainingPlan::isApplied);
    }

    @Test
    void setScheduledSwitchesTheFlagBothWays() {
        final TrainingPlan training = pushDay();
        when(trainingRepository.findById(1L)).thenReturn(Optional.of(training));

        trainingService.setScheduledForTraining(1, true);
        assertThat(training.isScheduled()).isTrue();

        trainingService.setScheduledForTraining(1, false);
        assertThat(training.isScheduled()).isFalse();
    }

    private static TrainingPlan pushDay() {
        final TrainingPlan training = new TrainingPlan();
        training.setId(1L);
        training.setName("Push day");
        training.addTrainingExercise(trainingExercise(21, 5, "Bench Press",
                trainingSet(8, 60, 0, 0), trainingSet(6, 62.5, 0, 0)));
        training.addTrainingExercise(trainingExercise(22, 6, "Plank", trainingSet(0, 0, 90, 15)));
        return training;
    }

    private static TrainingExercise trainingExercise(long id, long exerciseId, String name, TrainingSet... sets) {
        final TrainingExercise trainingExercise = new TrainingExercise();
        trainingExercise.setId(id);
        trainingExercise.setExercise(exercise(exerciseId, name));
        List.of(sets).forEach(trainingExercise::addTrainingSet);
        return trainingExercise;
    }

    private static TrainingSet trainingSet(int reps, double weight, int duration, int distance) {
        final TrainingSet set = new TrainingSet();
        set.setReps(reps);
        set.setWeight(weight);
        set.setDuration(duration);
        set.setDistance(distance);
        return set;
    }

    private static TrainingExerciseDto trainingExerciseDto(Long exerciseId, String name) {
        final TrainingSetDto set = new TrainingSetDto();
        set.setReps(10);
        set.setWeight(20);
        final TrainingExerciseDto trainingExercise = new TrainingExerciseDto();
        trainingExercise.setExercise(exerciseDto(exerciseId, name));
        trainingExercise.setTrainingSets(List.of(set));
        return trainingExercise;
    }
}
