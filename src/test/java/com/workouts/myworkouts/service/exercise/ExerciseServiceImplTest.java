package com.workouts.myworkouts.service.exercise;

import com.workouts.myworkouts.exceptions.ExerciseNotFoundException;
import com.workouts.myworkouts.model.dto.exercise.ExerciseDto;
import com.workouts.myworkouts.model.dto.exercise.ExerciseRecordDto;
import com.workouts.myworkouts.model.dto.exercise.ExerciseStatsDto;
import com.workouts.myworkouts.model.dto.picture.PictureDto;
import com.workouts.myworkouts.model.dto.workout.WorkoutSetDto;
import com.workouts.myworkouts.model.dto.workout.projections.ExerciseLastUsedDto;
import com.workouts.myworkouts.model.dto.workout.projections.ExerciseRecordRowDto;
import com.workouts.myworkouts.model.dto.workout.projections.WorkoutExerciseDateDto;
import com.workouts.myworkouts.model.entity.exercise.Exercise;
import com.workouts.myworkouts.model.entity.picture.ExercisePicture;
import com.workouts.myworkouts.model.enums.ExerciseCategory;
import com.workouts.myworkouts.model.enums.ExerciseType;
import com.workouts.myworkouts.model.enums.Muscle;
import com.workouts.myworkouts.model.enums.PictureType;
import com.workouts.myworkouts.repository.exercise.ExerciseRepository;
import com.workouts.myworkouts.repository.workout.WorkoutExerciseRepository;
import com.workouts.myworkouts.service.image.ImageService;
import com.workouts.myworkouts.service.picture.PictureService;
import com.workouts.myworkouts.support.TestMappers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static com.workouts.myworkouts.support.TestData.exercise;
import static com.workouts.myworkouts.support.TestData.exerciseDto;
import static com.workouts.myworkouts.support.TestData.workoutExercise;
import static com.workouts.myworkouts.support.TestData.workoutSet;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ExerciseServiceImplTest {

    private static final LocalDate JANUARY = LocalDate.of(2026, 1, 5);

    private static final LocalDate FEBRUARY = LocalDate.of(2026, 2, 5);

    private static final LocalDate MARCH = LocalDate.of(2026, 3, 5);

    @Mock
    private ExerciseRepository exerciseRepository;

    @Mock
    private ImageService imageService;

    @Mock
    private PictureService pictureService;

    @Mock
    private WorkoutExerciseRepository workoutExerciseRepository;

    private ExerciseServiceImpl exerciseService;

    @BeforeEach
    void setUp() {
        exerciseService = new ExerciseServiceImpl(
                exerciseRepository,
                TestMappers.exerciseMapper(),
                imageService,
                pictureService,
                workoutExerciseRepository,
                TestMappers.workoutSetMapper());
    }

    @Test
    void allExercisesCarryTheDateTheyWereLastUsed() {
        when(exerciseRepository.findAll()).thenReturn(List.of(exercise(1, "Squat"), exercise(2, "Dips")));
        when(workoutExerciseRepository.findLastUsedDates()).thenReturn(List.of(new ExerciseLastUsedDto(1L, MARCH)));

        assertThat(exerciseService.getAllExercises())
                .extracting(ExerciseDto::getName, ExerciseDto::getLastUsed)
                .containsExactly(tuple("Squat", MARCH), tuple("Dips", null));
    }

    @Test
    void createReturnsTheExistingExerciseWithTheSameName() {
        when(exerciseRepository.findExerciseByName("Squat")).thenReturn(Optional.of(exercise(1, "Squat")));

        final ExerciseDto created = exerciseService.createExercise(exerciseDto(null, "Squat"));

        assertThat(created.getId()).isEqualTo(1);
        verify(exerciseRepository, never()).save(any());
    }

    @Test
    void createCleansTheSecondaryMuscles() {
        when(exerciseRepository.findExerciseByName("Bench Press")).thenReturn(Optional.empty());
        when(exerciseRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        final ExerciseDto requested = exerciseDto(null, "Bench Press");
        requested.setTargetMuscle(Muscle.CHEST);
        requested.setSecondaryMuscles(Arrays.asList(Muscle.TRICEPS, null, Muscle.CHEST, Muscle.TRICEPS, Muscle.SHOULDERS));

        final ExerciseDto created = exerciseService.createExercise(requested);

        assertThat(created.getTargetMuscle()).isEqualTo(Muscle.CHEST);
        assertThat(created.getSecondaryMuscles()).containsExactly(Muscle.TRICEPS, Muscle.SHOULDERS);
    }

    @Test
    void createWithoutSecondaryMusclesStoresAnEmptyList() {
        when(exerciseRepository.findExerciseByName("Bench Press")).thenReturn(Optional.empty());
        when(exerciseRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        final ExerciseDto requested = exerciseDto(null, "Bench Press");
        requested.setSecondaryMuscles(null);

        assertThat(exerciseService.createExercise(requested).getSecondaryMuscles()).isEmpty();
    }

    @Test
    void createWithAnUnknownIdFails() {
        when(exerciseRepository.findById(9L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> exerciseService.createExercise(exerciseDto(9L, "Squat")))
                .isInstanceOf(ExerciseNotFoundException.class);
    }

    @Test
    void updateChangesOnlyTheFieldsThatWereSent() {
        final Exercise stored = exercise(1, "Squat");
        stored.setTargetMuscle(Muscle.QUADS);
        stored.setSecondaryMuscles(List.of(Muscle.GLUTES));
        when(exerciseRepository.findById(1L)).thenReturn(Optional.of(stored));
        final ExerciseDto changes = new ExerciseDto();
        changes.setCategory(ExerciseCategory.LEGS);

        exerciseService.updateExercise(changes, 1, null);

        assertThat(stored.getCategory()).isEqualTo(ExerciseCategory.LEGS);
        assertThat(stored.getName()).isEqualTo("Squat");
        assertThat(stored.getType()).isEqualTo(ExerciseType.WEIGHTED_REPS);
        assertThat(stored.getTargetMuscle()).isEqualTo(Muscle.QUADS);
        assertThat(stored.getSecondaryMuscles()).containsExactly(Muscle.GLUTES);
        verifyNoInteractions(imageService, pictureService);
    }

    @Test
    void updateRemovesTheNewTargetMuscleFromTheSecondaryMuscles() {
        final Exercise stored = exercise(1, "Squat");
        stored.setTargetMuscle(Muscle.QUADS);
        when(exerciseRepository.findById(1L)).thenReturn(Optional.of(stored));
        final ExerciseDto changes = new ExerciseDto();
        changes.setTargetMuscle(Muscle.GLUTES);
        changes.setSecondaryMuscles(List.of(Muscle.GLUTES, Muscle.QUADS));

        exerciseService.updateExercise(changes, 1, null);

        assertThat(stored.getTargetMuscle()).isEqualTo(Muscle.GLUTES);
        assertThat(stored.getSecondaryMuscles()).containsExactly(Muscle.QUADS);
    }

    @Test
    void updateWithAPictureReplacesTheOldPictureAndIcon() {
        final Exercise stored = exercise(1, "Squat");
        stored.addPicture(picture("old.jpg", PictureType.EXERCISE_IMAGE));
        stored.addPicture(picture("old_32x32.jpg", PictureType.EXERCISE_ICON));
        final ExercisePicture image = picture("Squat.jpg", PictureType.EXERCISE_IMAGE);
        final ExercisePicture icon = picture("Squat_32x32.jpg", PictureType.EXERCISE_ICON);
        final MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", new byte[]{1});
        final PictureDto imageDto = PictureDto.builder().name("Squat.jpg").type(PictureType.EXERCISE_IMAGE).build();
        final PictureDto iconDto = PictureDto.builder().name("Squat_32x32.jpg").type(PictureType.EXERCISE_ICON).build();
        when(exerciseRepository.findById(1L)).thenReturn(Optional.of(stored));
        when(imageService.storeImage("Squat", file, PictureType.EXERCISE_IMAGE)).thenReturn(imageDto);
        when(imageService.storeImage("Squat", file, PictureType.EXERCISE_ICON)).thenReturn(iconDto);
        when(pictureService.createOrUpdatePicture(imageDto)).thenReturn(image);
        when(pictureService.createOrUpdatePicture(iconDto)).thenReturn(icon);

        exerciseService.updateExercise(exerciseDto(1L, "Squat"), 1, file);

        assertThat(stored.getPictures()).containsExactly(image, icon);
        assertThat(image.getExercise()).isSameAs(stored);
        assertThat(icon.getExercise()).isSameAs(stored);
    }

    @Test
    void updateFailsForAnUnknownExercise() {
        when(exerciseRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> exerciseService.updateExercise(exerciseDto(1L, "Squat"), 1, null))
                .isInstanceOf(ExerciseNotFoundException.class);
    }

    @Test
    void exercisesOfACategoryAreSortedByName() {
        when(exerciseRepository.findByCategory(ExerciseCategory.CHEST))
                .thenReturn(List.of(exercise(1, "Push-up"), exercise(2, "Bench Press")));

        assertThat(exerciseService.findAllByCategory(ExerciseCategory.CHEST))
                .extracting(ExerciseDto::getName)
                .containsExactly("Bench Press", "Push-up");
    }

    @Test
    void statsShowTheLastSessionBeforeTheGivenDay() {
        when(workoutExerciseRepository.findByExerciseIdOrderByWorkoutDateDesc(1L)).thenReturn(squatHistory());

        final ExerciseStatsDto stats = exerciseService.getExerciseStats(1, MARCH);

        assertThat(stats.getLastSessionDate()).isEqualTo(FEBRUARY);
        assertThat(stats.getLastSessionSets())
                .extracting(WorkoutSetDto::getReps, WorkoutSetDto::getWeight)
                .containsExactly(tuple(3, 120.0));
    }

    @Test
    void statsWithoutADayShowTheLatestSession() {
        when(workoutExerciseRepository.findByExerciseIdOrderByWorkoutDateDesc(1L)).thenReturn(squatHistory());

        assertThat(exerciseService.getExerciseStats(1, null).getLastSessionDate()).isEqualTo(MARCH);
    }

    @Test
    void personalRecordsTakeTheBestOfEverySession() {
        when(workoutExerciseRepository.findByExerciseIdOrderByWorkoutDateDesc(1L)).thenReturn(squatHistory());

        assertThat(exerciseService.getExerciseStats(1, FEBRUARY).getPersonalRecords()).satisfies(records -> {
            assertThat(records.getMaxWeight()).isEqualTo(120);
            assertThat(records.getMaxReps()).isEqualTo(15);
            assertThat(records.getBestSetVolume()).isEqualTo(1200);
            assertThat(records.getEstimatedOneRepMax()).isCloseTo(140, within(0.01));
        });
    }

    @Test
    void statsOfAnExerciseWithoutHistoryAreEmpty() {
        when(workoutExerciseRepository.findByExerciseIdOrderByWorkoutDateDesc(1L)).thenReturn(List.of());

        final ExerciseStatsDto stats = exerciseService.getExerciseStats(1, MARCH);

        assertThat(stats.getLastSessionDate()).isNull();
        assertThat(stats.getLastSessionSets()).isEmpty();
        assertThat(stats.getPersonalRecords().getMaxWeight()).isZero();
        assertThat(stats.getPersonalRecords().getEstimatedOneRepMax()).isZero();
    }

    @Test
    void recordsAreGroupedByExerciseAndSortedByNameIgnoringCase() {
        when(workoutExerciseRepository.findAllRecordRows()).thenReturn(List.of(
                recordRow(1, "squat", MARCH, 100, 5),
                recordRow(2, "Bench Press", MARCH, 60, 8),
                recordRow(1, "squat", JANUARY, 90, 10)));

        assertThat(exerciseService.getExerciseRecords())
                .extracting(ExerciseRecordDto::exerciseName, ExerciseRecordDto::maxWeight, ExerciseRecordDto::maxReps)
                .containsExactly(tuple("Bench Press", 60.0, 8), tuple("squat", 100.0, 10));
    }

    @Test
    void aRecordKeepsTheFirstDayItsWeightWasReached() {
        when(workoutExerciseRepository.findAllRecordRows()).thenReturn(List.of(
                recordRow(1, "Squat", FEBRUARY, 100, 1),
                recordRow(1, "Squat", JANUARY, 100, 1),
                recordRow(1, "Squat", MARCH, 80, 12)));

        assertThat(exerciseService.getExerciseRecords()).singleElement().satisfies(squat -> {
            assertThat(squat.maxWeightDate()).isEqualTo(JANUARY);
            assertThat(squat.lastPerformed()).isEqualTo(MARCH);
            assertThat(squat.estimatedOneRepMax()).isCloseTo(112, within(0.01));
        });
    }

    private static List<WorkoutExerciseDateDto> squatHistory() {
        final Exercise squat = exercise(1, "Squat");
        return List.of(
                new WorkoutExerciseDateDto(MARCH, workoutExercise(13L, squat, workoutSet(10, 100))),
                new WorkoutExerciseDateDto(FEBRUARY, workoutExercise(12L, squat, workoutSet(3, 120))),
                new WorkoutExerciseDateDto(JANUARY, workoutExercise(11L, squat, workoutSet(12, 100), workoutSet(15, 50))));
    }

    private static ExerciseRecordRowDto recordRow(long id, String name, LocalDate date, double weight, int reps) {
        return new ExerciseRecordRowDto(id, name, ExerciseCategory.LEGS, date, weight, reps);
    }

    private static ExercisePicture picture(String name, PictureType type) {
        final ExercisePicture picture = new ExercisePicture();
        picture.setName(name);
        picture.setType(type);
        return picture;
    }
}
