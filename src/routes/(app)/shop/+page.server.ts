import { fail } from '@sveltejs/kit';
import { all, one, run, tx } from '#lib/server/db.js';
import { threads } from '#lib/server/stats.js';
import { SHOP_OPEN, THREADS_PER_HOUR } from '#lib/config.js';
import type { ShopItem } from '#lib/types.js';
import type { Actions, PageServerLoad } from './$types';

const left = (item: ShopItem) =>
	item.stock === null
		? null
		: item.stock -
			one<{ n: number }>(
				"SELECT COUNT(*) AS n FROM orders WHERE item_id = ? AND status != 'refunded'",
				item.id
			)!.n;

export const load: PageServerLoad = ({ locals }) => {
	const user = locals.user!;
	// While the shop is closed the prizes still show, so people know what they're saving for.
	const items = all<ShopItem>(
		"SELECT * FROM shop_items WHERE kind = 'prize' AND active = 1 ORDER BY sort, price, id"
	);
	return {
		open: SHOP_OPEN,
		perHour: THREADS_PER_HOUR,
		balance: threads(user.id),
		items: items.map((i) => ({
			id: i.id,
			name: i.name,
			description: i.description,
			price: i.price,
			image: i.image,
			category: i.category,
			left: left(i)
		})),
		orders: all<{ id: number; name: string; price: number; status: string; created_at: string }>(
			`SELECT orders.id, shop_items.name, orders.price, orders.status, orders.created_at
			 FROM orders JOIN shop_items ON shop_items.id = orders.item_id
			 WHERE orders.user_id = ? AND shop_items.kind = 'prize' ORDER BY orders.created_at DESC`,
			user.id
		)
	};
};

export const actions: Actions = {
	buy: async ({ locals, request }) => {
		if (!SHOP_OPEN) return fail(403, { message: "The shop isn't open yet." });
		const user = locals.user!;
		const id = Number((await request.formData()).get('item'));
		const item = one<ShopItem>(
			"SELECT * FROM shop_items WHERE id = ? AND kind = 'prize' AND active = 1",
			id
		);
		if (!item) return fail(404, { message: "That item isn't in the shop anymore." });

		return tx(() => {
			const stock = left(item);
			if (stock !== null && stock <= 0) return fail(400, { message: `${item.name} is sold out.` });
			if (threads(user.id) < item.price)
				return fail(400, { message: "You don't have enough threads for that yet." });
			run(
				'INSERT INTO orders (user_id, item_id, price) VALUES (?, ?, ?)',
				user.id,
				item.id,
				item.price
			);
			return { bought: item.name };
		});
	}
};
