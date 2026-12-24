-- Reviewer payouts recorded by an owner. Each review earns $0.50.
-- Creates a table and index only. Does not remove existing rows.

CREATE TABLE IF NOT EXISTS reviewer_payouts (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	reviewer_email text NOT NULL,
	amount_cents integer NOT NULL,
	note text,
	recorded_by text NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	CONSTRAINT reviewer_payouts_amount CHECK (amount_cents > 0)
);

CREATE INDEX IF NOT EXISTS reviewer_payouts_reviewer_idx ON reviewer_payouts (reviewer_email, created_at DESC);
