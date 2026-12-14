import { error, fail, redirect } from '@sveltejs/kit';
import { patchSyncedSubmission, pushOutbox } from '#lib/server/airtable-sync.ts';
import { northernAirtableConfigured } from '#lib/airtable-fields.ts';
import { addressCheck, ageYears } from '#lib/participant-identity.ts';
import { privateEnv } from '#lib/server/private-env.ts';
import { canAct } from '#lib/server/access.ts';
import { appDatabase, databaseConfigured, withTransaction } from '#lib/server/app-db.ts';
import { currentAdminView, enforceOwner, enforceStaff } from '#lib/server/admin.ts';
import { formatHours } from '#lib/server/hackatime.ts';
import { liveProjects } from '#lib/server/live-projects.ts';
import { flagTesterSubmissions, getSubmission, latestChecks, latestOutbox, listReviews, participantForSubmission, readHackatimeConnection, recordReview, saveCountedSeconds, saveSubmissionHackatimeSeconds } from '#lib/server/northern-store.ts';
import { presubmitTester } from '#lib/northern.ts';
import { reviewSignalsFor, runSubmissionChecks } from '#lib/server/run-checks.ts';
import {
	airtableEligible,
	applyDecision,
	approvedHours,
	confirmAllowed,
	decisionsFor,
	isStage,
	lapseLinks,
	overrideHours,
	type Decision
} from '#lib/review-pipeline.ts';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

