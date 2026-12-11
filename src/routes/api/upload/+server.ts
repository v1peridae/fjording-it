import { error, json } from '@sveltejs/kit';
import { saveUpload, UploadError } from '#lib/server/uploads.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.user) error(401, 'sign in first');

	const file = (await request.formData()).get('file');
	if (!(file instanceof File)) error(400, 'no image attached');

	try {
		return json({ url: await saveUpload(file) });
	} catch (err) {
		if (err instanceof UploadError) error(400, err.message);
		throw err;
	}
};
