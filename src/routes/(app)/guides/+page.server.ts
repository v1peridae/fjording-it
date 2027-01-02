import { GUIDES_OPEN } from '#lib/config.js';
import { guides } from '#lib/server/guides.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
	open: GUIDES_OPEN,
	guides: (GUIDES_OPEN ? guides : []).map(({ slug, title, description, stitch, color, cardImage }) => ({
		slug,
		title,
		description,
		stitch,
		color,
		cardImage
	}))
});
