package com.workouts.myworkouts.service.catalog;

import lombok.NonNull;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Duration;

import static com.workouts.myworkouts.config.Constants.CATALOG_MEDIA_LOCATION;

@Slf4j
@Service
public class CatalogMediaServiceImpl implements CatalogMediaService {

    private static final String DATASET_COMMIT = "7455efae41b330c265e7cd4b78dfa848e7ce5ebd";

    private static final String DATASET_URL = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/" + DATASET_COMMIT;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Override
    public Path getImage(@NonNull String mediaName) throws IOException {
        return findOrDownload("images", mediaName + ".jpg");
    }

    @Override
    public Path getAnimation(@NonNull String mediaName) throws IOException {
        return findOrDownload("videos", mediaName + ".gif");
    }

    private Path findOrDownload(String folder, String fileName) throws IOException {
        final Path stored = CATALOG_MEDIA_LOCATION.resolve(folder).resolve(fileName);
        if (!Files.exists(stored)) {
            download(URI.create(DATASET_URL + "/" + folder + "/" + fileName), stored);
        }
        return stored;
    }

    private void download(URI source, Path target) throws IOException {
        log.info("Downloading {}", source);
        Files.createDirectories(target.getParent());
        final Path partial = Files.createTempFile(target.getParent(), "download-", ".part");
        try {
            final HttpResponse<InputStream> response = httpClient.send(
                    HttpRequest.newBuilder(source).timeout(Duration.ofSeconds(30)).build(),
                    HttpResponse.BodyHandlers.ofInputStream());
            try (InputStream body = response.body()) {
                if (response.statusCode() == 404) {
                    throw new FileNotFoundException(source.toString());
                }
                if (response.statusCode() != 200) {
                    throw new IOException("Status " + response.statusCode() + " from " + source);
                }
                Files.copy(body, partial, StandardCopyOption.REPLACE_EXISTING);
            }
            Files.move(partial, target, StandardCopyOption.ATOMIC_MOVE);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("Interrupted while downloading " + source, e);
        } finally {
            Files.deleteIfExists(partial);
        }
    }
}
