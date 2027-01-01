import { error, json } from '@sveltejs/kit';
import { landCatch, TooSoon } from '#lib/server/fishing.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ locals }) => {
	if (!locals.user) error(401, 'sign in first');
	try {
		return json(landCatch(locals.user.id));
	} catch (err) {
		if (err instanceof TooSoon) error(429, 'the fish need a moment to come back');
		throw err;
	}
};
