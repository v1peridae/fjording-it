import { error } from '@sveltejs/kit';
import { readUpload } from '#lib/server/uploads.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => {
	const upload = await readUpload(params.file);
	if (!upload) error(404);

	return new Response(upload.bytes, {
		headers: {
			'Content-Type': upload.type,
			'Cache-Control': 'public, max-age=31536000, immutable',
			'X-Content-Type-Options': 'nosniff',
			'Content-Security-Policy': "default-src 'none'"
		}
	});
};
