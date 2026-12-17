import { all, one } from './db';
import { hackatimeProjects, hoursFor, type HackatimeResult } from './hackatime';
import { THREADS_PER_HOUR } from '#lib/config.js';
import type { Project, User } from '#lib/types.js';

export const round1 = (n: number) => Math.round(n * 10) / 10;

export const linked = (project: Pick<Project, 'hackatime_projects'>): string[] => {
	try {
		const names = JSON.parse(project.hackatime_projects);
		return Array.isArray(names) ? names.filter((n) => typeof n === 'string') : [];
	} catch {
		return [];
	}
};

export function projectHours(project: Project, hackatime: HackatimeResult) {
	const code = hoursFor(hackatime.projects, linked(project));
	const art = one<{ h: number }>(
		"SELECT COALESCE(SUM(hours), 0) AS h FROM stitches WHERE project_id = ? AND kind = 'art'",
		project.id
	)!.h;
	return { code, art };
}

export function shippedHours(projectId: number) {
	return one<{ code: number; art: number }>(
		`SELECT COALESCE(SUM(code_hours), 0) AS code, COALESCE(SUM(art_hours), 0) AS art
		 FROM ships WHERE project_id = ? AND status != 'changes'`,
		projectId
	)!;
}

export function threads(userId: number) {
	const { earned } = one<{ earned: number }>(
		"SELECT COALESCE(SUM(approved_hours), 0) AS earned FROM ships WHERE user_id = ? AND status = 'approved'",
		userId
	)!;
	const { spent } = one<{ spent: number }>(
		"SELECT COALESCE(SUM(price), 0) AS spent FROM orders WHERE user_id = ? AND status != 'refunded'",
		userId
	)!;
	return Math.floor(earned * THREADS_PER_HOUR) - spent;
}

export async function userStats(user: User) {
	const hackatime = await hackatimeProjects(user);
	const projects = all<Project>(
		'SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC, id DESC',
		user.id
	);

	const hours = new Map(projects.map((p) => [p.id, projectHours(p, hackatime)]));
	const logged = [...hours.values()].reduce((sum, h) => sum + h.code + h.art, 0);

	const ships = one<{ shipped: number; reviewed: number }>(
		`SELECT
			COALESCE(SUM(CASE WHEN status IN ('pending', 'approved') THEN code_hours + art_hours END), 0) AS shipped,
			COALESCE(SUM(CASE WHEN status = 'approved' THEN approved_hours END), 0) AS reviewed
		 FROM ships WHERE user_id = ?`,
		user.id
	)!;

	return {
		hackatime,
		projects: projects.map((p) => {
			const h = hours.get(p.id)!;
			return { ...p, hours: round1(h.code + h.art) };
		}),
		logged: round1(logged),
		shipped: round1(ships.shipped),
		reviewed: round1(ships.reviewed)
	};
}