export const load: PageServerLoad = async ({ cookies, setHeaders, url, params }) => {
	setHeaders({ 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow' });
	const admin = await currentAdminView(cookies, url);
	enforceStaff(admin.status, url);
	if (admin.status !== 'in' && admin.status !== 'reviewer') error(404, 'Not Found');
	const id = Number(params.id);
	if (!databaseConfigured() || !Number.isInteger(id)) error(404, 'Not Found');
	const db = await appDatabase();
	await flagTesterSubmissions(db, privateEnv('PRESUBMIT_TESTER_EMAILS')).catch(() => undefined);
	const submission = await getSubmission(db, id);
	if (!submission) error(404, 'Not Found');
	const stage = isStage(submission.stage) ? submission.stage : null;
	const allowed = stage ? await canAct(admin.email, stage, privateEnv('ADMIN_EMAILS')) : false;
	const connection = await readHackatimeConnection(db, submission.email);
	const participantRow = await participantForSubmission(db, id);
	const live = await applyLiveHours(db, submission, participantRow?.id ?? null);
	submission.hackatimeSeconds = live.seconds;
	const airtable = northernAirtableConfigured({
		token: privateEnv('AIRTABLE_TOKEN'),
		baseId: privateEnv('NORTHERN_AIRTABLE_BASE_ID'),
		table: privateEnv('NORTHERN_AIRTABLE_TABLE'),
		signupsBaseId: privateEnv('AIRTABLE_BASE_ID'),
		signupsTable: privateEnv('AIRTABLE_TABLE')
	});
	return {
		role: admin.status === 'in' ? ('owner' as const) : ('reviewer' as const),
		email: admin.email,
		handle: admin.handle,
		githubUsername: connection?.githubUsername ?? null,
		hackatimeUserId: connection?.hackatimeUserId ?? null,
		participant: participantRow
			? {
					...participantRow,
					age: ageYears(participantRow.birthday),
					address: addressCheck(
						participantRow.addressLine1 || participantRow.city || participantRow.country
							? {
									line1: participantRow.addressLine1,
									line2: participantRow.addressLine2,
									city: participantRow.city,
									state: participantRow.state,
									postalCode: participantRow.postalCode,
									country: participantRow.country
								}
							: null
					)
				}
			: null,
		submission,
		reviews: await listReviews(db, id),
		checks: await latestChecks(db, id),
		signals: await reviewSignalsFor(id).catch(() => []),
		outbox: await latestOutbox(db, id),
		allowed,
		decisions: stage ? decisionsFor(stage) : [],
		approved: approvedHours(submission.hackatimeSeconds, submission.overrideHours),
		liveHours: live.liveHours,
		liveNote: live.liveNote,
		airtable: 'error' in airtable ? airtable.error : 'configured',
		hackatimeHours: formatHours(submission.hackatimeSeconds),
		isTest: submission.isTest,
		canConfirm: confirmAllowed({
			hackatimeSeconds: submission.hackatimeSeconds,
			overrideHours: submission.overrideHours,
			tester: presubmitTester(submission.email, privateEnv('PRESUBMIT_TESTER_EMAILS'))
		})
	};
};

export const actions: Actions = {
	review: async ({ request, cookies, url, params }) => {
		const admin = await currentAdminView(cookies, url);
		enforceStaff(admin.status, url);
		if (admin.status !== 'in' && admin.status !== 'reviewer') error(404, 'Not Found');
		const id = Number(params.id);
		const db = await appDatabase();
		const submission = await getSubmission(db, id);
		const stage = submission?.stage;
		if (!submission || !stage || !isStage(stage)) error(404, 'Not Found');
		if (!(await canAct(admin.email, stage, privateEnv('ADMIN_EMAILS')))) error(404, 'Not Found');
		const participantRow = await participantForSubmission(db, id);
		const live = await applyLiveHours(db, submission, participantRow?.id ?? null);
		submission.hackatimeSeconds = live.seconds;

		const data = await request.formData();
		const decision = String(data.get('decision') ?? '') as Decision;
		const next = applyDecision(stage, decision);
		if (!next) return fail(400, { error: 'that decision does not fit this stage' });
		const note = String(data.get('note') ?? '').trim();
		const links = lapseLinks(String(data.get('lapse_links') ?? ''));
		if (!links) return fail(400, { error: 'lapse links need to be comma-separated urls' });
		const hours = overrideHours(String(data.get('override_hours') ?? ''));
		if (hours === undefined) return fail(400, { error: 'override hours must be a number' });
		if (
			decision === 'confirmed' &&
			!confirmAllowed({
				hackatimeSeconds: submission.hackatimeSeconds,
				overrideHours: submission.overrideHours,
				tester: presubmitTester(submission.email, privateEnv('PRESUBMIT_TESTER_EMAILS'))
			})
		) {
			return fail(400, { error: 'under 5h, not eligible to confirm' });
		}

		await withTransaction((db) =>
			recordReview(db, {
				submissionId: id,
				stage,
				reviewerEmail: admin.email,
				decision,
				note: note || null,
				lapseLinks: links,
				technicalFeatures: text(data.get('technical_features')),
				deflationJustification: text(data.get('deflation_justification')),
				alternateTracking: text(data.get('alternate_tracking')),
				additionalJustification: text(data.get('additional_justification')),
				overrideHours: hours,
				nextStage: next.stage,
				nextStatus: next.status
			})
		);
		if (airtableEligible(next.stage, next.status)) await pushOutbox(id);
		redirect(303, `/reviews/${id}`);
	},
	recheck: async ({ cookies, url, params }) => {
		const admin = await currentAdminView(cookies, url);
		enforceStaff(admin.status, url);
		if (admin.status !== 'in' && admin.status !== 'reviewer') error(404, 'Not Found');
		await runSubmissionChecks(Number(params.id));
		redirect(303, `/reviews/${params.id}`);
	},
	sync: async ({ cookies, url, params }) => {
		const admin = await currentAdminView(cookies, url);
		enforceOwner(admin.status, url);
		if (admin.status !== 'in') error(404, 'Not Found');
		const id = Number(params.id);
		const db = await appDatabase();
		const submission = await getSubmission(db, id);
		if (submission) {
			const participantRow = await participantForSubmission(db, id);
			await applyLiveHours(db, submission, participantRow?.id ?? null);
		}
		const outbox = await latestOutbox(db, id);
		if (outbox?.airtableRecordId) await patchSyncedSubmission(id, outbox.airtableRecordId);
		else await pushOutbox(id);
		redirect(303, `/reviews/${params.id}`);
	}
};

async function applyLiveHours(
	db: Awaited<ReturnType<typeof appDatabase>>,
	submission: { id: number; email: string; hackatimeProject: string; hackatimeSeconds: number },
	participantId: number | null
): Promise<{ liveHours: string | null; liveNote: string; seconds: number }> {
	const live = await liveProjects(submission.email).catch(() => null);
	if (!live?.linked) {
		return { liveHours: null, liveNote: "couldn't check live hours: hackatime is not connected", seconds: submission.hackatimeSeconds };
	}
	if (live.failed) {
		return { liveHours: null, liveNote: "couldn't load live hours", seconds: submission.hackatimeSeconds };
	}
	const match = live.projects.find((project) => project.name === submission.hackatimeProject);
	if (!match) {
		return { liveHours: null, liveNote: 'that hackatime project is not on the account now', seconds: submission.hackatimeSeconds };
	}
	const seconds = Math.round(match.seconds);
	if (seconds !== submission.hackatimeSeconds) {
		await saveSubmissionHackatimeSeconds(db, submission.id, seconds);
		if (participantId != null) {
			await saveCountedSeconds(db, {
				participantId,
				email: submission.email,
				project: submission.hackatimeProject,
				seconds
			});
		}
		const outbox = await latestOutbox(db, submission.id);
		if (outbox?.airtableRecordId) await patchSyncedSubmission(submission.id, outbox.airtableRecordId).catch(() => false);
	}
	return { liveHours: formatHours(seconds), liveNote: '', seconds };
}

function text(value: FormDataEntryValue | null): string | null {
	const raw = String(value ?? '').trim();
	return raw || null;
}
