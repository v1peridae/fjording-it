import { hackathonDeadline, hackathonKickoff } from './hackathon.ts';

export const MIN_TRACKED_SECONDS = 5 * 60 * 60;

export type SubmitPhase = 'early' | 'open' | 'closed';

export function submitPhase(now: Date, start = hackathonKickoff(), end = hackathonDeadline()): SubmitPhase {
	if (now.getTime() < start.getTime()) return 'early';
	if (now.getTime() >= end.getTime()) return 'closed';
	return 'open';
}

/** Admins can try the form before it opens. After the deadline it stays closed. */
export function canSubmit(phase: SubmitPhase, isAdmin: boolean): boolean {
	if (phase === 'open') return true;
	return phase === 'early' && isAdmin;
}

/** Comma-separated, case-insensitive. Empty or unset means nobody. */
export function presubmitTester(email: string | null | undefined, allowlist: string | undefined): boolean {
	const needle = email?.trim().toLowerCase();
	if (!needle) return false;
	const raw = allowlist?.trim();
	if (!raw) return false;
	return raw
		.split(',')
		.map((item) => item.trim().toLowerCase())
		.filter(Boolean)
		.includes(needle);
}

/** Testers may ship a short Hackatime project. Everyone else still needs 5 hours. */
export function hoursEligible(totalSeconds: number, bypassMinimum: boolean): boolean {
	return bypassMinimum || eligibleHours(totalSeconds);
}

export function cleanProjectName(value: string): string | null {
	const name = value.trim().replace(/\s+/g, ' ');
	if (name.length < 1 || name.length > 80) return null;
	if (/[\u0000-\u001f]/.test(name)) return null;
	return name;
}

/** Ship stories. 2000 was rejecting real writeups and showing one generic error. */
export const STORY_LIMIT = 8000;

export function cleanDescription(value: string): string | null {
	const text = value.trim().replace(/\r\n/g, '\n');
	if (text.length < 1 || text.length > STORY_LIMIT) return null;
	return text;
}

/** The first problem, named. Empty string means the four fields are acceptable. */
export function shipFieldError(input: { project: string; description: string; repo: string; demo: string }): string | null {
	const name = input.project.trim().replace(/\s+/g, ' ');
	if (!name) return 'add a project name';
	if (name.length > 80) return 'that project name is too long. keep it under 80 characters.';
	if (/[\u0000-\u001f]/.test(name)) return "that project name has a character we can't keep";
	const story = input.description.trim().replace(/\r\n/g, '\n');
	if (!story) return 'add what you built and learned';
	if (story.length > STORY_LIMIT) return `the story is ${story.length} characters. keep it under ${STORY_LIMIT}.`;
	if (!httpUrl(input.repo)) return "the github link doesn't look like a url";
	if (!httpUrl(input.demo)) return "the playable url doesn't look like a url";
	return null;
}

export function httpUrl(value: string): string | null {
	let raw = value.trim();
	if (!raw || raw.length > 500) return null;
	if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
	let url: URL;
	try {
		url = new URL(raw);
	} catch {
		return null;
	}
	if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
	if (!url.hostname || !url.hostname.includes('.') || url.username || url.password) return null;
	return url.href;
}

export function eligibleHours(totalSeconds: number): boolean {
	return Number.isFinite(totalSeconds) && totalSeconds >= MIN_TRACKED_SECONDS;
}

export function sniffImage(bytes: Uint8Array): 'png' | 'jpg' | 'webp' | null {
	if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
	if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
	if (
		bytes.length >= 12 &&
		bytes[0] === 0x52 &&
		bytes[1] === 0x49 &&
		bytes[2] === 0x46 &&
		bytes[3] === 0x46 &&
		bytes[8] === 0x57 &&
		bytes[9] === 0x45 &&
		bytes[10] === 0x42 &&
		bytes[11] === 0x50
	) {
		return 'webp';
	}
	return null;
}

const MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' } as const;
export function imageType(kind: 'png' | 'jpg' | 'webp'): string {
	return MIME[kind];
}
