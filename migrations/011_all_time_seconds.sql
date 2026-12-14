-- Cached all-time Hackatime seconds for the linked project.
-- Prize hours read this column. The Nov 26 window is not the total.

ALTER TABLE participant_projects
ADD COLUMN IF NOT EXISTS all_time_seconds integer;
