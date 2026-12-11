import { all, one } from './db';
import type { Swan, User } from '#lib/types.js';

export function pondSwans(user: User): { swans: Swan[]; away: string | null } {
	const swans: Swan[] = [];
	let away: string | null = null;

	if (user.visiting_id) {
		away =
			one<{ username: string }>('SELECT username FROM users WHERE id = ?', user.visiting_id)
				?.username ?? null;
	}
	if (!away) swans.push({ username: user.username, skin: user.swan_skin, me: true });

	swans.push(
		...all<Swan>(
			`SELECT username, swan_skin AS skin FROM users
			 WHERE visiting_id = ? AND id NOT IN (SELECT guest_id FROM swan_guests WHERE owner_id = ? AND blocked = 1)
			 ORDER BY username LIMIT 6`,
			user.id,
			user.id
		)
	);
	return { swans, away };
}

export function guestLists(userId: number) {
	const rows = all<{ id: number; username: string; name: string; blocked: number }>(
		`SELECT users.id, users.username, TRIM(users.first_name || ' ' || users.last_name) AS name, swan_guests.blocked
		 FROM swan_guests JOIN users ON users.id = swan_guests.guest_id
		 WHERE swan_guests.owner_id = ? ORDER BY users.username`,
		userId
	);
	return {
		permitted: rows.filter((r) => !r.blocked),
		blocked: rows.filter((r) => r.blocked)
	};
}

export function mayVisit(host: Pick<User, 'id' | 'swan_open'>, visitorId: number) {
	const entry = one<{ blocked: number }>(
		'SELECT blocked FROM swan_guests WHERE owner_id = ? AND guest_id = ?',
		host.id,
		visitorId
	);
	if (entry) return !entry.blocked;
	return Boolean(host.swan_open);
}
