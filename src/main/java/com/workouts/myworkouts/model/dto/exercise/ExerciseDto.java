package com.workouts.myworkouts.model.dto.exercise;

import com.workouts.myworkouts.model.dto.picture.PictureDto;
import com.workouts.myworkouts.model.enums.ExerciseCategory;
import com.workouts.myworkouts.model.enums.ExerciseType;
import com.workouts.myworkouts.model.enums.Muscle;
import lombok.Getter;
import lombok.Setter;
import lombok.ToString;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@ToString
public class ExerciseDto {

    private Long id;

    private String name;

    private ExerciseType type;

    private ExerciseCategory category;

    private Muscle targetMuscle;

    private List<Muscle> secondaryMuscles;

    private String catalogId;

    private List<PictureDto> pictures;

    private LocalDate lastUsed;
}
