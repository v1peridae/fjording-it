import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spanQueryEnd } from '../src/lib/coding-days.ts';
import { CHALLENGE_HOURS_HINT } from '../src/lib/hackathon.ts';
import { projectTotalSeconds } from '../src/lib/hackatime-projects.ts';
import { hackatimeLinkMessage } from '../src/lib/hackatime-link.ts';
import { cleanDescription, hoursEligible, httpUrl, shipFieldError, STORY_LIMIT } from '../src/lib/northern.ts';

test('a long story ships, and the error names the field that failed', () => {
	const story = 'learned '.repeat(700);
	assert.ok(story.length > 2000);
	assert.ok(story.length < STORY_LIMIT);
	assert.equal(cleanDescription(story), story.trim());
	assert.equal(
		shipFieldError({
			project: 'Scratchy',
			description: story,
			repo: 'https://github.com/ayush/scratchy',
			demo: 'https://ayush.itch.io/scratchy'
		}),
		null
	);
	const tooLong = 'a'.repeat(STORY_LIMIT + 1);
	assert.equal(cleanDescription(tooLong), null);
	assert.match(
		shipFieldError({ project: 'Scratchy', description: tooLong, repo: 'github.com/a/b', demo: 'https://a.itch.io/b' }) ?? '',
		/story is/
	);
	assert.match(shipFieldError({ project: '', description: 'a story', repo: 'github.com/a/b', demo: 'https://a.example' }) ?? '', /project name/);
	assert.match(shipFieldError({ project: 'Scratchy', description: '', repo: 'github.com/a/b', demo: 'https://a.example' }) ?? '', /built and learned/);
	assert.match(shipFieldError({ project: 'Scratchy', description: 'a story', repo: 'not a url', demo: 'https://a.itch.io/b' }) ?? '', /github/);
	assert.match(shipFieldError({ project: 'Scratchy', description: 'a story', repo: 'github.com/a/b', demo: 'nope' }) ?? '', /playable/);
	assert.equal(httpUrl('ayush.itch.io/scratchy'), 'https://ayush.itch.io/scratchy');
});

test('counted hours are the linked project all-time total, and a failed hackatime link says so', () => {
	assert.match(CHALLENGE_HOURS_HINT, /all-time/);
	assert.doesNotMatch(CHALLENGE_HOURS_HINT, /nov 26/);
	const seconds = projectTotalSeconds(
		[
			{ name: 'do something silly today', totalSeconds: 5 * 3600 + 31 * 60 },
			{ name: 'other', totalSeconds: 3 * 3600 + 32 * 60 }
		],
		'do something silly today'
	);
	assert.equal(seconds, 5 * 3600 + 31 * 60);
	assert.equal(hoursEligible(seconds ?? 0, false), true);
	assert.equal(projectTotalSeconds([{ name: 'other', totalSeconds: 10 }], 'do something silly today'), null);
	assert.equal(spanQueryEnd('2026-12-13'), '2026-12-14');
	assert.equal(hackatimeLinkMessage({ configured: true, linked: true, failed: true, projects: 0 }), "couldn't load your hackatime projects. reconnect and try again.");
	assert.match(hackatimeLinkMessage({ configured: true, linked: true, failed: false, projects: 0 }) ?? '', /no projects came back/);
	assert.equal(hackatimeLinkMessage({ configured: true, linked: false, failed: false, projects: 0 }), null);
	assert.equal(hackatimeLinkMessage({ configured: true, linked: true, failed: false, projects: 3 }), null);
});
