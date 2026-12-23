package com.workouts.myworkouts.service.fit;

import com.garmin.fit.BufferEncoder;
import com.garmin.fit.DateTime;
import com.garmin.fit.ExerciseCategory;
import com.garmin.fit.File;
import com.garmin.fit.FileIdMesg;
import com.garmin.fit.Fit;
import com.garmin.fit.Mesg;
import com.garmin.fit.SessionMesg;
import com.garmin.fit.SetMesg;
import com.garmin.fit.SetType;
import com.workouts.myworkouts.model.dto.fit.FitExerciseDto;
import com.workouts.myworkouts.model.dto.fit.FitSetDto;
import com.workouts.myworkouts.model.dto.fit.FitWorkoutDto;
import com.workouts.myworkouts.model.dto.fit.GarminMappingDto;
import com.workouts.myworkouts.model.entity.exercise.Exercise;
import com.workouts.myworkouts.model.entity.fit.GarminExerciseMapping;
import com.workouts.myworkouts.repository.exercise.ExerciseRepository;
import com.workouts.myworkouts.repository.fit.GarminExerciseMappingRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;
import java.util.List;
import java.util.Optional;

import static com.workouts.myworkouts.support.TestData.exercise;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FitImportServiceImplTest {

    private static final LocalDate TRAINING_DAY = LocalDate.of(2026, 3, 10);

    private static final LocalDate EXPORT_DAY = LocalDate.of(2026, 3, 12);

    @Mock
    private ExerciseRepository exerciseRepository;

    @Mock
    private GarminExerciseMappingRepository mappingRepository;

    @InjectMocks
    private FitImportServiceImpl fitImportService;

    @Test
    void setsOfTheSameExerciseAreMergedEvenWhenInterleaved() {
        final FitWorkoutDto workout = parse(
                activeSet(ExerciseCategory.BENCH_PRESS, 8, 60f, 40f),
                activeSet(ExerciseCategory.SQUAT, 5, 100f, 50f),
                activeSet(ExerciseCategory.BENCH_PRESS, 6, 62.5f, 35.6f));

        assertThat(workout.exercises()).extracting(FitExerciseDto::garminName)
                .containsExactly("BENCH_PRESS", "SQUAT");
        assertThat(workout.exercises().get(0).sets())
                .containsExactly(new FitSetDto(8, 60, 40), new FitSetDto(6, 62.5, 36));
        assertThat(workout.exercises().get(1).sets())
                .containsExactly(new FitSetDto(5, 100, 50));
    }

    @Test
    void restPeriodsAreIgnored() {
        final SetMesg rest = new SetMesg();
        rest.setSetType(SetType.REST);
        rest.setDuration(90f);

        final FitWorkoutDto workout = parse(activeSet(ExerciseCategory.SQUAT, 5, 100f, 50f), rest);

        assertThat(workout.exercises()).singleElement().satisfies(squat ->
                assertThat(squat.sets()).hasSize(1));
    }

    @Test
    void variantsOfOneCategoryStayApart() {
        final SetMesg flat = activeSet(ExerciseCategory.BENCH_PRESS, 8, 60f, 40f);
        flat.setCategorySubtype(0, 1);
        final SetMesg incline = activeSet(ExerciseCategory.BENCH_PRESS, 8, 50f, 40f);
        incline.setCategorySubtype(0, 8);

        assertThat(parse(flat, incline).exercises()).extracting(FitExerciseDto::garminName)
                .containsExactly("BENCH_PRESS #1", "BENCH_PRESS #8");
    }

    @Test
    void unrecognizedSetsAreGroupedByWeightAndNumbered() {
        final FitWorkoutDto workout = parse(
                unrecognizedSet(10, 20f),
                unrecognizedSet(8, 40f),
                unrecognizedSet(9, 20f));

        assertThat(workout.exercises()).extracting(FitExerciseDto::garminName)
                .containsExactly("UNKNOWN 1", "UNKNOWN 2");
        assertThat(workout.exercises().get(0).sets()).extracting(FitSetDto::reps).containsExactly(10, 9);
    }

    @Test
    void aSingleUnrecognizedGroupHasNoNumber() {
        assertThat(parse(unrecognizedSet(10, 20f)).exercises())
                .extracting(FitExerciseDto::garminName)
                .containsExactly("UNKNOWN");
    }

    @Test
    void theSessionStartDecidesTheDayOfTheWorkout() {
        final SessionMesg session = new SessionMesg();
        session.setStartTime(noon(TRAINING_DAY));

        assertThat(parse(session).date()).isEqualTo(TRAINING_DAY);
    }

    @Test
    void theFileCreationTimeIsUsedWithoutASession() {
        assertThat(parse().date()).isEqualTo(EXPORT_DAY);
    }

    @Test
    void aSavedMappingBeatsTheNameMatch() {
        final GarminExerciseMapping mapping = new GarminExerciseMapping();
        mapping.setGarminName("SQUAT");
        mapping.setExercise(exercise(42, "Leg Press"));
        when(mappingRepository.findAll()).thenReturn(List.of(mapping));
        when(exerciseRepository.findAll()).thenReturn(List.of(exercise(1, "Squat")));

        assertThat(parse(activeSet(ExerciseCategory.SQUAT, 5, 100f, 50f)).exercises())
                .extracting(FitExerciseDto::suggestedExerciseId)
                .containsExactly(42L);
    }

    @Test
    void theOldestExerciseWithAMatchingNameIsSuggested() {
        when(exerciseRepository.findAll()).thenReturn(List.of(
                exercise(30, "Incline Bench Press"),
                exercise(10, "Barbell bench press"),
                exercise(1, "Squat")));

        assertThat(parse(
                activeSet(ExerciseCategory.BENCH_PRESS, 8, 60f, 40f),
                activeSet(ExerciseCategory.DEADLIFT, 5, 100f, 50f)).exercises())
                .extracting(FitExerciseDto::suggestedExerciseId)
                .containsExactly(10L, null);
    }

    @Test
    void aFileThatIsNotAFitFileIsRejected() {
        final MockMultipartFile file = new MockMultipartFile("file", "notes.txt", "text/plain", "not a fit file".getBytes());

        assertThatThrownBy(() -> fitImportService.parseFitFile(file))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Not a readable FIT file");
    }

    @Test
    void savingAMappingUpdatesTheStoredOne() {
        final Exercise legPress = exercise(42, "Leg Press");
        final GarminExerciseMapping stored = new GarminExerciseMapping();
        stored.setGarminName("SQUAT");
        stored.setExercise(exercise(1, "Squat"));
        when(exerciseRepository.findById(42L)).thenReturn(Optional.of(legPress));
        when(mappingRepository.findByGarminName("SQUAT")).thenReturn(Optional.of(stored));

        fitImportService.saveMappings(List.of(new GarminMappingDto("SQUAT", 42L)));

        verify(mappingRepository).save(stored);
        assertThat(stored.getExercise()).isSameAs(legPress);
    }

    @Test
    void savingAMappingForANewNameCreatesIt() {
        final Exercise squat = exercise(1, "Squat");
        when(exerciseRepository.findById(1L)).thenReturn(Optional.of(squat));
        when(mappingRepository.findByGarminName("SQUAT")).thenReturn(Optional.empty());

        fitImportService.saveMappings(List.of(new GarminMappingDto("SQUAT", 1L)));

        final ArgumentCaptor<GarminExerciseMapping> saved = ArgumentCaptor.forClass(GarminExerciseMapping.class);
        verify(mappingRepository).save(saved.capture());
        assertThat(saved.getValue().getGarminName()).isEqualTo("SQUAT");
        assertThat(saved.getValue().getExercise()).isSameAs(squat);
    }

    @Test
    void unusableMappingsAreNotSaved() {
        when(exerciseRepository.findById(99L)).thenReturn(Optional.empty());

        fitImportService.saveMappings(List.of(
                new GarminMappingDto("UNKNOWN 1", 1L),
                new GarminMappingDto("SQUAT", null),
                new GarminMappingDto(null, 1L),
                new GarminMappingDto("DEADLIFT", 99L)));

        verify(mappingRepository, never()).save(any());
    }

    private FitWorkoutDto parse(Mesg... messages) {
        final BufferEncoder encoder = new BufferEncoder(Fit.ProtocolVersion.V2_0);
        final FileIdMesg fileId = new FileIdMesg();
        fileId.setType(File.ACTIVITY);
        fileId.setTimeCreated(noon(EXPORT_DAY));
        encoder.write(fileId);
        List.of(messages).forEach(encoder::write);
        return fitImportService.parseFitFile(new MockMultipartFile("file", encoder.close()));
    }

    private static SetMesg activeSet(int category, int reps, float weight, float duration) {
        final SetMesg set = unrecognizedSet(reps, weight);
        set.setCategory(0, category);
        set.setDuration(duration);
        return set;
    }

    private static SetMesg unrecognizedSet(int reps, float weight) {
        final SetMesg set = new SetMesg();
        set.setSetType(SetType.ACTIVE);
        set.setRepetitions(reps);
        set.setWeight(weight);
        return set;
    }

    private static DateTime noon(LocalDate date) {
        return new DateTime(Date.from(date.atTime(12, 0).atZone(ZoneId.systemDefault()).toInstant()));
    }
}
