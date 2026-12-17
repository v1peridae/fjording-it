import { error, fail } from '@sveltejs/kit';
import { dev } from '$app/env';
import { all, one, run } from '#lib/server/db.js';
import { round1 } from '#lib/server/stats.js';
import { copyShipToYsws, yswsConfigured } from '#lib/server/ysws.js';
import type { Ship, ShipStatus, User } from '#lib/types.js';
import type { Actions, PageServerLoad } from './$types';

const requireAdmin = (user: User | null) => {
	if (!user?.is_admin) error(404);
	return user;
};

type Row = Ship & {
	title: string;
	description: string;
	banner: string | null;
	username: string;
	slack_id: string | null;
	verification_status: string | null;
	journals: number;
	reviewer: string | null;
};

const SHIP_QUERY = `
	SELECT ships.*, projects.title, projects.description, projects.banner, users.username, users.slack_id,
		users.verification_status,
		(SELECT COUNT(*) FROM stitches WHERE stitches.project_id = ships.project_id) AS journals,
		(SELECT username FROM users r WHERE r.id = ships.reviewer_id) AS reviewer
	FROM ships JOIN projects ON projects.id = ships.project_id JOIN users ON users.id = ships.user_id`;

export const load: PageServerLoad = ({ locals }) => {
	requireAdmin(locals.user);
	const shape = (s: Row) => ({
		id: s.id,
		projectId: s.project_id,
		title: s.title,
		description: s.description,
		banner: s.banner,
		username: s.username,
		slackId: s.slack_id,
		verified: s.verification_status === 'verified',
		journals: s.journals,
		code: round1(s.code_hours),
		art: round1(s.art_hours),
		claimed: round1(s.code_hours + s.art_hours),
		approved: s.approved_hours,
		status: s.status,
		feedback: s.feedback,
		reviewer: s.reviewer,
		repo: s.repo_url,
		demo: s.demo_url,
		quest: s.quest,
		hardware: s.hardware === 1,
		hackatime: JSON.parse(s.hackatime_projects) as string[],
		at: s.created_at
	});

	return {
		queue: all<Row>(
			`${SHIP_QUERY} WHERE ships.status = 'pending' ORDER BY ships.created_at ASC`
		).map(shape),
		recent: all<Row>(
			`${SHIP_QUERY} WHERE ships.status != 'pending' ORDER BY ships.reviewed_at DESC LIMIT 20`
		).map(shape),
		yswsConfigured,
		uncopied: yswsConfigured
			? all<Row>(
					`${SHIP_QUERY} WHERE ships.status = 'approved' AND ships.ysws_synced_at IS NULL ORDER BY ships.reviewed_at ASC`
				).map(shape)
			: [],
		orders: all<{
			id: number;
			item: string;
			price: number;
			username: string;
			email: string;
			created_at: string;
		}>(
			`SELECT orders.id, shop_items.name AS item, orders.price, users.username, users.email, orders.created_at
			 FROM orders JOIN shop_items ON shop_items.id = orders.item_id JOIN users ON users.id = orders.user_id
			 WHERE orders.status = 'pending' ORDER BY orders.created_at ASC`
		)
	};
};

const STATUSES: ShipStatus[] = ['approved', 'changes', 'rejected'];

export const actions: Actions = {
	review: async ({ locals, request, url }) => {
		const reviewer = requireAdmin(locals.user);
		const data = await request.formData();
		const id = Number(data.get('ship'));
		const status = String(data.get('status')) as ShipStatus;
		const feedback = String(data.get('feedback') ?? '').trim();
		const hours = Number(data.get('hours'));

		const ship = one<Ship>("SELECT * FROM ships WHERE id = ? AND status = 'pending'", id);
		if (!ship) return fail(404, { ship: id, message: 'That ship was already reviewed.' });
		if (!STATUSES.includes(status))
			return fail(400, { ship: id, message: 'Pick approve, changes or reject.' });
		if (ship.user_id === reviewer.id && !dev)
			return fail(403, { ship: id, message: 'Someone else has to review your own ships.' });
		const owner = one<User>('SELECT * FROM users WHERE id = ?', ship.user_id)!;
		if (status === 'approved' && owner.verification_status !== 'verified') {
			return fail(400, {
				ship: id,
				message:
					"They aren't ID-verified on Hack Club Auth, so this can't be approved. Ask for changes instead."
			});
		}

		const claimed = ship.code_hours + ship.art_hours;
		if (status === 'approved' && !(hours >= 0 && hours <= claimed + 0.05)) {
			return fail(400, {
				ship: id,
				message: `Approved hours must be between 0 and ${round1(claimed)}.`
			});
		}
		if (status !== 'approved' && !feedback) {
			return fail(400, { ship: id, message: 'Tell them why, so they can fix it.' });
		}
		if (status === 'approved' && round1(hours) < round1(claimed) && !feedback) {
			return fail(400, {
				ship: id,
				message: 'Explain why you approved fewer hours than they logged.'
			});
		}

		run(
			`UPDATE ships SET status = ?, approved_hours = ?, feedback = ?, reviewer_id = ?, reviewed_at = datetime('now')
			 WHERE id = ?`,
			status,
			status === 'approved' ? round1(hours) : null,
			feedback || null,
			reviewer.id,
			id
		);

		if (status === 'approved' && yswsConfigured) {
			try {
				await copyShipToYsws(id, url.origin);
			} catch (err) {
				console.error("couldn't copy ship to unified ysws:", err);
				return {
					ship: id,
					message:
						'Approved, but copying it to Unified YSWS failed. Use "Copy again" below.'
				};
			}
		}
		return { ship: id, message: 'Saved.' };
	},

	resync: async ({ locals, request, url }) => {
		requireAdmin(locals.user);
		const id = Number((await request.formData()).get('ship'));
		let copied: boolean;
		try {
			copied = await copyShipToYsws(id, url.origin);
		} catch (err) {
			console.error("couldn't copy ship to unified ysws:", err);
			return fail(502, { resync: id, message: 'Still failing. Check the server logs.' });
		}
		return { resync: id, message: copied ? 'Copied.' : 'Already copied, or not approved.' };
	},

	order: async ({ locals, request }) => {
		requireAdmin(locals.user);
		const data = await request.formData();
		const status = String(data.get('status'));
		if (status !== 'fulfilled' && status !== 'refunded') return fail(400);
		run(
			"UPDATE orders SET status = ? WHERE id = ? AND status = 'pending'",
			status,
			Number(data.get('order'))
		);
	}
};
