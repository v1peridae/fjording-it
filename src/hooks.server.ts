import type { Handle } from '@sveltejs/kit/hooks';
import { sessionUser } from '#lib/server/auth.js';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = sessionUser(event.cookies);
	return resolve(event);
};
