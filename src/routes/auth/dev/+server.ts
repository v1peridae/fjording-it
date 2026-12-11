import { error, redirect } from '@sveltejs/kit';
import { createSession, devLoginAllowed, devUser } from '#lib/server/auth.js';
import { run } from '#lib/server/db.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ cookies }) => {
	if (!devLoginAllowed) error(404);
	const id = devUser();
	run('UPDATE users SET is_admin = 1 WHERE id = ?', id);
	createSession(cookies, id);
	redirect(303, '/home');
};
