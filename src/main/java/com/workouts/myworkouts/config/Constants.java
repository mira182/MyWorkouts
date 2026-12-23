package com.workouts.myworkouts.config;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.function.Consumer;

public final class Constants {

    static final Consumer<Object> DO_NOTHING = x -> {};

    // API
    public static final String API_BASE_URL = "/api/v1";

    // ERROR CODES
    public static final String ERROR_CODE_NOT_FOUND = "Not found";

    // IMAGES
    public static final  Path EXERCISE_IMAGES_LOCATION = Paths.get("img/exercises");
    public static final  Path EXERCISE_ICONS_LOCATION = Paths.get("img/exercises/icon");
    public static final  Path CATALOG_MEDIA_LOCATION = Paths.get("catalog-media");

    // CACHE keys
    public static final String EXERCISES_BY_CATEGORY_KEY = "exercises_by_category";
}
