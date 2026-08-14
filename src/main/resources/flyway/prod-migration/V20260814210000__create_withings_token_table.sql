CREATE TABLE IF NOT EXISTS withings_token
(
    id            SERIAL PRIMARY KEY,
    access_token  VARCHAR(512)             NOT NULL,
    refresh_token VARCHAR(512)             NOT NULL,
    expires_at    TIMESTAMP WITH TIME ZONE NOT NULL
);
