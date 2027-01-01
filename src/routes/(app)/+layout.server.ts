import { redirect } from '@sveltejs/kit';
import { all } from '#lib/server/db.js';
import { guestLists, pondSwans } from '#lib/server/swans.js';
import { threads } from '#lib/server/stats.js';
import { seaGlass } from '#lib/server/fishing.js';
import { parseTheme, THEME_COOKIE } from '#lib/theme.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, cookies }) => {
	const user = locals.user;
	if (!user) redirect(303, '/auth/login');

	const { swans, away } = pondSwans(user);
	const items = all<{
		id: number;
		name: string;
		description: string;
		price: number;
		skin: string | null;
	}>(
		"SELECT id, name, description, price, skin FROM shop_items WHERE kind = 'swan' AND active = 1 ORDER BY sort, id"
	);
	const owned = all<{ skin: string }>(
		`SELECT DISTINCT shop_items.skin FROM orders JOIN shop_items ON shop_items.id = orders.item_id
		 WHERE orders.user_id = ? AND orders.status != 'refunded' AND shop_items.skin IS NOT NULL`,
		user.id
	).map((r) => r.skin);

	return {
		theme: parseTheme(cookies.get(THEME_COOKIE)),
		me: { username: user.username, firstName: user.first_name, admin: Boolean(user.is_admin) },
		pond: {
			swans,
			away,
			balance: threads(user.id),
			seaGlass: seaGlass(user.id),
			items,
			owned,
			skin: user.swan_skin,
			open: Boolean(user.swan_open),
			...guestLists(user.id)
		}
	};
};
