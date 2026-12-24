import { fail, redirect } from '@sveltejs/kit';
import { privateEnv } from '#lib/server/private-env.ts';
import { seal } from '#lib/server/admin-auth.ts';
import { northernPageAllowed, currentParticipant } from '#lib/server/participant.ts';
import { appDatabase, DatabaseUnconfigured } from '#lib/server/app-db.ts';
import { databaseConfigured } from '#lib/server/app-db.ts';
import { hackatimeCredentials, hoursLine } from '#lib/server/hackatime.ts';
import { countedSeconds, liveProjects } from '#lib/server/live-projects.ts';
import { refreshPerson } from '#lib/server/coding-dau.ts';
import {
	HackatimeProjectTaken,
	clearSubmissionDraft,
	insertSubmission,
	readSubmissionDraft,
	saveSubmissionDraft,
	isUniqueViolation,
	NORTHERN_SLUG,
	ownSubmission,
	ownSubmitterView,
	participantProject,
	readAllTimeSeconds,
	readHackatimeConnection
} from '#lib/server/northern-store.ts';
import { runSubmissionChecks } from '#lib/server/run-checks.ts';
import { sniffImage } from '#lib/northern.ts';
import { CHALLENGE_SPAN } from '#lib/hackathon.ts';
import { lockReason } from '#lib/participant-edit.ts';
import { canSubmit, cleanDescription, cleanProjectName, hoursEligible, httpUrl, presubmitTester, shipFieldError, STORY_LIMIT, submitPhase } from '#lib/northern.ts';
import type { Actions, PageServerLoad } from './$types';

export const prerender = false;

const SHIPPED = 'northern_shipped';
const MAX_SCREENSHOT = 5_000_000;

