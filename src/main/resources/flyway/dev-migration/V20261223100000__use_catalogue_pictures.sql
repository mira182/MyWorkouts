DELETE
FROM exercise_picture
WHERE id IN (SELECT id FROM exercise_picture_before_catalogue)
  AND exercise_id IN (SELECT id FROM exercise WHERE catalog_id IS NOT NULL);
