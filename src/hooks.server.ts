import type { Handle } from '@sveltejs/kit/hooks';
import { sessionUser } from '#lib/server/auth.js';

const SIGNED_IN_ONLY = /^\/(home|projects|shop|explore|guides|admin)(\/|$)/;

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = sessionUser(event.cookies);

	if (!event.locals.user && SIGNED_IN_ONLY.test(event.url.pathname)) {
		if (event.request.method === 'GET' || event.request.method === 'HEAD') {
			return new Response(null, { status: 303, headers: { location: '/auth/login' } });
		}
		return new Response('Sign in first.', { status: 401 });
	}

	return resolve(event);
};
