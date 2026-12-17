import { randomBytes } from 'node:crypto';
import { error, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { HCA_URL } from '$app/env/private';
import { authorizeUrl, devLoginAllowed, hcaConfigured } from '#lib/server/auth.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url, cookies, locals }) => {
	if (locals.user && !url.searchParams.has('refresh')) redirect(303, '/home');
	if (devLoginAllowed) redirect(303, '/auth/dev');
	if (!hcaConfigured) error(503, "Sign in isn't set up yet.");

	const state = randomBytes(16).toString('base64url');
	cookies.set('fjord_oauth_state', state, {
		path: '/auth',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: 600
	});
	redirect(303, authorizeUrl(url.origin, state), { external: [HCA_URL] });
};
