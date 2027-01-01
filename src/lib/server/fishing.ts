import { randomInt } from 'node:crypto';
import { all, one, run, tx } from './db';
import { FISHING } from '#lib/config.js';

export type Rarity = keyof typeof FISHING.rarityWeights;
type Fish = { key: string; name: string; rarity: Rarity; base_points: number; min_weight: number; max_weight: number };

const ZONE = 'America/New_York';

/** Midnight in New York, as a UTC ISO string, for the day `at` falls on (or the Monday of its week). */
export function nyMidnight(at: Date, startOfWeek = false) {
	const parts = Object.fromEntries(
		new Intl.DateTimeFormat('en-US', {
			timeZone: ZONE,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			weekday: 'short',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hourCycle: 'h23'
		})
			.formatToParts(at)
			.map((p) => [p.type, p.value])
	);
	// How far New York's wall clock is from UTC right now.
	const wall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
	const offset = wall - Math.floor(at.getTime() / 1000) * 1000;
	let day = Date.UTC(+parts.year, +parts.month - 1, +parts.day);
	if (startOfWeek) {
		const back = (['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday) + 7) % 7;
		day -= back * 86_400_000;
	}
	return new Date(day - offset).toISOString();
}

export function seaGlass(userId: number) {
	return one<{ n: number }>('SELECT COALESCE(SUM(sea_glass), 0) AS n FROM fishing_catches WHERE user_id = ?', userId)!.n;
}

export class TooSoon extends Error {}

/** Everything about a catch is decided here; the client only plays the timing bar. */
export function landCatch(userId: number, now = new Date()) {
	return tx(() => {
		const last = one<{ caught_at: string }>(
			'SELECT caught_at FROM fishing_catches WHERE user_id = ? ORDER BY caught_at DESC LIMIT 1',
			userId
		);
		if (last && now.getTime() - Date.parse(last.caught_at) < FISHING.cooldownSeconds * 1000) throw new TooSoon();

		const fish = all<Fish>('SELECT key, name, rarity, base_points, min_weight, max_weight FROM fish WHERE active = 1');
		const pool = fish.filter((f) => FISHING.rarityWeights[f.rarity] > 0);
		const rarities = [...new Set(pool.map((f) => f.rarity))];
		const total = rarities.reduce((sum, r) => sum + FISHING.rarityWeights[r], 0);
		let roll = randomInt(total);
		const rarity = rarities.find((r) => (roll -= FISHING.rarityWeights[r]) < 0)!;
		const choices = pool.filter((f) => f.rarity === rarity);
		const picked = choices[randomInt(choices.length)];

		const share = randomInt(1001) / 1000;
		const weight = Math.round((picked.min_weight + share * (picked.max_weight - picked.min_weight)) * 100) / 100;
		// Heavier fish of a kind score more, up to double.
		const points = Math.round(picked.base_points * (1 + share));

		const today = one<{ n: number }>(
			'SELECT COALESCE(SUM(sea_glass), 0) AS n FROM fishing_catches WHERE user_id = ? AND caught_at >= ?',
			userId,
			nyMidnight(now)
		)!.n;
		const awarded = Math.max(0, Math.min(FISHING.seaGlass[rarity], FISHING.dailySeaGlassCap - today));

		run(
			'INSERT INTO fishing_catches (user_id, fish_key, rarity, weight, points, sea_glass, caught_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
			userId,
			picked.key,
			rarity,
			weight,
			points,
			awarded,
			now.toISOString()
		);
		return {
			fish: picked.name,
			rarity,
			weight,
			points,
			seaGlass: awarded,
			capped: awarded < FISHING.seaGlass[rarity],
			balance: seaGlass(userId)
		};
	});
}

export type Range = 'daily' | 'weekly' | 'all';
export type Metric = 'weight' | 'points';

export function leaderboard(range: Range, metric: Metric, now = new Date()) {
	const since = range === 'daily' ? nyMidnight(now) : range === 'weekly' ? nyMidnight(now, true) : '';
	const score = metric === 'weight' ? 'MAX(c.weight)' : 'SUM(c.points)';
	return all<{ username: string; score: number }>(
		`SELECT u.username, ${score} AS score
		 FROM fishing_catches c JOIN users u ON u.id = c.user_id
		 WHERE c.caught_at >= ?
		 GROUP BY c.user_id ORDER BY score DESC, MIN(c.caught_at) LIMIT 10`,
		since
	);
}
