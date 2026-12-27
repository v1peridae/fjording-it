import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openSession, openSessionClaims, seal, sealSession, sessionHandle } from '../src/lib/server/admin-auth.ts';
import {
	CHALLENGE_CLOSES,
	CHALLENGE_ENDS,
	CHALLENGE_SPAN,
	challengeDays,
	countdownAt,
	hackathonAllowed,
	hackathonDeadline,
	hackathonKickoff,
	timeUntilDeadline
} from '../src/lib/hackathon.ts';
import { hackathonNav } from '../src/lib/hackathon-nav.ts';

const SECRET = 'test-session-secret';

test('public hackathon nav stays free of admin links', () => {
	const labels = (status: 'in' | 'reviewer' | 'denied' | 'out', participant = false) =>
		hackathonNav(status, participant).public.map((link) => link.label);
	const publicLabels = ['The Northern Challenge', 'prizes', 'rules', 'submit', 'sign in'];
	assert.deepEqual(labels('out'), publicLabels);
	assert.deepEqual(labels('denied'), publicLabels);
	assert.equal(hackathonNav('out').staff, null);
	assert.equal(hackathonNav('denied').staff, null);

	const signedIn = hackathonNav('out', true);
	assert.equal(signedIn.staff, null);
	assert.deepEqual(
		signedIn.public.map((link) => link.label),
		['The Northern Challenge', 'prizes', 'rules', 'submit', 'your details']
	);

	assert.equal(hackathonNav('in').staff, 'owner');
	assert.equal(hackathonNav('reviewer').staff, 'reviewer');
	assert.ok(!labels('in').includes('Stats'));
	assert.ok(!labels('reviewer').includes('Reviews'));
});

test('the hackathon page is open to signed-out visitors', () => {
	assert.equal(hackathonAllowed('in'), true);
	assert.equal(hackathonAllowed('out'), true);
	assert.equal(hackathonAllowed('denied'), true);
});

test('countdown runs to kickoff, then to 12:00pm ET on dec 16', () => {
	const start = hackathonKickoff();
	const end = hackathonDeadline();
	assert.equal(start.toISOString(), '2026-11-27T02:00:00.000Z');
	assert.equal(end.toISOString(), '2026-12-16T17:00:00.000Z');
	assert.equal(CHALLENGE_ENDS, 'ends dec 16');
	assert.equal(CHALLENGE_SPAN, 'live now, ends dec 16');
	assert.equal(CHALLENGE_CLOSES, 'closes Wed Dec 16 at 12:00pm ET');

	const before = countdownAt(new Date('2026-11-25T05:00:00.000Z'), start, end);
	assert.equal(before.phase, 'until-start');
	assert.equal(before.label, 'kicks off in');
	assert.equal(before.days, '01');
	assert.equal(before.hours, '21');
	assert.equal(before.minutes, '00');

	const atStart = countdownAt(start, start, end);
	assert.equal(atStart.phase, 'until-end');
	assert.equal(atStart.label, 'time left');

	const atEnd = countdownAt(end, start, end);
	assert.equal(atEnd.phase, 'done');
	assert.equal(atEnd.label, "that's a wrap");

	const beforeKickoff = timeUntilDeadline(new Date('2026-11-26T05:00:00.000Z'));
	assert.equal(beforeKickoff.phase, 'until-end');
	assert.equal(beforeKickoff.label, 'time left');
	const afterOldEnd = timeUntilDeadline(new Date('2026-12-14T05:00:00.000Z'));
	assert.equal(afterOldEnd.phase, 'until-end');
	assert.equal(afterOldEnd.label, 'time left');
	assert.equal(timeUntilDeadline(end).phase, 'done');
});

test('a session handle is shown only when the cookie actually has one', async () => {
	assert.equal(sessionHandle(undefined), null);
	assert.equal(sessionHandle('johnny@hackclub.com'), null);
	assert.equal(sessionHandle('@johnny'), '@johnny');
	assert.equal(sessionHandle('johnny'), '@johnny');
	assert.equal(sessionHandle('not a handle'), null);

	const plain = await sealSession('johnny@hackclub.com', SECRET, 1_000);
	assert.equal(await openSession(plain, SECRET, 1_000), 'johnny@hackclub.com');
	assert.equal((await openSessionClaims(plain, SECRET, 1_000))?.handle, null);

	const tagged = await seal({ email: 'johnny@hackclub.com', exp: 10_000, handle: '@johnny' }, SECRET);
	assert.equal((await openSessionClaims(tagged, SECRET, 1_000))?.handle, '@johnny');
});

test('the day strip covers kickoff through closing day, in ET', () => {
	const running = challengeDays(new Date('2026-12-11T21:18:00.000Z'));
	assert.equal(running.length, 21);
	assert.deepEqual(running[0], { month: 'nov', day: 26, state: 'done' });
	assert.deepEqual(running.at(-1), { month: 'dec', day: 16, state: 'ahead' });
	assert.deepEqual(
		running.filter((day) => day.state === 'today').map((day) => day.day),
		[11]
	);

	// 04:30 UTC on Dec 12 is still Dec 11 in New York.
	assert.equal(challengeDays(new Date('2026-12-12T04:30:00.000Z')).find((day) => day.state === 'today')?.day, 11);

	assert.ok(challengeDays(new Date('2026-11-20T12:00:00.000Z')).every((day) => day.state === 'ahead'));
	assert.equal(challengeDays(new Date(hackathonDeadline().getTime() - 60_000)).at(-1)?.state, 'today');
	assert.ok(challengeDays(hackathonDeadline()).every((day) => day.state === 'done'));
});

test('a midnight close ends the strip on the day before', () => {
	const days = challengeDays(
		new Date('2026-12-01T12:00:00.000Z'),
		{ year: 2026, month: 11, day: 26, hour: 21, minute: 0 },
		{ year: 2026, month: 12, day: 14, hour: 0, minute: 0 }
	);
	assert.equal(days.length, 18);
	assert.equal(days.at(-1)?.day, 13);
});
