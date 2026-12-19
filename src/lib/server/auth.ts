import { createHash, randomBytes } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/env';
import {
	ADMIN_EMAILS,
	BETA_TESTERS,
	HACKCLUB_AUTH_CLIENT_ID,
	HACKCLUB_AUTH_CLIENT_SECRET,
	HCA_SCOPES,
	HCA_URL
} from '$app/env/private';
import { one, run, tx } from './db';
import type { Address, User } from '#lib/types.js';

const SESSION_COOKIE = 'fjord_session';
const SESSION_DAYS = 30;

export const hcaConfigured = Boolean(HACKCLUB_AUTH_CLIENT_ID && HACKCLUB_AUTH_CLIENT_SECRET);
export const devLoginAllowed = dev && !hcaConfigured;

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

export function createSession(cookies: Cookies, userId: number) {
	const token = randomBytes(32).toString('base64url');
	const expires = Date.now() + SESSION_DAYS * 86_400_000;
	run(
		'INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)',
		hash(token),
		userId,
		expires
	);
	run('DELETE FROM sessions WHERE expires_at < ?', Date.now());
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		expires: new Date(expires)
	});
}

export function sessionUser(cookies: Cookies): User | null {
	const token = cookies.get(SESSION_COOKIE);
	if (!token) return null;
	const user = one<User>(
		`SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id
		 WHERE sessions.id = ? AND sessions.expires_at > ?`,
		hash(token),
		Date.now()
	);
	if (!user || !mayJoin(user.email, user.slack_id)) return null;
	const admin = isAdmin(user.email, user.slack_id) || (devLoginAllowed && user.hca_id === DEV_HCA_ID);
	return { ...user, is_admin: Number(admin) };
}

export function endSession(cookies: Cookies) {
	const token = cookies.get(SESSION_COOKIE);
	if (token) run('DELETE FROM sessions WHERE id = ?', hash(token));
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

export function authorizeUrl(origin: string, state: string) {
	const url = new URL('/oauth/authorize', HCA_URL);
	url.searchParams.set('client_id', HACKCLUB_AUTH_CLIENT_ID!);
	url.searchParams.set('redirect_uri', `${origin}/auth/callback`);
	url.searchParams.set('response_type', 'code');
	url.searchParams.set('scope', HCA_SCOPES);
	url.searchParams.set('state', state);
	return url;
}

type HcaAddress = Partial<Address> & { primary?: boolean };
type HcaIdentity = {
	id: string;
	first_name?: string;
	last_name?: string;
	primary_email?: string;
	email?: string;
	slack_id?: string | null;
	verification_status?: string;
	ysws_eligible?: boolean;
	birthday?: string | null;
	addresses?: HcaAddress[];
};

export async function fetchIdentity(origin: string, code: string): Promise<HcaIdentity> {
	const tokenRes = await fetch(new URL('/oauth/token', HCA_URL), {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
		body: new URLSearchParams({
			grant_type: 'authorization_code',
			code,
			redirect_uri: `${origin}/auth/callback`,
			client_id: HACKCLUB_AUTH_CLIENT_ID!,
			client_secret: HACKCLUB_AUTH_CLIENT_SECRET!
		})
	});
	if (!tokenRes.ok) throw new Error(`token ${tokenRes.status}: ${await tokenRes.text()}`);
	const { access_token } = await tokenRes.json();

	const meRes = await fetch(new URL('/api/v1/me', HCA_URL), {
		headers: { Authorization: `Bearer ${access_token}`, Accept: 'application/json' }
	});
	if (!meRes.ok) throw new Error(`me ${meRes.status}: ${await meRes.text()}`);
	const body = await meRes.json();
	return body.identity ?? body;
}

function pickAddress(addresses: HcaAddress[] = []): Address | null {
	const a = addresses.find((x) => x.primary) ?? addresses[0];
	if (!a?.line_1 || !a.city || !a.country) return null;
	return {
		line_1: a.line_1,
		line_2: a.line_2 || undefined,
		city: a.city,
		state: a.state || undefined,
		postal_code: a.postal_code || undefined,
		country: a.country
	};
}

function freeUsername(base: string) {
	const clean =
		base
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '')
			.slice(0, 20) || 'fjorder';
	let name = clean;
	for (let n = 2; one('SELECT 1 FROM users WHERE username = ?', name); n++) name = `${clean}${n}`;
	return name;
}

function isAdmin(email: string, slackId?: string | null) {
	return (
		ADMIN_EMAILS.includes(email.toLowerCase()) ||
		(!!slackId && ADMIN_EMAILS.includes(slackId.toLowerCase()))
	);
}

export function mayJoin(email: string, slackId?: string | null) {
	if (BETA_TESTERS.length === 0 || isAdmin(email, slackId)) return true;
	return (
		BETA_TESTERS.includes(email.toLowerCase()) ||
		(!!slackId && BETA_TESTERS.includes(slackId.toLowerCase()))
	);
}

export function upsertIdentity(identity: HcaIdentity) {
	const email = (identity.primary_email ?? identity.email ?? '').toLowerCase();
	if (!identity.id || !email)
		throw new Error('Hack Club Auth returned an identity without an id or email');

	const address = pickAddress(identity.addresses);
	const fields = {
		email,
		first_name: identity.first_name ?? '',
		last_name: identity.last_name ?? '',
		slack_id: identity.slack_id ?? null,
		birthday: identity.birthday ?? null,
		verification_status: identity.verification_status ?? null,
		ysws_eligible: identity.ysws_eligible === undefined ? null : Number(identity.ysws_eligible),
		address: address ? JSON.stringify(address) : null,
		is_admin: Number(isAdmin(email, identity.slack_id))
	};

	return tx(() => {
		const existing = one<{ id: number }>('SELECT id FROM users WHERE hca_id = ?', identity.id);
		if (existing) {
			run(
				`UPDATE users SET email = ?, first_name = ?, last_name = ?, slack_id = ?, birthday = ?,
				 verification_status = ?, ysws_eligible = ?, address = COALESCE(?, address), is_admin = ?
				 WHERE id = ?`,
				...Object.values(fields),
				existing.id
			);
			return existing.id;
		}
		const username = freeUsername(
			identity.first_name
				? identity.first_name + (identity.last_name?.[0] ?? '')
				: email.split('@')[0]
		);
		const { lastInsertRowid } = run(
			`INSERT INTO users (hca_id, username, email, first_name, last_name, slack_id, birthday,
			 verification_status, ysws_eligible, address, is_admin)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			identity.id,
			username,
			...Object.values(fields)
		);
		return Number(lastInsertRowid);
	});
}

const DEV_HCA_ID = 'dev-user';

export function devUser() {
	return upsertIdentity({
		id: DEV_HCA_ID,
		first_name: 'Dev',
		last_name: 'Fjorder',
		primary_email: 'dev@fjording.local',
		slack_id: null,
		verification_status: 'verified',
		ysws_eligible: true,
		birthday: '2009-05-17',
		addresses: [
			{
				line_1: '15 Main Street',
				city: 'Shelburne',
				state: 'VT',
				postal_code: '05482',
				country: 'US',
				primary: true
			}
		]
	});
}
