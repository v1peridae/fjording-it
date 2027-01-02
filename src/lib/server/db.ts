import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DATABASE_PATH } from '$app/env/private';

const MIGRATIONS = [
	`
	CREATE TABLE users (
		id INTEGER PRIMARY KEY,
		hca_id TEXT UNIQUE,
		username TEXT NOT NULL UNIQUE COLLATE NOCASE,
		email TEXT NOT NULL,
		first_name TEXT NOT NULL DEFAULT '',
		last_name TEXT NOT NULL DEFAULT '',
		slack_id TEXT,
		github_username TEXT,
		birthday TEXT,
		verification_status TEXT,
		ysws_eligible INTEGER,
		address TEXT,
		is_admin INTEGER NOT NULL DEFAULT 0,
		swan_skin TEXT,
		swan_open INTEGER NOT NULL DEFAULT 1,
		visiting_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);

	CREATE TABLE sessions (
		id TEXT PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		expires_at INTEGER NOT NULL
	);

	CREATE TABLE projects (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		title TEXT NOT NULL,
		description TEXT NOT NULL DEFAULT '',
		banner TEXT,
		hackatime_projects TEXT NOT NULL DEFAULT '[]',
		repo_url TEXT,
		demo_url TEXT,
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	CREATE INDEX projects_user ON projects(user_id);

	CREATE TABLE stitches (
		id INTEGER PRIMARY KEY,
		project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
		kind TEXT NOT NULL CHECK (kind IN ('journal', 'art')),
		title TEXT NOT NULL,
		body TEXT NOT NULL DEFAULT '',
		hours REAL NOT NULL DEFAULT 0,
		lapse_url TEXT,
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	CREATE INDEX stitches_project ON stitches(project_id);

	CREATE TABLE ships (
		id INTEGER PRIMARY KEY,
		project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'changes', 'rejected')),
		code_hours REAL NOT NULL,
		art_hours REAL NOT NULL,
		approved_hours REAL,
		hackatime_projects TEXT NOT NULL,
		github_username TEXT NOT NULL,
		repo_url TEXT NOT NULL,
		demo_url TEXT NOT NULL,
		quest TEXT,
		first_name TEXT NOT NULL,
		last_name TEXT NOT NULL,
		email TEXT NOT NULL,
		birthday TEXT NOT NULL,
		address TEXT NOT NULL,
		feedback TEXT,
		reviewer_id INTEGER REFERENCES users(id),
		created_at TEXT NOT NULL DEFAULT (datetime('now')),
		reviewed_at TEXT
	);
	CREATE INDEX ships_project ON ships(project_id);
	CREATE INDEX ships_status ON ships(status);

	CREATE TABLE shop_items (
		id INTEGER PRIMARY KEY,
		kind TEXT NOT NULL CHECK (kind IN ('prize', 'swan')),
		name TEXT NOT NULL,
		description TEXT NOT NULL DEFAULT '',
		price INTEGER NOT NULL,
		image TEXT,
		skin TEXT,
		stock INTEGER,
		active INTEGER NOT NULL DEFAULT 1,
		sort INTEGER NOT NULL DEFAULT 0
	);

	CREATE TABLE orders (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		item_id INTEGER NOT NULL REFERENCES shop_items(id),
		price INTEGER NOT NULL,
		status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'fulfilled', 'refunded')),
		created_at TEXT NOT NULL DEFAULT (datetime('now'))
	);
	CREATE INDEX orders_user ON orders(user_id);

	CREATE TABLE swan_guests (
		owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		guest_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		blocked INTEGER NOT NULL DEFAULT 0,
		PRIMARY KEY (owner_id, guest_id)
	);

	INSERT INTO shop_items (kind, name, description, price, skin, sort) VALUES
		('swan', 'Black swan', 'Mysterious. Brooding. Excellent at code review.', 40, 'black', 1),
		('swan', 'Golden swan', 'Shines brighter than your terminal theme.', 120, 'gold', 2),
		('swan', 'Aurora swan', 'Glows like the northern lights over the fjord.', 200, 'aurora', 3),
		('swan', 'Ghost swan', 'Was it ever really there? Only the heartbeats know.', 80, 'ghost', 4);

	INSERT INTO shop_items (kind, name, description, price, sort) VALUES
		('prize', 'Fjording sticker sheet', 'Swans, fjords and cross-stitches for your laptop lid.', 30, 1),
		('prize', 'Wool socks', 'Proper Norwegian knit socks. Your feet will thank you in April.', 150, 2),
		('prize', 'Travel stipend: $10', 'Put $10 toward getting yourself to the fjord.', 100, 3),
		('prize', 'Raspberry Pi 5', 'A tiny computer for your next project.', 800, 4),
		('prize', 'Hack Club hoodie', 'Cosy and official. Wear it on the boat.', 600, 5);
	`,
	`
	ALTER TABLE projects ADD COLUMN hardware INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE ships ADD COLUMN hardware INTEGER NOT NULL DEFAULT 0;
	`,
	`
	ALTER TABLE ships ADD COLUMN ysws_synced_at TEXT;
	`,
	`
	ALTER TABLE projects ADD COLUMN color TEXT;
	`,
	// Joy's puffin takes over the pond from the swan. Skins and orders stay as they were; only the names change.
	`
	UPDATE shop_items SET name = 'Midnight puffin', description = 'Extra dark. Excellent at code review.' WHERE kind = 'swan' AND skin = 'black' AND name = 'Black swan';
	UPDATE shop_items SET name = 'Golden puffin', description = 'Shines brighter than your terminal theme.' WHERE kind = 'swan' AND skin = 'gold' AND name = 'Golden swan';
	UPDATE shop_items SET name = 'Aurora puffin', description = 'Glows like the northern lights over the fjord.' WHERE kind = 'swan' AND skin = 'aurora' AND name = 'Aurora swan';
	UPDATE shop_items SET name = 'Ghost puffin', description = 'Was it ever really there? Only the heartbeats know.' WHERE kind = 'swan' AND skin = 'ghost' AND name = 'Ghost swan';
	UPDATE shop_items SET description = 'Puffins, fjords and cross-stitches for your laptop lid.' WHERE kind = 'prize' AND name = 'Fjording sticker sheet' AND description LIKE 'Swans,%';
	`,
	// The Cast, Bite, Reel fishing minigame. Catches are never edited, so Sea Glass is the sum of them.
	`
	CREATE TABLE fish (
		key TEXT PRIMARY KEY,
		name TEXT NOT NULL,
		rarity TEXT NOT NULL CHECK (rarity IN ('common', 'uncommon', 'rare', 'legendary')),
		base_points INTEGER NOT NULL,
		min_weight REAL NOT NULL,
		max_weight REAL NOT NULL,
		active INTEGER NOT NULL DEFAULT 1,
		sort INTEGER NOT NULL DEFAULT 0
	);

	CREATE TABLE fishing_catches (
		id INTEGER PRIMARY KEY,
		user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		fish_key TEXT NOT NULL REFERENCES fish(key),
		rarity TEXT NOT NULL,
		weight REAL NOT NULL,
		points INTEGER NOT NULL,
		sea_glass INTEGER NOT NULL DEFAULT 0,
		caught_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	);
	CREATE INDEX fishing_catches_user ON fishing_catches(user_id, caught_at);
	CREATE INDEX fishing_catches_time ON fishing_catches(caught_at);

	INSERT INTO fish (key, name, rarity, base_points, min_weight, max_weight, sort) VALUES
		('herring', 'Herring', 'common', 10, 0.1, 0.6, 1),
		('mackerel', 'Mackerel', 'common', 12, 0.3, 1.2, 2),
		('cod', 'Atlantic cod', 'uncommon', 25, 1.0, 8.0, 3),
		('trout', 'Sea trout', 'uncommon', 30, 0.8, 5.0, 4),
		('salmon', 'Atlantic salmon', 'rare', 60, 2.0, 15.0, 5),
		('halibut', 'Halibut', 'rare', 80, 5.0, 60.0, 6),
		('kraken', 'Baby kraken', 'legendary', 250, 10.0, 40.0, 7);
	`,
	// A fuller prize list, weighted toward small items. Prices follow the hours other Hack Club
	// shops ask for the same things, at 10 threads an hour, and Third Space's best sellers.
	`
	ALTER TABLE shop_items ADD COLUMN category TEXT;
	UPDATE shop_items SET category = 'merch' WHERE kind = 'prize' AND name IN ('Fjording sticker sheet', 'Wool socks', 'Hack Club hoodie');
	UPDATE shop_items SET category = 'grants' WHERE kind = 'prize' AND name = 'Travel stipend: $10';
	UPDATE shop_items SET category = 'hardware' WHERE kind = 'prize' AND name = 'Raspberry Pi 5';
	UPDATE shop_items SET sort = CASE name WHEN 'Fjording sticker sheet' THEN 12 WHEN 'Travel stipend: $10' THEN 18
		WHEN 'Wool socks' THEN 19 WHEN 'Hack Club hoodie' THEN 35 WHEN 'Raspberry Pi 5' THEN 38 ELSE sort END WHERE kind = 'prize';

	INSERT INTO shop_items (kind, category, name, description, price, sort) VALUES
		('prize', 'grants', '$10 domain grant', 'Put your project on a real web address.', 20, 10),
		('prize', 'grants', '$10 AI credits grant', 'Credits for the AI tools you build with.', 20, 11),
		('prize', 'software', 'Google Play developer licence', 'Publish your Android app to the Play Store.', 30, 12),
		('prize', 'grants', '$12 PCB grant', 'Get the circuit board you designed made for real.', 30, 13),
		('prize', 'merch', 'Fjording T-shirt', 'A Fjording shirt to wear on the boat.', 60, 14),
		('prize', 'hardware', 'Orpheus Pico', 'Hack Club''s own little dev board, ready for your next build.', 60, 15),
		('prize', 'software', 'Factorio', 'The factory must grow. So must your commit history.', 60, 16),
		('prize', 'merch', 'Blåhaj', 'The big huggable shark. A favourite in every Hack Club shop.', 90, 17),
		('prize', 'grants', '$50 hardware top-up', '$50 toward a laptop, PC, camera or tablet you''re saving for.', 150, 20),
		('prize', 'software', 'Apple developer licence', 'A year of publishing apps to the App Store.', 160, 21),
		('prize', 'software', 'PICO-8 licence', 'The fantasy console for tiny games.', 170, 22),
		('prize', 'software', 'Aseprite licence', 'Pixel art and animation software. Pairs well with Lapse.', 180, 23),
		('prize', 'hardware', 'Polaroid camera', 'Instant photos of your trip to the fjord.', 320, 30),
		('prize', 'hardware', 'Flipper Zero', 'A pocket multi-tool for radio, NFC and infrared tinkering.', 400, 31),
		('prize', 'hardware', 'Bambu Lab A1 Mini', 'A small 3D printer that just works.', 550, 32),
		('prize', 'hardware', 'Framework Laptop 12', 'A laptop you can open up and repair yourself.', 1200, 40);
	`
];

