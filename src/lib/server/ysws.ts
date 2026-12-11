import { AIRTABLE_TOKEN, YSWS_AIRTABLE_BASE_ID, YSWS_AIRTABLE_TABLE } from '$app/env/private';
import type { Address, Project, Ship, User } from '#lib/types.js';

export async function sendToUnifiedYsws(ship: Ship, project: Project, user: User, origin: string) {
	if (!YSWS_AIRTABLE_BASE_ID) return;

	const address = JSON.parse(ship.address) as Address;
	const fields = {
		'Code URL': ship.repo_url,
		'Playable URL': ship.demo_url,
		'First Name': ship.first_name,
		'Last Name': ship.last_name,
		Email: ship.email,
		Birthday: ship.birthday,
		'Address (Line 1)': address.line_1,
		'Address (Line 2)': address.line_2 ?? '',
		City: address.city,
		'State / Province': address.state ?? '',
		'ZIP / Postal Code': address.postal_code ?? '',
		Country: address.country,
		Description: project.description,
		Screenshot: project.banner ? [{ url: new URL(project.banner, origin).href }] : undefined,
		'GitHub Username': ship.github_username,
		'Slack ID': user.slack_id ?? '',
		'Optional - Override Hours Spent': ship.approved_hours,
		'Optional - Override Hours Spent Justification': ship.feedback ?? ''
	};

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
