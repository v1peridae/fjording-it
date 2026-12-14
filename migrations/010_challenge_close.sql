-- Shipping closes Wed Dec 16, 2026, 12:00 PM America/New_York
-- (2026-12-16T17:00:00Z). Same instant as DEADLINE in src/lib/hackathon.ts.
-- Updates one timestamp. Does not delete rows.

UPDATE challenges
SET ends_at = '2026-12-16T17:00:00Z'
WHERE slug = 'northern';
