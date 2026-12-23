package com.workouts.myworkouts.service.dashboard.breakdown;

import com.workouts.myworkouts.model.dto.exercise.ExerciseDto;
import com.workouts.myworkouts.model.dto.workout.WorkoutExerciseDto;
import com.workouts.myworkouts.model.enums.ExerciseCategory;
import com.workouts.myworkouts.model.enums.IntervalType;
import com.workouts.myworkouts.model.enums.Muscle;
import com.workouts.myworkouts.service.workout.WorkoutExerciseService;
import com.workouts.myworkouts.service.workout.WorkoutService;
import com.workouts.myworkouts.support.TestData;
import com.workouts.myworkouts.support.TestMappers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static com.workouts.myworkouts.support.TestData.exerciseDto;
import static com.workouts.myworkouts.support.TestData.workoutDto;
import static com.workouts.myworkouts.support.TestData.workoutExerciseDto;
import static com.workouts.myworkouts.support.TestData.workoutSetDto;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.entry;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ChartServiceImplTest {

    private static final LocalDate START = LocalDate.of(2026, 1, 1);

    private static final LocalDate END = LocalDate.of(2026, 3, 31);

    @Mock
    private WorkoutService workoutService;

    @Mock
    private WorkoutExerciseService workoutExerciseService;

    private ChartServiceImpl chartService;

    private final WorkoutExerciseDto benchPress = workoutExerciseDto(1L,
            exercise("Bench Press", ExerciseCategory.CHEST, Muscle.CHEST, Muscle.TRICEPS, Muscle.SHOULDERS),
            workoutSetDto(10, 50), workoutSetDto(8, 60));

    private final WorkoutExerciseDto dips = workoutExerciseDto(2L,
            exercise("Dips", ExerciseCategory.CHEST, Muscle.TRICEPS, Muscle.CHEST),
            workoutSetDto(12, 10));

    private final WorkoutExerciseDto uncategorizedCurl = workoutExerciseDto(3L,
            exercise("Curl", ExerciseCategory.BICEPS, null),
            workoutSetDto(10, 15));

    @BeforeEach
    void setUp() {
        chartService = new ChartServiceImpl(workoutService, workoutExerciseService, TestMappers.workoutMapper());
    }

    private void givenThreeWorkouts() {
        when(workoutService.findBetweenDates(START, END)).thenReturn(List.of(
                workoutDto(LocalDate.of(2026, 1, 31), benchPress),
                workoutDto(LocalDate.of(2026, 3, 1), dips),
                workoutDto(LocalDate.of(2026, 3, 20), uncategorizedCurl)));
    }

    @Test
    void groupsByCategory() {
        givenThreeWorkouts();

        assertThat(chartService.groupWorkoutExercisesByCategoryBetweenDates(START, END)).containsOnly(
                entry("CHEST", List.of(benchPress, dips)),
                entry("BICEPS", List.of(uncategorizedCurl)));
    }

    @Test
    void groupsByExerciseName() {
        givenThreeWorkouts();

        assertThat(chartService.groupWorkoutExercisesByNameBetweenDates(START, END)).containsOnly(
                entry("Bench Press", List.of(benchPress)),
                entry("Dips", List.of(dips)),
                entry("Curl", List.of(uncategorizedCurl)));
    }

    @Test
    void groupsByTargetMuscleAndSkipsExercisesWithoutOne() {
        givenThreeWorkouts();

        assertThat(chartService.groupWorkoutExercisesByTargetMuscleBetweenDates(START, END)).containsOnly(
                entry("CHEST", List.of(benchPress)),
                entry("TRICEPS", List.of(dips)));
    }

    @Test
    void groupsAnExerciseUnderEachOfItsSecondaryMuscles() {
        givenThreeWorkouts();

        assertThat(chartService.groupWorkoutExercisesBySecondaryMuscleBetweenDates(START, END)).containsOnly(
                entry("TRICEPS", List.of(benchPress)),
                entry("SHOULDERS", List.of(benchPress)),
                entry("CHEST", List.of(dips)));
    }

    @Test
    void volumePerDayAddsUpRepsTimesWeight() {
        givenThreeWorkouts();

        assertThat(chartService.workoutsVolumePerDayBetweenDates(START, END)).containsExactly(
                entry(LocalDate.of(2026, 1, 31), BigDecimal.valueOf(980.0)),
                entry(LocalDate.of(2026, 3, 1), BigDecimal.valueOf(120.0)),
                entry(LocalDate.of(2026, 3, 20), BigDecimal.valueOf(150.0)));
    }

    @Test
    void workoutsPerMonthCountMonthsWithoutAWorkoutAsZero() {
        givenThreeWorkouts();

        assertThat(chartService.workoutsPerIntervalTypeBetweenDates(IntervalType.MONTH, START, END)).containsExactly(
                entry(LocalDate.of(2026, 1, 1), BigDecimal.valueOf(1)),
                entry(LocalDate.of(2026, 2, 1), BigDecimal.valueOf(0)),
                entry(LocalDate.of(2026, 3, 1), BigDecimal.valueOf(2)));
    }

    @Test
    void volumeSetsAndRepsPerMonthAreSummed() {
        givenThreeWorkouts();

        final LocalDate january = LocalDate.of(2026, 1, 1);
        final LocalDate march = LocalDate.of(2026, 3, 1);

        assertThat(chartService.workoutVolumePerIntervalTypeBetweenDates(IntervalType.MONTH, START, END))
                .containsEntry(january, BigDecimal.valueOf(980.0))
                .containsEntry(march, BigDecimal.valueOf(270.0));
        assertThat(chartService.workoutSetsPerIntervalTypeBetweenDates(IntervalType.MONTH, START, END))
                .containsEntry(january, BigDecimal.valueOf(2))
                .containsEntry(march, BigDecimal.valueOf(2));
        assertThat(chartService.workoutRepsPerIntervalTypeBetweenDates(IntervalType.MONTH, START, END))
                .containsEntry(january, BigDecimal.valueOf(18))
                .containsEntry(march, BigDecimal.valueOf(22));
    }

    @Test
    void weeksLastSevenDaysStayInOrderAndIncludeTheLastDay() {
        final LocalDate firstDay = LocalDate.of(2026, 12, 1);
        final LocalDate lastDay = LocalDate.of(2026, 12, 31);
        when(workoutService.findBetweenDates(firstDay, lastDay)).thenReturn(
                firstDay.datesUntil(lastDay.plusDays(1)).map(TestData::workoutDto).toList());

        assertThat(chartService.workoutsPerIntervalTypeBetweenDates(IntervalType.WEEK, firstDay, lastDay)).containsExactly(
                entry(LocalDate.of(2026, 12, 1), BigDecimal.valueOf(7)),
                entry(LocalDate.of(2026, 12, 8), BigDecimal.valueOf(7)),
                entry(LocalDate.of(2026, 12, 15), BigDecimal.valueOf(7)),
                entry(LocalDate.of(2026, 12, 22), BigDecimal.valueOf(7)),
                entry(LocalDate.of(2026, 12, 29), BigDecimal.valueOf(3)));
    }

    @Test
    void aWeekThatStartsOnTheLastDayIsIncluded() {
        final LocalDate firstDay = LocalDate.of(2026, 12, 1);
        final LocalDate lastDay = LocalDate.of(2026, 12, 8);
        when(workoutService.findBetweenDates(firstDay, lastDay)).thenReturn(List.of(workoutDto(lastDay)));

        assertThat(chartService.workoutsPerIntervalTypeBetweenDates(IntervalType.WEEK, firstDay, lastDay)).containsExactly(
                entry(firstDay, BigDecimal.valueOf(0)),
                entry(lastDay, BigDecimal.valueOf(1)));
    }

    private static ExerciseDto exercise(String name, ExerciseCategory category, Muscle target, Muscle... secondary) {
        final ExerciseDto exercise = exerciseDto(1L, name);
        exercise.setCategory(category);
        exercise.setTargetMuscle(target);
        exercise.setSecondaryMuscles(List.of(secondary));
        return exercise;
    }
}
