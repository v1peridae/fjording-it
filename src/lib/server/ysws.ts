import { AIRTABLE_TOKEN, YSWS_AIRTABLE_BASE_ID, YSWS_AIRTABLE_TABLE } from '$app/env/private';
import { all, one, run } from './db';
import { round1 } from './stats';
import { PROGRAM_START } from '#lib/config.js';
import type { Address, Project, Ship, User } from '#lib/types.js';

const UNIFIED_BASE = 'app3A5kJwYqxMLOgh';

export const yswsConfigured = Boolean(
	YSWS_AIRTABLE_BASE_ID && AIRTABLE_TOKEN && YSWS_AIRTABLE_BASE_ID !== UNIFIED_BASE
);

function fieldsFor(ship: Ship, project: Project, user: User, reviewer: string, origin: string) {
	const address = JSON.parse(ship.address) as Address;
	const names = JSON.parse(ship.hackatime_projects) as string[];
	const previous = one<{ created_at: string }>(
		`SELECT created_at FROM ships WHERE project_id = ? AND id != ? AND status != 'changes'
		 AND created_at <= ? ORDER BY created_at DESC LIMIT 1`,
		ship.project_id,
		ship.id,
		ship.created_at
	);
	const since = previous?.created_at.slice(0, 10) ?? PROGRAM_START;
	const until = ship.created_at.slice(0, 10);
	const lapse = all<{ lapse_url: string }>(
		`SELECT lapse_url FROM stitches WHERE project_id = ? AND kind = 'art' AND lapse_url IS NOT NULL
		 AND created_at > ? AND created_at <= ? ORDER BY created_at`,
		ship.project_id,
		previous?.created_at ?? '',
		ship.created_at
	).map((s) => s.lapse_url);
	const claimed = round1(ship.code_hours + ship.art_hours);
	const summary = `Approved ${ship.approved_hours}h of ${claimed}h claimed (${round1(ship.code_hours)}h code on Hackatime, ${round1(ship.art_hours)}h art on Lapse), reviewed by @${reviewer} in the Fjording app.`;

	const fields: Record<string, unknown> = {
		'Code URL': ship.repo_url,
		'Playable URL': ship.demo_url,
		'First Name': ship.first_name,
		'Last Name': ship.last_name,
		Email: ship.email,
		Birthday: ship.birthday,
		'Address (Line 1)': address.line_1,
		'Address (Line 2)': address.line_2,
		City: address.city,
		'State / Province': address.state,
		'ZIP / Postal Code': address.postal_code,
		Country: address.country,
		Description: project.description,
		'GitHub Username': ship.github_username,
		'Justification - Submitter Hackatime ID': user.slack_id,
		'Justification - Hackatime Project Name(s) + Date Range(s)': names.length
			? `${names.join(', ')}\n${round1(ship.code_hours)}h\n${since} to ${until}`
			: undefined,
		'Justification - Lapse Links, comma-separated': lapse.join(', ') || undefined,
		'Justification - Additional Justification': [summary, ship.feedback].filter(Boolean).join('\n\n'),
		'Optional - Override Hours Spent': ship.approved_hours,
		'Optional - Override Hours Spent Justification': ship.feedback || summary,
		Screenshot: project.banner ? [{ url: new URL(project.banner, origin).href }] : undefined
	};
	return Object.fromEntries(
		Object.entries(fields).filter(([, v]) => v !== undefined && v !== null && v !== '')
	);
}

async function sendToUnifiedYsws(fields: Record<string, unknown>) {
	const res = await fetch(
		`https://api.airtable.com/v0/${YSWS_AIRTABLE_BASE_ID}/${encodeURIComponent(YSWS_AIRTABLE_TABLE)}`,
		{
			method: 'POST',
			headers: { Authorization: `Bearer ${AIRTABLE_TOKEN}`, 'Content-Type': 'application/json' },
			body: JSON.stringify({ fields, typecast: true })
		}
	);
	if (!res.ok) throw new Error(`unified ysws ${res.status}: ${await res.text()}`);
}

const copying = new Set<number>();

export async function copyShipToYsws(shipId: number, origin: string) {
	if (!yswsConfigured || copying.has(shipId)) return false;
	const ship = one<Ship>(
		"SELECT * FROM ships WHERE id = ? AND status = 'approved' AND ysws_synced_at IS NULL",
		shipId
	);
	if (!ship) return false;
	copying.add(shipId);
	try {
		const project = one<Project>('SELECT * FROM projects WHERE id = ?', ship.project_id)!;
		const owner = one<User>('SELECT * FROM users WHERE id = ?', ship.user_id)!;
		const reviewer =
			one<{ username: string }>('SELECT username FROM users WHERE id = ?', ship.reviewer_id)
				?.username ?? 'unknown';
		await sendToUnifiedYsws(fieldsFor(ship, project, owner, reviewer, origin));
		run("UPDATE ships SET ysws_synced_at = datetime('now') WHERE id = ?", shipId);
		return true;
	} finally {
		copying.delete(shipId);
	}
}
