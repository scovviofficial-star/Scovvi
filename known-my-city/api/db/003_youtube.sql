-- Shorts that play in YouTube's own player. We keep the link and the credit, never the video.
ALTER TABLE shorts ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE shorts ADD COLUMN youtube_id text, ADD COLUMN channel text, ADD COLUMN channel_url text, ADD COLUMN thumb_url text,
  ADD COLUMN wide boolean NOT NULL DEFAULT false, ADD COLUMN checked_at timestamptz;
ALTER TABLE shorts ADD CONSTRAINT shorts_has_maker CHECK (user_id IS NOT NULL OR (youtube_id IS NOT NULL AND channel IS NOT NULL));
CREATE UNIQUE INDEX shorts_youtube ON shorts (city_id, youtube_id);
