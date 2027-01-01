import { error, json } from '@sveltejs/kit';
import { all, one, run, tx } from '#lib/server/db.js';
import { mayVisit } from '#lib/server/swans.js';
import { threads } from '#lib/server/stats.js';
import type { ShopItem, User } from '#lib/types.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url, locals }) => {
	if (!locals.user) error(401, 'sign in first');
	const q = (url.searchParams.get('q') ?? '').trim().replace(/^@/, '').toLowerCase();
	if (q.length < 2) return json([]);

	const pattern = `${q.replace(/[\\%_]/g, '\\$&')}%`;
	return json(
		all<{ id: number; username: string; name: string }>(
			`SELECT id, username, first_name AS name FROM users
			 WHERE username LIKE ? ESCAPE '\\' AND id != ? ORDER BY username LIMIT 8`,
			pattern,
			locals.user.id
		)
	);
};

type Body =
	| { action: 'buy'; item: number }
	| { action: 'equip'; skin: string | null }
	| { action: 'visit'; username: string }
	| { action: 'home' }
	| { action: 'settings'; open: boolean; keep: number[]; add?: { id: number; blocked: boolean }[] };

export const POST: RequestHandler = async ({ request, locals }) => {
	const user = locals.user;
	if (!user) error(401, 'sign in first');
	const body = (await request.json()) as Body;

	switch (body.action) {
		case 'buy': {
			const item = one<ShopItem>(
				"SELECT * FROM shop_items WHERE id = ? AND kind = 'swan' AND active = 1",
				body.item
			);
			if (!item) error(404, "that puffin isn't for sale");
			tx(() => {
				if (
					one(
						'SELECT 1 FROM orders WHERE user_id = ? AND item_id = ? AND status != ?',
						user.id,
						item.id,
						'refunded'
					)
				) {
					error(400, 'you already own this one');
				}
				if (threads(user.id) < item.price) error(400, 'not enough threads yet');
				run(
					"INSERT INTO orders (user_id, item_id, price, status) VALUES (?, ?, ?, 'fulfilled')",
					user.id,
					item.id,
					item.price
				);
				run('UPDATE users SET swan_skin = ? WHERE id = ?', item.skin, user.id);
			});
			break;
		}

		case 'equip': {
			if (body.skin !== null) {
				const owned = one(
					`SELECT 1 FROM orders JOIN shop_items ON shop_items.id = orders.item_id
					 WHERE orders.user_id = ? AND orders.status != 'refunded' AND shop_items.skin = ?`,
					user.id,
					body.skin
				);
				if (!owned) error(400, "you don't own that puffin");
			}
			run('UPDATE users SET swan_skin = ? WHERE id = ?', body.skin, user.id);
			break;
		}

		case 'visit': {
			const host = one<User>(
				'SELECT * FROM users WHERE username = ?',
				String(body.username).replace(/^@/, '')
			);
			if (!host) error(404, 'no fjorder by that name');
			if (host.id === user.id) error(400, 'your puffin is already home');
			if (!mayVisit(host, user.id)) error(403, `@${host.username} isn't taking visitors right now`);
			tx(() => {
				run('UPDATE users SET visiting_id = ? WHERE id = ?', host.id, user.id);
				run(
					'INSERT OR IGNORE INTO swan_guests (owner_id, guest_id, blocked) VALUES (?, ?, 0)',
					host.id,
					user.id
				);
			});
			break;
		}

		case 'home':
			run('UPDATE users SET visiting_id = NULL WHERE id = ?', user.id);
			break;

		case 'settings': {
			const keep = new Set((body.keep ?? []).map(Number));
			tx(() => {
				run('UPDATE users SET swan_open = ? WHERE id = ?', Number(Boolean(body.open)), user.id);
				for (const { guest_id } of all<{ guest_id: number }>(
					'SELECT guest_id FROM swan_guests WHERE owner_id = ?',
					user.id
				)) {
					if (!keep.has(guest_id))
						run('DELETE FROM swan_guests WHERE owner_id = ? AND guest_id = ?', user.id, guest_id);
				}
				for (const { id, blocked } of body.add ?? []) {
					if (Number(id) === user.id || !one('SELECT 1 FROM users WHERE id = ?', Number(id)))
						continue;
					run(
						`INSERT INTO swan_guests (owner_id, guest_id, blocked) VALUES (?, ?, ?)
						 ON CONFLICT (owner_id, guest_id) DO UPDATE SET blocked = excluded.blocked`,
						user.id,
						Number(id),
						Number(Boolean(blocked))
					);
				}
				run(
					`UPDATE users SET visiting_id = NULL WHERE visiting_id = ?
					 AND id IN (SELECT guest_id FROM swan_guests WHERE owner_id = ? AND blocked = 1)`,
					user.id,
					user.id
				);
				if (!body.open) {
					run(
						`UPDATE users SET visiting_id = NULL WHERE visiting_id = ?
						 AND id NOT IN (SELECT guest_id FROM swan_guests WHERE owner_id = ? AND blocked = 0)`,
						user.id,
						user.id
					);
				}
			});
			break;
		}

		default:
			error(400, 'unknown action');
	}

	return json({ ok: true });
};
