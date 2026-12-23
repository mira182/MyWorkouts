package com.workouts.myworkouts.service.chart.dashboard.provider.breakdown;

import com.workouts.myworkouts.model.dto.workout.WorkoutExerciseDto;
import com.workouts.myworkouts.model.enums.BreakdownChartGroup;
import com.workouts.myworkouts.model.enums.BreakdownChartType;
import com.workouts.myworkouts.service.dashboard.breakdown.ChartService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static com.workouts.myworkouts.support.TestData.exerciseDto;
import static com.workouts.myworkouts.support.TestData.workoutExerciseDto;
import static com.workouts.myworkouts.support.TestData.workoutSetDto;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BreakdownChartDataProviderTest {

    private static final LocalDate START = LocalDate.of(2026, 3, 1);

    private static final LocalDate END = LocalDate.of(2026, 3, 31);

    @Mock
    private ChartService chartService;

    private final BreakdownChartDataProvider<Void> provider = (type, group, start, end) -> null;

    private final List<WorkoutExerciseDto> chestExercises = List.of(
            workoutExerciseDto(1L, exerciseDto(1L, "Bench Press"), workoutSetDto(10, 50), workoutSetDto(8, 60)),
            workoutExerciseDto(2L, exerciseDto(2L, "Dips"), workoutSetDto(12, 10)));

    @ParameterizedTest
    @CsvSource({
            "WORKOUTS_NUMBER, 2",
            "SETS_NUMBER, 3",
            "REPS_NUMBER, 30",
            "WORKOUT_VOLUME, 1100"
    })
    void eachChartTypeSumsItsOwnValue(BreakdownChartType type, double expected) {
        when(chartService.groupWorkoutExercisesByCategoryBetweenDates(START, END)).thenReturn(Map.of("CHEST", chestExercises));

        assertThat(chartDataFor(type, BreakdownChartGroup.EXERCISE_CATEGORY)).isEqualTo(Map.of("CHEST", expected));
    }

    @Test
    void eachGroupReadsItsOwnData() {
        when(chartService.groupWorkoutExercisesByNameBetweenDates(START, END)).thenReturn(Map.of("name", chestExercises));
        when(chartService.groupWorkoutExercisesByCategoryBetweenDates(START, END)).thenReturn(Map.of("category", chestExercises));
        when(chartService.groupWorkoutExercisesByTargetMuscleBetweenDates(START, END)).thenReturn(Map.of("target", chestExercises));
        when(chartService.groupWorkoutExercisesBySecondaryMuscleBetweenDates(START, END)).thenReturn(Map.of("secondary", chestExercises));

        assertThat(chartDataFor(BreakdownChartType.SETS_NUMBER, BreakdownChartGroup.EXERCISE_NAME)).containsOnlyKeys("name");
        assertThat(chartDataFor(BreakdownChartType.SETS_NUMBER, BreakdownChartGroup.EXERCISE_CATEGORY)).containsOnlyKeys("category");
        assertThat(chartDataFor(BreakdownChartType.SETS_NUMBER, BreakdownChartGroup.TARGET_MUSCLE)).containsOnlyKeys("target");
        assertThat(chartDataFor(BreakdownChartType.SETS_NUMBER, BreakdownChartGroup.SECONDARY_MUSCLE)).containsOnlyKeys("secondary");
    }

    private Map<String, Double> chartDataFor(BreakdownChartType type, BreakdownChartGroup group) {
        return provider.getChartDataMap(type, group, START, END, chartService);
    }
}
