package com.workouts.myworkouts.service.catalog;

import lombok.NonNull;

import java.io.IOException;
import java.nio.file.Path;

public interface CatalogMediaService {

    Path getImage(@NonNull String mediaName) throws IOException;

    Path getAnimation(@NonNull String mediaName) throws IOException;
}
