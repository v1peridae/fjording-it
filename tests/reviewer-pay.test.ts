import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	earnedCents,
	formatUsd,
	owedCents,
	parseDollarCents,
	payTotals,
	preparePayout,
	reviewerPayFields
} from '../src/lib/reviewer-pay.ts';
import { recordReviewerPayout, reviewerPayBalance } from '../src/lib/server/northern-store.ts';
import type { Sql } from '../src/lib/server/db.ts';

test('each review earns fifty cents', () => {
	assert.equal(earnedCents(0), 0);
	assert.equal(earnedCents(1), 50);
	assert.equal(earnedCents(3), 150);
	assert.equal(earnedCents(-2), 0);
});

test('owed is all-time earned minus paid', () => {
	assert.equal(owedCents(150, 50), 100);
	assert.equal(owedCents(150, 150), 0);
	assert.equal(owedCents(50, 0), 50);
});

test('formats dollars with two decimals', () => {
	assert.equal(formatUsd(0), '$0.00');
	assert.equal(formatUsd(50), '$0.50');
	assert.equal(formatUsd(150), '$1.50');
	assert.equal(formatUsd(-50), '-$0.50');
});

test('parses dollar amounts and rejects junk', () => {
	assert.equal(parseDollarCents('1.50'), 150);
	assert.equal(parseDollarCents('$0.50'), 50);
	assert.equal(parseDollarCents('2'), 200);
	assert.equal(parseDollarCents('1.5'), 150);
	assert.equal(parseDollarCents(''), null);
	assert.equal(parseDollarCents('1.555'), null);
	assert.equal(parseDollarCents('abc'), null);
});

test('date-filtered earnings stay separate from all-time owed', () => {
	const pay = reviewerPayFields(10, 3, 200);
	assert.equal(pay.allTimeReviews, 10);
	assert.equal(pay.rangeReviews, 3);
	assert.equal(pay.allTimeEarnedCents, 500);
	assert.equal(pay.rangeEarnedCents, 150);
	assert.equal(pay.paidCents, 200);
	assert.equal(pay.owedCents, 300);
});

test('pay totals add earned, paid, and owed', () => {
	assert.deepEqual(
		payTotals([
			{ allTimeEarnedCents: 500, paidCents: 200, owedCents: 300 },
			{ allTimeEarnedCents: 100, paidCents: 100, owedCents: 0 }
		]),
		{ earnedCents: 600, paidCents: 300, owedCents: 300 }
	);
});

test('blank payout amount defaults to the owed balance', () => {
	assert.deepEqual(
		preparePayout({ reviewerEmail: '  Ada@Example.com ', amountRaw: '', noteRaw: '  week 1  ', owedCents: 250 }),
		{ reviewerEmail: 'ada@example.com', amountCents: 250, note: 'week 1' }
	);
});

test('custom payout amount is accepted when it is within the owed balance', () => {
	assert.deepEqual(
		preparePayout({ reviewerEmail: 'ada@example.com', amountRaw: '1.00', noteRaw: '', owedCents: 250 }),
		{ reviewerEmail: 'ada@example.com', amountCents: 100, note: null }
	);
});

test('payout recording rejects empty balances, overpay, and bad amounts', () => {
	assert.deepEqual(preparePayout({ reviewerEmail: 'ada@example.com', amountRaw: '', noteRaw: '', owedCents: 0 }), {
		error: 'nothing owed'
	});
	assert.deepEqual(preparePayout({ reviewerEmail: 'ada@example.com', amountRaw: '3.00', noteRaw: '', owedCents: 250 }), {
		error: 'payout cannot be more than the amount owed'
	});
	assert.deepEqual(preparePayout({ reviewerEmail: 'ada@example.com', amountRaw: 'nope', noteRaw: '', owedCents: 250 }), {
		error: 'enter a dollar amount like 1.50'
	});
	assert.deepEqual(preparePayout({ reviewerEmail: 'not-an-email', amountRaw: '', noteRaw: '', owedCents: 50 }), {
		error: 'need a reviewer email'
	});
});

test('recording a payout writes amount, note, and the owner who recorded it', async () => {
	const calls: { text: string; values?: unknown[] }[] = [];
	const db: Sql = {
		async query(text, values) {
			calls.push({ text, values });
			if (text.includes('INSERT INTO reviewer_payouts')) {
				return {
					rows: [
						{
							id: 7,
							reviewer_email: values?.[0],
							amount_cents: values?.[1],
							note: values?.[2],
							recorded_by: values?.[3],
							created_at: '2026-12-23T15:00:00.000Z'
						}
					]
				};
			}
			if (text.includes('FROM submission_reviews')) return { rows: [{ n: 4 }] };
			if (text.includes('FROM reviewer_payouts')) return { rows: [{ n: 50 }] };
			return { rows: [] };
		}
	};

	const balance = await reviewerPayBalance(db, 'Ada@Example.com');
	assert.deepEqual(balance, { email: 'ada@example.com', allTimeReviews: 4, paidCents: 50 });
	assert.equal(owedCents(earnedCents(balance.allTimeReviews), balance.paidCents), 150);

	const prepared = preparePayout({
		reviewerEmail: balance.email,
		amountRaw: '',
		noteRaw: 'paid in full',
		owedCents: 150
	});
	assert.ok(!('error' in prepared));
	if ('error' in prepared) return;

	const recorded = await recordReviewerPayout(db, { ...prepared, recordedBy: 'johnny@hackclub.com' });
	assert.equal(recorded.amountCents, 150);
	assert.equal(recorded.note, 'paid in full');
	assert.equal(recorded.recordedBy, 'johnny@hackclub.com');
	assert.equal(recorded.reviewerEmail, 'ada@example.com');
	const insert = calls.find((call) => call.text.includes('INSERT INTO reviewer_payouts'));
	assert.deepEqual(insert?.values, ['ada@example.com', 150, 'paid in full', 'johnny@hackclub.com']);
});