function open() {
	mkdirSync(dirname(DATABASE_PATH), { recursive: true });
	const db = new DatabaseSync(DATABASE_PATH);
	db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

	const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
	for (let v = user_version; v < MIGRATIONS.length; v++) {
		db.exec('BEGIN');
		try {
			db.exec(MIGRATIONS[v]);
			db.exec(`PRAGMA user_version = ${v + 1}`);
			db.exec('COMMIT');
		} catch (err) {
			db.exec('ROLLBACK');
			throw err;
		}
	}
	return db;
}

let instance: DatabaseSync | undefined;

export function db() {
	return (instance ??= open());
}

export function one<T>(sql: string, ...params: SQLInputValue[]) {
	return db()
		.prepare(sql)
		.get(...params) as T | undefined;
}

export function all<T>(sql: string, ...params: SQLInputValue[]) {
	return db()
		.prepare(sql)
		.all(...params) as T[];
}

export function run(sql: string, ...params: SQLInputValue[]) {
	return db()
		.prepare(sql)
		.run(...params);
}

export function tx<T>(fn: () => T): T {
	const d = db();
	d.exec('BEGIN IMMEDIATE');
	try {
		const result = fn();
		d.exec('COMMIT');
		return result;
	} catch (err) {
		d.exec('ROLLBACK');
		throw err;
	}
}
