import { error, json } from '@sveltejs/kit';
import { leaderboard, type Metric, type Range } from '#lib/server/fishing.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals, url }) => {
	if (!locals.user) error(401, 'sign in first');
	const range = (url.searchParams.get('range') ?? 'daily') as Range;
	const metric = (url.searchParams.get('metric') ?? 'weight') as Metric;
	if (!['daily', 'weekly', 'all'].includes(range) || !['weight', 'points'].includes(metric)) error(400, 'unknown leaderboard');
	return json(leaderboard(range, metric));
};
