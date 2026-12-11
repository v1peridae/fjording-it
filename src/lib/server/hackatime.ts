import { HACKATIME_API_KEY, HACKATIME_URL } from '$app/env/private';
import { devLoginAllowed } from './auth';
import { PROGRAM_START } from '#lib/config.js';
import type { User } from '#lib/types.js';

export type HackatimeProject = { name: string; seconds: number };
export type HackatimeResult = { projects: HackatimeProject[]; error?: string };

const TTL = 2 * 60 * 1000;
const cache = new Map<string, { at: number; result: HackatimeResult }>();

const DEMO: HackatimeProject[] = [
	{ name: 'fjord-weather-bot', seconds: 14.2 * 3600 },
	{ name: 'swan-pond-sim', seconds: 6.1 * 3600 },
	{ name: 'dotfiles', seconds: 2.4 * 3600 }
];

export async function hackatimeProjects(user: User): Promise<HackatimeResult> {
	if (!user.slack_id) {
		if (devLoginAllowed && user.hca_id === 'dev-user') return { projects: DEMO };
		return {
			projects: [],
			error: "Your Hack Club account has no Slack ID linked, so we can't find you on Hackatime."
		};
	}

	const hit = cache.get(user.slack_id);
	if (hit && Date.now() - hit.at < TTL) return hit.result;

	const url = new URL(`/api/v1/users/${encodeURIComponent(user.slack_id)}/stats`, HACKATIME_URL);
	url.searchParams.set('features', 'projects');
	url.searchParams.set('start_date', PROGRAM_START);

	let result: HackatimeResult;
	try {
		const res = await fetch(url, {
			headers: {
				Accept: 'application/json',
				...(HACKATIME_API_KEY && { Authorization: `Bearer ${HACKATIME_API_KEY}` })
			},
			signal: AbortSignal.timeout(8000)
		});
		if (res.status === 404) {
			result = {
				projects: [],
				error: "We couldn't find you on Hackatime yet. Set it up, then code for a bit."
			};
		} else if (!res.ok) {
			throw new Error(`${res.status}: ${await res.text()}`);
		} else {
			const body = await res.json();
			const list: { name: string; total_seconds: number }[] = body?.data?.projects ?? [];
			result = {
				projects: list
					.filter((p) => p.name && p.total_seconds > 0)
					.map((p) => ({ name: p.name, seconds: p.total_seconds }))
					.sort((a, b) => b.seconds - a.seconds)
			};
		}
	} catch (err) {
		console.error('hackatime said no:', err);
		return (
			hit?.result ?? {
				projects: [],
				error: "Hackatime isn't answering right now. Your hours are safe; try again soon."
			}
		);
	}

	cache.set(user.slack_id, { at: Date.now(), result });
	return result;
}

export function hoursFor(projects: HackatimeProject[], names: string[]) {
	const wanted = new Set(names);
	return projects.filter((p) => wanted.has(p.name)).reduce((sum, p) => sum + p.seconds, 0) / 3600;
}
