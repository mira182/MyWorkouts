package com.workouts.myworkouts.support;

import com.workouts.myworkouts.model.mapper.ExerciseMapper;
import com.workouts.myworkouts.model.mapper.ExerciseMapperImpl;
import com.workouts.myworkouts.model.mapper.PictureMapper;
import com.workouts.myworkouts.model.mapper.PictureMapperImpl;
import com.workouts.myworkouts.model.mapper.TrainingExerciseMapper;
import com.workouts.myworkouts.model.mapper.TrainingExerciseMapperImpl;
import com.workouts.myworkouts.model.mapper.TrainingMapper;
import com.workouts.myworkouts.model.mapper.TrainingMapperImpl;
import com.workouts.myworkouts.model.mapper.TrainingSetMapperImpl;
import com.workouts.myworkouts.model.mapper.WorkoutExerciseMapper;
import com.workouts.myworkouts.model.mapper.WorkoutExerciseMapperImpl;
import com.workouts.myworkouts.model.mapper.WorkoutMapper;
import com.workouts.myworkouts.model.mapper.WorkoutMapperImpl;
import com.workouts.myworkouts.model.mapper.WorkoutSetMapper;
import com.workouts.myworkouts.model.mapper.WorkoutSetMapperImpl;
import com.workouts.myworkouts.model.mapper.export.WorkoutExerciseExportMapper;
import com.workouts.myworkouts.model.mapper.export.WorkoutExerciseExportMapperImpl;
import com.workouts.myworkouts.model.mapper.export.WorkoutSetExportMapperImpl;
import com.workouts.myworkouts.repository.exercise.ExerciseRepository;
import org.springframework.beans.factory.support.DefaultListableBeanFactory;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

public final class TestMappers {

    private static final AnnotationConfigApplicationContext CONTEXT = new AnnotationConfigApplicationContext(
            PictureMapperImpl.class,
            ExerciseMapperImpl.class,
            WorkoutSetMapperImpl.class,
            WorkoutExerciseMapperImpl.class,
            WorkoutMapperImpl.class,
            TrainingSetMapperImpl.class,
            TrainingExerciseMapperImpl.class,
            TrainingMapperImpl.class);

    private TestMappers() {
    }

    public static PictureMapper pictureMapper() {
        return CONTEXT.getBean(PictureMapper.class);
    }

    public static ExerciseMapper exerciseMapper() {
        return CONTEXT.getBean(ExerciseMapper.class);
    }

    public static WorkoutSetMapper workoutSetMapper() {
        return CONTEXT.getBean(WorkoutSetMapper.class);
    }

    public static WorkoutExerciseMapper workoutExerciseMapper() {
        return CONTEXT.getBean(WorkoutExerciseMapper.class);
    }

    public static WorkoutMapper workoutMapper() {
        return CONTEXT.getBean(WorkoutMapper.class);
    }

    public static TrainingExerciseMapper trainingExerciseMapper() {
        return CONTEXT.getBean(TrainingExerciseMapper.class);
    }

    public static TrainingMapper trainingMapper() {
        return CONTEXT.getBean(TrainingMapper.class);
    }

    public static WorkoutExerciseExportMapper workoutExerciseExportMapper(ExerciseRepository exerciseRepository) {
        final DefaultListableBeanFactory beanFactory = new DefaultListableBeanFactory();
        beanFactory.registerSingleton("exerciseRepository", exerciseRepository);
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext(beanFactory)) {
            context.register(WorkoutSetExportMapperImpl.class, WorkoutExerciseExportMapperImpl.class);
            context.refresh();
            return context.getBean(WorkoutExerciseExportMapper.class);
        }
    }
}