export const load: PageServerLoad = async ({ cookies, setHeaders, url }) => {
	setHeaders({ 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow' });

	const access = await northernPageAllowed(cookies, url);
	const participant = await currentParticipant(cookies, url);

	const shipped = cookies.get(SHIPPED) === '1';
	if (shipped) {
		cookies.delete(SHIPPED, { path: '/hackathon', httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:' });
	}

	const configured = Boolean(hackatimeCredentials({
		HACKATIME_CLIENT_ID: privateEnv('HACKATIME_CLIENT_ID'),
		HACKATIME_CLIENT_SECRET: privateEnv('HACKATIME_CLIENT_SECRET')
	}));
	const phase = submitPhase(new Date());
	const tester = presubmitTester(participant?.email, privateEnv('PRESUBMIT_TESTER_EMAILS'));
	const allowed = canSubmit(phase, access.admin || tester);
	const notice = signinNotice(url.searchParams.get('signin')) ?? hackatimeNotice(url.searchParams.get('hackatime'), configured);

	let github: string | null = null;
	let linked = false;
	let projectsFailed = false;
	let owned: { name: string; hackatimeProject: string } | null = null;
	let tracker: { hours: string; eligible: boolean; unknown: boolean } | null = null;

	let draft: { project: string; description: string; repo: string; demo: string } | null = null;
	const db = participant && databaseConfigured() ? await appDatabase().catch(() => null) : null;
	if (db && participant) {
		owned = await participantProject(db, participant.id).catch(() => null);
		draft = await readSubmissionDraft(db, participant.id).catch(() => null);
	}
	const mine = db && participant ? await ownSubmission(db, participant.id).catch(() => null) : null;
	const review = db && participant && mine ? await ownSubmitterView(db, participant.id).catch(() => null) : null;
	if (participant && configured && databaseConfigured()) {
		try {
			const live = await liveProjects(participant.email, tester);
			github = live.github;
			linked = live.linked;
			projectsFailed = live.failed;
		} catch {
			projectsFailed = true;
		}
	}
	if (participant && owned && databaseConfigured()) {
		await refreshPerson(
			await appDatabase(),
			{
				participantId: participant.id,
				email: participant.email,
				hackatimeProject: owned.hackatimeProject
			},
			new Date(),
			true
		).catch(() => 'failed' as const);
		const seconds = await readAllTimeSeconds(await appDatabase(), participant.id).catch(() => null);
		const line = hoursLine(seconds, phase === 'early');
		tracker = { ...line, eligible: !line.unknown && hoursEligible(seconds ?? 0, tester) };
	} else if (phase === 'early') {
		tracker = { ...hoursLine(0, true), eligible: false };
	}

	const sessionSecret = privateEnv('ADMIN_SESSION_SECRET');
	const ticket =
		participant && configured && sessionSecret
			? await seal(
					{ purpose: 'hackatime-start', email: participant.email, exp: Date.now() + 10 * 60 * 1000 },
					sessionSecret
				)
			: null;

	return {
		handle: null,
		participant: participant
			? { email: participant.email, name: participant.name, verificationStatus: participant.verificationStatus }
			: null,
		phase,
		allowed,
		relaxHours: tester,
		preview: phase === 'early',
		configured,
		connected: linked && !projectsFailed,
		owned,
		tracker,
		projectsFailed,
		github,
		ticket,
		notice,
		shipped,
		draft,
		saved: mine
			? {
					project: mine.projectName,
					description: mine.description,
					repo: mine.repoUrl,
					demo: mine.demoUrl,
					hasScreenshot: mine.hasScreenshot
				}
			: null,
		storyLimit: STORY_LIMIT,
		shippedAlready: Boolean(mine),
		entryLocked: mine ? lockReason(mine.stage, mine.status) : null,
		review
	};
};

function signinNotice(flag: string | null): string | null {
	if (flag === 'failed') return "sign-in didn't work. try again.";
	return null;
}

function hackatimeNotice(flag: string | null, configured: boolean): string | null {
	if (flag === 'failed') return "hackatime didn't connect. try the link again.";
	if (flag === 'unconfigured' || (flag === 'connected' && !configured)) return 'Hackatime not connected yet';
	return null;
}

export const actions: Actions = {
	draft: async ({ request, cookies, url }) => {
		const participant = await currentParticipant(cookies, url);
		if (!participant || !databaseConfigured()) return { saved: false };
		const data = await request.formData();
		await saveSubmissionDraft(await appDatabase(), participant.id, {
			project: String(data.get('project') ?? '').slice(0, 200),
			description: String(data.get('description') ?? '').slice(0, STORY_LIMIT),
			repo: String(data.get('repo') ?? '').slice(0, 300),
			demo: String(data.get('demo') ?? '').slice(0, 300)
		});
		return { saved: true };
	},
	ship: async ({ request, cookies, url }) => {
		const access = await northernPageAllowed(cookies, url);
		const participant = await currentParticipant(cookies, url);

		const data = await request.formData();
		const project = String(data.get('project') ?? '');
		const description = String(data.get('description') ?? '');
		const repo = String(data.get('repo') ?? '');
		const demo = String(data.get('demo') ?? '');
		const picked = String(data.get('hackatime') ?? '');
		const values = { project, description, repo, demo, hackatime: picked };
		if (!participant) return fail(401, { ...values, error: 'sign in with hack club first' });

		const phase = submitPhase(new Date());
		const tester = presubmitTester(participant.email, privateEnv('PRESUBMIT_TESTER_EMAILS'));
		if (!canSubmit(phase, access.admin || tester)) {
			return fail(403, { ...values, error: phase === 'closed' ? "that's a wrap" : CHALLENGE_SPAN });
		}

		const fieldError = shipFieldError({ project, description, repo, demo });
		if (fieldError) return fail(400, { ...values, error: fieldError });
		const name = cleanProjectName(project);
		const story = cleanDescription(description);
		const repoUrl = httpUrl(repo);
		const demoUrl = httpUrl(demo);
		if (!name || !story || !repoUrl || !demoUrl) {
			return fail(400, { ...values, error: fieldError ?? 'check the name, the story, and both links' });
		}

		const owned = await participantProject(await appDatabase(), participant.id);
		if (!owned || owned.hackatimeProject !== picked) {
			return fail(400, { ...values, error: 'create a project and link Hackatime first' });
		}
		const seconds = await countedSeconds(participant.email, owned.hackatimeProject, participant.id);
		if (seconds == null && !tester) return fail(400, { ...values, error: "couldn't check Hackatime hours yet" });
		if (seconds != null && !hoursEligible(seconds, tester)) return fail(400, { ...values, error: 'under 5h, not eligible yet' });

		const file = data.get('screenshot');
		if (!(file instanceof File) || file.size === 0) {
			return fail(400, { ...values, error: 'add a png or jpg screenshot' });
		}
		if (file.size > MAX_SCREENSHOT) return fail(400, { ...values, error: 'that screenshot is too big' });
		const bytes = new Uint8Array(await file.arrayBuffer());
		const kind = sniffImage(bytes);
		if (!kind) return fail(400, { ...values, error: 'add a png or jpg screenshot' });

		let submissionId: number;
		try {
			submissionId = await insertSubmission(await appDatabase(), {
				challenge: NORTHERN_SLUG,
				email: participant.email,
				participantId: participant.id,
				hackatimeUserId: (await readHackatimeConnection(await appDatabase(), participant.email))?.hackatimeUserId ?? null,
				projectName: name,
				description: story,
				repoUrl,
				demoUrl,
				screenshot: bytes,
				screenshotType: kind === 'png' ? 'image/png' : kind === 'jpg' ? 'image/jpeg' : 'image/webp',
				hackatimeProject: owned.hackatimeProject,
				hackatimeSeconds: seconds ?? 0,
				isTest: tester
			});
		} catch (err) {
			if (err instanceof DatabaseUnconfigured) return fail(500, { ...values, error: 'database is not configured' });
			if (err instanceof HackatimeProjectTaken || isUniqueViolation(err)) {
				return fail(409, { ...values, error: 'that hackatime project was already submitted' });
			}
			throw err;
		}
		await runSubmissionChecks(submissionId).catch(() => undefined);
		await clearSubmissionDraft(await appDatabase(), participant.id).catch(() => undefined);

		cookies.set(SHIPPED, '1', {
			path: '/hackathon',
			httpOnly: true,
			sameSite: 'lax',
			secure: url.protocol === 'https:',
			maxAge: 120
		});
		redirect(303, '/hackathon/submit');
	}
};
