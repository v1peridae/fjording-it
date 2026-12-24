import { error, fail } from '@sveltejs/kit';
import { appDatabase, databaseConfigured, withTransaction } from '#lib/server/app-db.ts';
import { currentAdminView, enforceOwner } from '#lib/server/admin.ts';
import {
	listReviewerAudit,
	listReviewerPayouts,
	listReviewers,
	recordReviewerPayout,
	removeReviewer,
	reviewerAllTimeCounts,
	reviewerPaidTotals,
	reviewerPayBalance,
	reviewerStats,
	saveReviewer
} from '#lib/server/northern-store.ts';
import { reviewerAssignment } from '#lib/reviewer-access.ts';
import { owedCents, earnedCents, payTotals, preparePayout, reviewerPayFields } from '#lib/reviewer-pay.ts';
import { median } from '#lib/review-pipeline.ts';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ cookies, setHeaders, url }) => {
	setHeaders({ 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow' });
	const admin = await currentAdminView(cookies, url);
	enforceOwner(admin.status, url);
	if (admin.status !== 'in') error(404, 'Not Found');
	const who = { email: admin.email, handle: admin.handle };
	const from = url.searchParams.get('from') ?? '';
	const to = url.searchParams.get('to') ?? '';
	if (!databaseConfigured()) {
		return {
			view: 'unconfigured' as const,
			...who,
			reviewers: [],
			audit: [],
			stats: [],
			payouts: [],
			pay: { earnedCents: 0, paidCents: 0, owedCents: 0 },
			from,
			to
		};
	}

	const db = await appDatabase();
	const rangeFrom = dateParam(from);
	const rangeTo = dateParam(to);
	const rows = await reviewerStats(db, rangeFrom, rangeTo ? new Date(rangeTo.getTime() + 86400000) : null);
	const byEmail = new Map<string, typeof rows>();
	for (const row of rows) {
		const email = row.email.toLowerCase();
		const list = byEmail.get(email) ?? [];
		list.push(row);
		byEmail.set(email, list);
	}
	const reviewers = await listReviewers(db);
	const allTime = new Map((await reviewerAllTimeCounts(db)).map((row) => [row.email, row.reviewCount]));
	const paid = new Map((await reviewerPaidTotals(db)).map((row) => [row.email, row.paidCents]));
	const emails = new Set([
		...reviewers.map((reviewer) => reviewer.email.toLowerCase()),
		...byEmail.keys(),
		...allTime.keys(),
		...paid.keys()
	]);
	const stats = [...emails].sort().map((email) => {
		const reviews = byEmail.get(email) ?? [];
		const hours = reviews.map((review) => (review.createdAt - review.startedAt) / 3_600_000);
		const count = (decision: string) => reviews.filter((review) => review.decision === decision).length;
		return {
			email,
			total: reviews.length,
			firstPass: reviews.filter((review) => review.stage === 'first_pass').length,
			fraud: reviews.filter((review) => review.stage === 'fraud').length,
			hq: reviews.filter((review) => review.stage === 'hq').length,
			approved: count('approved'),
			rejected: count('rejected'),
			needsChanges: count('needs_changes'),
			medianHours: median(hours),
			lastActive: reviews.length ? new Date(Math.max(...reviews.map((review) => review.createdAt))).toISOString() : '',
			...reviewerPayFields(allTime.get(email) ?? 0, reviews.length, paid.get(email) ?? 0)
		};
	});
	return {
		view: 'ready' as const,
		...who,
		reviewers,
		audit: await listReviewerAudit(db),
		stats,
		payouts: await listReviewerPayouts(db),
		pay: payTotals(stats),
		from,
		to
	};
};

function dateParam(value: string | null): Date | null {
	if (!value) return null;
	const date = new Date(`${value}T00:00:00Z`);
	return Number.isNaN(date.getTime()) ? null : date;
}

export const actions: Actions = {
	save: async ({ request, cookies, url }) => {
		const admin = await currentAdminView(cookies, url);
		enforceOwner(admin.status, url);
		if (admin.status !== 'in') error(404, 'Not Found');
		const data = await request.formData();
		const picked = ['first_pass', 'fraud', 'hq'].filter((stage) => data.get(stage) === 'on');
		const assignment = reviewerAssignment(String(data.get('email') ?? ''), picked);
		if ('error' in assignment) return fail(400, { error: assignment.error, email: String(data.get('email') ?? '') });
		await withTransaction((db) => saveReviewer(db, admin.email, assignment.email, assignment.stages));
	},
	remove: async ({ request, cookies, url }) => {
		const admin = await currentAdminView(cookies, url);
		enforceOwner(admin.status, url);
		if (admin.status !== 'in') error(404, 'Not Found');
		const email = String((await request.formData()).get('email') ?? '').trim().toLowerCase();
		if (!email) return fail(400, { error: 'missing email' });
		await withTransaction((db) => removeReviewer(db, admin.email, email));
	},
	payout: async ({ request, cookies, url }) => {
		const admin = await currentAdminView(cookies, url);
		enforceOwner(admin.status, url);
		if (admin.status !== 'in') error(404, 'Not Found');
		const data = await request.formData();
		const email = String(data.get('email') ?? '');
		const amount = String(data.get('amount') ?? '');
		const note = String(data.get('note') ?? '');
		const result = await withTransaction(async (db) => {
			const balance = await reviewerPayBalance(db, email);
			const prepared = preparePayout({
				reviewerEmail: email,
				amountRaw: amount,
				noteRaw: note,
				owedCents: Math.max(0, owedCents(earnedCents(balance.allTimeReviews), balance.paidCents))
			});
			if ('error' in prepared) return prepared;
			await recordReviewerPayout(db, { ...prepared, recordedBy: admin.email });
			return { ok: true as const, email: prepared.reviewerEmail };
		});
		if ('error' in result) return fail(400, { error: result.error, payoutEmail: email.trim().toLowerCase() });
	}
};
