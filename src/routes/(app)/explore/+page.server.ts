import { all } from '#lib/server/db.js';
import { round1 } from '#lib/server/stats.js';
import type { PageServerLoad } from './$types';

type Row = {
	id: number;
	title: string;
	description: string;
	banner: string | null;
	color: string | null;
	hours: number;
	demo: string | null;
	repo: string | null;
};

const isWeb = (url: string | null) => !!url && /^https?:\/\//i.test(url);

/**
 * Only projects with an approved ship show up here, and the cards link out to
 * the public demo (or repo) the fjorder submitted, never to private project pages.
 */
export const load: PageServerLoad = () => {
	const rows = all<Row>(
		`SELECT p.id, p.title, p.description, p.banner, p.color,
			SUM(COALESCE(s.approved_hours, s.code_hours + s.art_hours)) AS hours,
			(SELECT demo_url FROM ships WHERE project_id = p.id AND status = 'approved' ORDER BY id DESC LIMIT 1) AS demo,
			(SELECT repo_url FROM ships WHERE project_id = p.id AND status = 'approved' ORDER BY id DESC LIMIT 1) AS repo,
			MAX(COALESCE(s.reviewed_at, s.created_at)) AS at
		FROM ships s JOIN projects p ON p.id = s.project_id
		WHERE s.status = 'approved'
		GROUP BY p.id
		ORDER BY at DESC
		LIMIT 40`
	);

	return {
		projects: rows.map((r) => ({
			id: r.id,
			title: r.title,
			description: r.description,
			banner: r.banner,
			color: r.color,
			hours: round1(r.hours),
			href: isWeb(r.demo) ? r.demo! : isWeb(r.repo) ? r.repo! : null
		}))
	};
};
