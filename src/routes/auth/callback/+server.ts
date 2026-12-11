import { error, redirect } from '@sveltejs/kit';
import { createSession, fetchIdentity, hcaConfigured, upsertIdentity } from '#lib/server/auth.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, cookies }) => {
	if (!hcaConfigured) error(503, "Sign in isn't set up yet.");

	const expected = cookies.get('fjord_oauth_state');
	cookies.delete('fjord_oauth_state', { path: '/auth' });

	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	if (url.searchParams.get('error')) redirect(303, '/');
	if (!code || !state || state !== expected)
		error(400, 'That sign-in link expired. Try signing in again.');

	let userId: number;
	try {
		userId = upsertIdentity(await fetchIdentity(url.origin, code));
	} catch (err) {
		console.error('hack club auth said no:', err);
		error(502, "Hack Club Auth didn't let us in. Try again in a moment.");
	}

	createSession(cookies, userId);
	redirect(303, '/home');
};
