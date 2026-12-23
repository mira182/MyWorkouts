package com.workouts.myworkouts.service.picture;

import com.workouts.myworkouts.model.dto.picture.PictureDto;
import com.workouts.myworkouts.model.entity.exercise.Exercise;
import com.workouts.myworkouts.model.entity.picture.ExercisePicture;
import com.workouts.myworkouts.model.enums.PictureType;
import com.workouts.myworkouts.repository.exercise.PictureRepository;
import com.workouts.myworkouts.support.TestMappers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static com.workouts.myworkouts.support.TestData.exercise;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PictureServiceImplTest {

    @Mock
    private PictureRepository pictureRepository;

    private PictureServiceImpl pictureService;

    @BeforeEach
    void setUp() {
        pictureService = new PictureServiceImpl(pictureRepository, TestMappers.pictureMapper());
        when(pictureRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void aNewPictureBelongsToItsExerciseAndIsNotLookedUpByName() {
        final Exercise squat = exercise(1, "Squat");

        final ExercisePicture created = pictureService.createOrUpdatePicture(squat,
                pictureDto("1_Squat.jpg", PictureType.EXERCISE_IMAGE));

        assertThat(created.getName()).isEqualTo("1_Squat.jpg");
        assertThat(created.getExercise()).isSameAs(squat);
        assertThat(squat.getPictures()).containsExactly(created);
        verify(pictureRepository).save(created);
        verifyNoMoreInteractions(pictureRepository);
    }

    @Test
    void aSecondUploadUpdatesThePictureOfThatTypeAndKeepsTheIcon() {
        final Exercise squat = exercise(1, "Squat");
        final ExercisePicture image = picture("Squat.png", PictureType.EXERCISE_IMAGE);
        final ExercisePicture icon = picture("Squat_32x32.png", PictureType.EXERCISE_ICON);
        squat.addPicture(image);
        squat.addPicture(icon);

        pictureService.createOrUpdatePicture(squat, pictureDto("1_Squat.jpg", PictureType.EXERCISE_IMAGE));

        assertThat(squat.getPictures()).containsExactly(image, icon);
        assertThat(image.getName()).isEqualTo("1_Squat.jpg");
        assertThat(icon.getName()).isEqualTo("Squat_32x32.png");
    }

    private static PictureDto pictureDto(String name, PictureType type) {
        return PictureDto.builder().name(name).relativePath("img/exercises").type(type).build();
    }

    private static ExercisePicture picture(String name, PictureType type) {
        final ExercisePicture picture = new ExercisePicture();
        picture.setName(name);
        picture.setType(type);
        return picture;
    }
}
