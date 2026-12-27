const ET = 'America/New_York';

export type AdminStatus = 'in' | 'denied' | 'out';

/** The challenge page is public. Joining and shipping still need a participant sign-in. */
export function hackathonAllowed(_status: AdminStatus): boolean {
	return true;
}

type WallTime = { year: number; month: number; day: number; hour: number; minute: number };

/** Thu Nov 26, 2026, 9:00 PM America/New_York. */
export const KICKOFF: WallTime = { year: 2026, month: 11, day: 26, hour: 21, minute: 0 };
/**
 * Shipping closes at this instant. Wed Dec 16, 2026, 12:00 PM America/New_York.
 * This is the only close time. Copy below is derived from it.
 * migrations/010_challenge_close.sql stores the same instant on the challenge row.
 */
export const DEADLINE: WallTime = { year: 2026, month: 12, day: 16, hour: 12, minute: 0 };

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'] as const;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function deadlineCopy(time: WallTime): { ends: string; span: string; closes: string } {
	const month = MONTHS[time.month - 1] ?? 'dec';
	const weekday = WEEKDAYS[new Date(Date.UTC(time.year, time.month - 1, time.day)).getUTCDay()] ?? 'Wed';
	const hour12 = time.hour % 12 || 12;
	const minute = String(time.minute).padStart(2, '0');
	const suffix = time.hour < 12 ? 'am' : 'pm';
	const ends = `ends ${month} ${time.day}`;
	const Month = month.charAt(0).toUpperCase() + month.slice(1);
	return {
		ends,
		span: `live now, ${ends}`,
		closes: `closes ${weekday} ${Month} ${time.day} at ${hour12}:${minute}${suffix} ET`
	};
}

const deadline = deadlineCopy(DEADLINE);
export const CHALLENGE_ENDS = deadline.ends;
export const CHALLENGE_SPAN = deadline.span;
export const CHALLENGE_CLOSES = deadline.closes;
/** What "your hours" means: the linked Hackatime project's all-time total. */
export const CHALLENGE_HOURS_HINT = 'all-time hackatime hours on this project';

export function zonedWallTime(time: WallTime, timeZone = ET): Date {
	let utc = Date.UTC(time.year, time.month - 1, time.day, time.hour, time.minute, 0);
	const fmt = new Intl.DateTimeFormat('en-US', {
		timeZone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hourCycle: 'h23'
	});

	for (let i = 0; i < 4; i++) {
		const parts = fmt.formatToParts(new Date(utc));
		const get = (type: Intl.DateTimeFormatPartTypes) =>
			Number(parts.find((part) => part.type === type)?.value);
		let hour = get('hour');
		if (hour === 24) hour = 0;
		const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), hour, get('minute'), get('second'));
		const target = Date.UTC(time.year, time.month - 1, time.day, time.hour, time.minute, 0);
		const diff = target - asUtc;
		if (diff === 0) return new Date(utc);
		utc += diff;
	}

	return new Date(utc);
}

export function hackathonKickoff(): Date {
	return zonedWallTime(KICKOFF);
}

export function hackathonDeadline(): Date {
	return zonedWallTime(DEADLINE);
}

export type Countdown =
	| { phase: 'until-start' | 'until-end'; label: string; days: string; hours: string; minutes: string }
	| { phase: 'done'; label: string };

function pad(value: number): string {
	return String(value).padStart(2, '0');
}

/** Always the time remaining until DEADLINE, even before kickoff. */
export function timeUntilDeadline(now: Date): Countdown {
	return countdownAt(now, new Date(0), hackathonDeadline());
}

export function countdownAt(now: Date, start = hackathonKickoff(), end = hackathonDeadline()): Countdown {
	if (now.getTime() >= end.getTime()) return { phase: 'done', label: "that's a wrap" };

	const running = now.getTime() >= start.getTime();
	const target = running ? end : start;
	const seconds = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
	return {
		phase: running ? 'until-end' : 'until-start',
		label: running ? 'time left' : 'kicks off in',
		days: pad(Math.floor(seconds / 86400)),
		hours: pad(Math.floor((seconds % 86400) / 3600)),
		minutes: pad(Math.floor((seconds % 3600) / 60))
	};
}

export type ChallengeDay = { month: string; day: number; state: 'done' | 'today' | 'ahead' };

const DAY_MS = 86_400_000;

/** One entry per ET calendar day the challenge touches, kickoff day through closing day. */
export function challengeDays(now: Date, start = KICKOFF, end = DEADLINE): ChallengeDay[] {
	const first = Date.UTC(start.year, start.month - 1, start.day);
	// A midnight close belongs to the day before it.
	const midnight = end.hour === 0 && end.minute === 0;
	const last = Date.UTC(end.year, end.month - 1, end.day) - (midnight ? DAY_MS : 0);

	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: ET,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit'
	}).formatToParts(now);
	const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
	const today = Date.UTC(get('year'), get('month') - 1, get('day'));
	const closed = now.getTime() >= zonedWallTime(end).getTime();

	const days: ChallengeDay[] = [];
	for (let at = first; at <= last; at += DAY_MS) {
		const date = new Date(at);
		days.push({
			month: MONTHS[date.getUTCMonth()] ?? '',
			day: date.getUTCDate(),
			state: closed || at < today ? 'done' : at === today ? 'today' : 'ahead'
		});
	}
	return days;
}
