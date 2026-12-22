import { redirect } from '@sveltejs/kit';
import { run } from '#lib/server/db.js';
import { userStats } from '#lib/server/stats.js';
import { GOAL_HOURS, NORTHERN_CHALLENGE, TABLOIDS } from '#lib/config.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.user!;
	const stats = await userStats(user);
	const msLeft = Date.parse(NORTHERN_CHALLENGE.closes) - Date.now();
	const hoursLeft = Math.floor(msLeft / 3_600_000);

	return {
		goal: GOAL_HOURS,
		logged: stats.logged,
		shipped: stats.shipped,
		reviewed: stats.reviewed,
		hackatimeError: stats.hackatime.error,
		challenge:
			msLeft > 0
				? {
						...NORTHERN_CHALLENGE,
						left:
							hoursLeft >= 48
								? `${Math.floor(hoursLeft / 24)} days left`
								: hoursLeft >= 1
									? `${hoursLeft} hour${hoursLeft === 1 ? '' : 's'} left`
									: 'closing within the hour'
					}
				: null,
		tabloid: TABLOIDS[Math.floor(Math.random() * TABLOIDS.length)],
		projects: stats.projects.map((p) => ({
			id: p.id,
			title: p.title,
			description: p.description,
			banner: p.banner,
			color: p.color,
			hours: p.hours
		}))
	};
};

export const actions: Actions = {
	create: ({ locals }) => {
		const { lastInsertRowid } = run(
			'INSERT INTO projects (user_id, title) VALUES (?, ?)',
			locals.user!.id,
			'Untitled project'
		);
		redirect(303, `/projects/${lastInsertRowid}?new`);
	}
};
