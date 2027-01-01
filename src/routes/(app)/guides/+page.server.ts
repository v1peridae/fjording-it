import { guides } from '#lib/server/guides.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	guides: guides.map(({ slug, title, description, stitch, color, cardImage }) => ({
		slug,
		title,
		description,
		stitch,
		color,
		cardImage
	}))
});
