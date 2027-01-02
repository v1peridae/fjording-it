import { error, redirect } from '@sveltejs/kit';
import { GUIDES_OPEN } from '#lib/config.js';
import { guideBySlug, guides } from '#lib/server/guides.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	if (!GUIDES_OPEN) redirect(307, '/guides');
	const guide = guideBySlug(params.slug);
	if (!guide) error(404, 'No guide by that name');
	const i = guides.indexOf(guide);
	const next = guides[i + 1];
	return {
		guide: { title: guide.title, author: guide.author, html: guide.html, headings: guide.headings },
		next: next ? { slug: next.slug, title: next.title } : null
	};
};
