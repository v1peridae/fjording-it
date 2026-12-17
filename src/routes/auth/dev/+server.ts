import { error, redirect } from '@sveltejs/kit';
import { createSession, devLoginAllowed, devUser } from '#lib/server/auth.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ cookies }) => {
	if (!devLoginAllowed) error(404);
	createSession(cookies, devUser());
	redirect(303, '/home');
};
