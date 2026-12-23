package com.workouts.myworkouts.controller.workout;

import com.workouts.myworkouts.service.catalog.CatalogMediaService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.nio.file.Path;
import java.time.Duration;

import static com.workouts.myworkouts.config.Constants.API_BASE_URL;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping(value = API_BASE_URL + "/exercise-catalog")
public class CatalogMediaController {

    private static final String MEDIA_NAME = "{mediaName:\\d{4}-[A-Za-z0-9]+}";

    private final CatalogMediaService catalogMediaService;

    @GetMapping("/image/" + MEDIA_NAME)
    public ResponseEntity<Resource> getImage(@PathVariable String mediaName) throws FileNotFoundException {
        return respond(() -> catalogMediaService.getImage(mediaName), MediaType.IMAGE_JPEG);
    }

    @GetMapping("/animation/" + MEDIA_NAME)
    public ResponseEntity<Resource> getAnimation(@PathVariable String mediaName) throws FileNotFoundException {
        return respond(() -> catalogMediaService.getAnimation(mediaName), MediaType.IMAGE_GIF);
    }

    private ResponseEntity<Resource> respond(MediaSource source, MediaType mediaType) throws FileNotFoundException {
        try {
            return ResponseEntity.ok()
                    .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePrivate().immutable())
                    .contentType(mediaType)
                    .body(new FileSystemResource(source.get()));
        } catch (FileNotFoundException e) {
            throw e;
        } catch (IOException e) {
            log.warn("Catalogue media is not available", e);
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Catalogue media is not available", e);
        }
    }

    @FunctionalInterface
    private interface MediaSource {
        Path get() throws IOException;
    }
}
