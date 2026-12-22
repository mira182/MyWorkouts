package com.workouts.myworkouts.model.entity.exercise;

import com.workouts.myworkouts.model.entity.audit.AuditableTime;
import com.workouts.myworkouts.model.entity.picture.ExercisePicture;
import com.workouts.myworkouts.model.entity.workout.WorkoutExercise;
import com.workouts.myworkouts.model.enums.ExerciseCategory;
import com.workouts.myworkouts.model.enums.ExerciseType;
import com.workouts.myworkouts.model.enums.Muscle;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
@Table(name = "exercise")
public class Exercise extends AuditableTime {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String name;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private ExerciseType type;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private ExerciseCategory category;

    @Column(name = "target_muscle")
    @Enumerated(EnumType.STRING)
    private Muscle targetMuscle;

    @Column(name = "secondary_muscles", nullable = false)
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<Muscle> secondaryMuscles = new ArrayList<>();

    // Id of the entry in the exercise catalogue (frontend/src/assets/exercise-catalog).
    @Column(name = "catalog_id")
    private String catalogId;

    @OneToMany(mappedBy = "exercise")
    private List<WorkoutExercise> workoutExercises;

    @OneToMany(mappedBy = "exercise", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ExercisePicture> pictures = new ArrayList<>();

    public void addPicture(ExercisePicture exercisePicture) {
        pictures.add(exercisePicture);
        exercisePicture.setExercise(this);
    }

}
