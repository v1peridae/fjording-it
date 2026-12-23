/** Reviewers earn this many cents for each recorded review. */
export const REVIEW_PAY_CENTS = 50;

export function earnedCents(reviewCount: number): number {
	if (!Number.isFinite(reviewCount) || reviewCount <= 0) return 0;
	return Math.trunc(reviewCount) * REVIEW_PAY_CENTS;
}

export function owedCents(earned: number, paid: number): number {
	return Math.trunc(earned) - Math.trunc(paid);
}

export function formatUsd(cents: number): string {
	const negative = cents < 0;
	const abs = Math.abs(Math.trunc(cents));
	const dollars = Math.floor(abs / 100);
	const remainder = String(abs % 100).padStart(2, '0');
	return `${negative ? '-' : ''}$${dollars}.${remainder}`;
}

/** Parse a dollar amount such as `1`, `1.5`, or `$1.50` into cents. */
export function parseDollarCents(raw: string): number | null {
	const trimmed = raw.trim().replace(/^\$/, '').replaceAll(',', '');
	if (!trimmed) return null;
	if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
	const [whole, frac = ''] = trimmed.split('.');
	const cents = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
	if (!Number.isSafeInteger(cents)) return null;
	return cents;
}

export type ReviewerPayFields = {
	allTimeReviews: number;
	rangeReviews: number;
	allTimeEarnedCents: number;
	rangeEarnedCents: number;
	paidCents: number;
	owedCents: number;
};

export function reviewerPayFields(allTimeReviews: number, rangeReviews: number, paidCents: number): ReviewerPayFields {
	const allTimeEarnedCents = earnedCents(allTimeReviews);
	const paid = Math.max(0, Math.trunc(paidCents) || 0);
	return {
		allTimeReviews: Math.max(0, Math.trunc(allTimeReviews) || 0),
		rangeReviews: Math.max(0, Math.trunc(rangeReviews) || 0),
		allTimeEarnedCents,
		rangeEarnedCents: earnedCents(rangeReviews),
		paidCents: paid,
		owedCents: owedCents(allTimeEarnedCents, paid)
	};
}

export function payTotals(rows: { allTimeEarnedCents: number; paidCents: number; owedCents: number }[]) {
	return rows.reduce(
		(sum, row) => ({
			earnedCents: sum.earnedCents + row.allTimeEarnedCents,
			paidCents: sum.paidCents + row.paidCents,
			owedCents: sum.owedCents + row.owedCents
		}),
		{ earnedCents: 0, paidCents: 0, owedCents: 0 }
	);
}

export type PayoutDraft = {
	reviewerEmail: string;
	amountRaw: string;
	noteRaw: string;
	owedCents: number;
};

export function preparePayout(
	draft: PayoutDraft
): { reviewerEmail: string; amountCents: number; note: string | null } | { error: string } {
	const reviewerEmail = draft.reviewerEmail.trim().toLowerCase();
	if (!reviewerEmail || !reviewerEmail.includes('@')) return { error: 'need a reviewer email' };
	if (draft.owedCents <= 0) return { error: 'nothing owed' };
	const amountCents = draft.amountRaw.trim() === '' ? draft.owedCents : parseDollarCents(draft.amountRaw);
	if (amountCents == null) return { error: 'enter a dollar amount like 1.50' };
	if (amountCents <= 0) return { error: 'payout must be more than $0.00' };
	if (amountCents > draft.owedCents) return { error: 'payout cannot be more than the amount owed' };
	const note = draft.noteRaw.trim().slice(0, 500);
	return { reviewerEmail, amountCents, note: note || null };
}
