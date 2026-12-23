package com.workouts.myworkouts.repository.exercise;

import com.workouts.myworkouts.model.entity.picture.ExercisePicture;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PictureRepository extends JpaRepository<ExercisePicture, Long> {
}
