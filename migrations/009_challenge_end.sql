-- The Northern Challenge now ends Mon Dec 14, 2026, 12:00am America/New_York
-- (2026-12-14T05:00:00Z), the end of Sunday Dec 13 ET.
-- Updates one timestamp. Does not delete rows.

UPDATE challenges
SET ends_at = '2026-12-14T05:00:00Z'
WHERE slug = 'northern';
