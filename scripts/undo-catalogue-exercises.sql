BEGIN;

INSERT INTO exercise
SELECT * FROM exercise_before_catalogue before
WHERE NOT EXISTS (SELECT 1 FROM exercise WHERE exercise.id = before.id);

INSERT INTO exercise_picture
SELECT * FROM exercise_picture_before_catalogue before
WHERE NOT EXISTS (SELECT 1 FROM exercise_picture WHERE exercise_picture.id = before.id)
  AND NOT EXISTS (SELECT 1 FROM exercise_picture WHERE exercise_picture.exercise_id = before.exercise_id);

UPDATE exercise
SET name              = before.name,
    category          = before.category,
    target_muscle     = before.target_muscle,
    secondary_muscles = before.secondary_muscles,
    catalog_id        = before.catalog_id
FROM exercise_before_catalogue before
WHERE exercise.id = before.id;

UPDATE workout_exercise link SET exercise_id = before.exercise_id
FROM workout_exercise_before_catalogue before WHERE link.id = before.id;
UPDATE training_exercise link SET exercise_id = before.exercise_id
FROM training_exercise_before_catalogue before WHERE link.id = before.id;
UPDATE garmin_exercise_mapping link SET exercise_id = before.exercise_id
FROM garmin_exercise_mapping_before_catalogue before WHERE link.id = before.id;

DELETE FROM exercise
WHERE catalog_id IS NOT NULL
  AND id NOT IN (SELECT id FROM exercise_before_catalogue)
  AND id NOT IN (SELECT exercise_id FROM workout_exercise)
  AND id NOT IN (SELECT exercise_id FROM training_exercise)
  AND id NOT IN (SELECT exercise_id FROM garmin_exercise_mapping)
  AND id NOT IN (SELECT exercise_id FROM exercise_picture WHERE exercise_id IS NOT NULL);

DROP TABLE exercise_before_catalogue, exercise_picture_before_catalogue, workout_exercise_before_catalogue,
    training_exercise_before_catalogue, garmin_exercise_mapping_before_catalogue;

DELETE FROM flyway_schema_history WHERE version IN ('20261223090000', '20261223100000');

COMMIT;
