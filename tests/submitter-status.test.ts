import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
	actionNeeded,
	submitterFeedbackNote,
	submitterNoteAllowed,
	submitterNoteSql,
	submitterStatus,
	submitterView
} from '../src/lib/submitter-status.ts';

const mixedReviews = [
	{ decision: 'approved', note: 'internal: hours look padded' },
	{ decision: 'needs_changes', note: 'the demo link 404s' },
	{ decision: 'clear', note: 'fraud desk: looks fine' },
	{ decision: 'needs_info', note: 'send a screenshot of the hours' },
	{ decision: 'fraud', note: 'flagged: reused a teammate repo' },
	{ decision: 'rejected', note: 'not a software project' },
	{ decision: 'confirmed', note: 'hq note: ship the cap' },
	{ decision: 'sent_back', note: 'please re-check the hours' }
];

test('submitters see plain-language status for waiting, review, confirmed, and turned down', () => {
	assert.equal(submitterStatus('first_pass', 'pending', 0).label, 'waiting for review');
	assert.equal(submitterStatus('first_pass', 'pending', 1).label, 'in review');
	assert.equal(submitterStatus('fraud', 'pending', 1).label, 'in review');
	assert.equal(submitterStatus('hq', 'pending', 2).label, 'in review');
	assert.equal(submitterStatus('first_pass', 'needs_changes', 1).label, 'needs changes');
	assert.equal(submitterStatus('fraud', 'needs_info', 2).label, 'needs more info');
	assert.equal(submitterStatus('done', 'confirmed', 3).label, 'confirmed');
	assert.equal(submitterStatus('first_pass', 'rejected', 1).label, 'turned down');
	assert.equal(submitterStatus('fraud', 'fraud', 2).label, 'flagged');
	assert.equal(submitterStatus('first_pass', 'needs_changes', 1).actionNeeded, true);
	assert.equal(submitterStatus('fraud', 'needs_info', 2).actionNeeded, true);
	assert.equal(submitterStatus('hq', 'pending', 2).actionNeeded, false);
	assert.equal(actionNeeded('needs_changes'), true);
	assert.equal(actionNeeded('pending'), false);
});

test('only needs_changes and needs_info notes are submitter-facing', () => {
	assert.equal(submitterNoteAllowed('needs_changes'), true);
	assert.equal(submitterNoteAllowed('needs_info'), true);
	for (const decision of ['approved', 'rejected', 'clear', 'fraud', 'confirmed', 'sent_back']) {
		assert.equal(submitterNoteAllowed(decision), false);
	}

	assert.equal(submitterFeedbackNote('needs_changes', mixedReviews), 'the demo link 404s');
	assert.equal(submitterFeedbackNote('needs_info', mixedReviews), 'send a screenshot of the hours');
	assert.equal(
		submitterFeedbackNote('needs_changes', [
			{ decision: 'needs_changes', note: 'the demo link 404s' },
			{ decision: 'approved', note: 'internal: hours look padded' }
		]),
		'the demo link 404s'
	);
	assert.equal(submitterFeedbackNote('needs_info', [{ decision: 'needs_info', note: '   ' }]), null);
	assert.equal(submitterFeedbackNote('needs_changes', [{ decision: 'needs_changes', note: null }]), null);
});

test('reviewer notes from other decisions never reach the submitter view', () => {
	const leaked = [
		'internal: hours look padded',
		'fraud desk: looks fine',
		'flagged: reused a teammate repo',
		'not a software project',
		'hq note: ship the cap',
		'please re-check the hours'
	];

	for (const status of ['pending', 'confirmed', 'rejected', 'fraud'] as const) {
		const view = submitterView(status === 'confirmed' ? 'done' : 'first_pass', status, mixedReviews, 4);
		assert.equal(view.note, null);
		assert.equal(view.actionNeeded, false);
		const packed = JSON.stringify(view);
		for (const note of leaked) assert.equal(packed.includes(note), false);
		assert.equal(packed.includes('the demo link 404s'), false);
		assert.equal(packed.includes('send a screenshot of the hours'), false);
	}

	const changes = submitterView('first_pass', 'needs_changes', mixedReviews, 4);
	assert.equal(changes.note, 'the demo link 404s');
	assert.equal(changes.ask, 'a reviewer asked for changes.');
	assert.match(changes.how ?? '', /edit your details/);
	const packedChanges = JSON.stringify(changes);
	for (const note of leaked) assert.equal(packedChanges.includes(note), false);
	assert.equal(packedChanges.includes('send a screenshot of the hours'), false);

	const info = submitterView('fraud', 'needs_info', mixedReviews, 4);
	assert.equal(info.note, 'send a screenshot of the hours');
	assert.equal(info.ask, 'a reviewer needs more info.');
	const packedInfo = JSON.stringify(info);
	for (const note of leaked) assert.equal(packedInfo.includes(note), false);
});

test('the submitter note query never selects other review decisions', () => {
	const sql = submitterNoteSql();
	assert.match(sql, /decision = \$2/);
	assert.match(sql, /decision IN \('needs_changes', 'needs_info'\)/);
	assert.doesNotMatch(sql, /approved|rejected|fraud|confirmed|sent_back|clear/);
	assert.doesNotMatch(sql, /reviewer_email|technical_features|deflation_justification|additional_justification/);

	const store = readFileSync(new URL('../src/lib/server/northern-store.ts', import.meta.url), 'utf8');
	assert.match(store, /submitterNoteSql\(\)/);
	assert.match(store, /actionNeeded\(mine\.status\) \? await ownSubmitterReviews\(db, mine\.id, mine\.status\)/);

	for (const page of [
		'../src/routes/hackathon/submit/+page.server.ts',
		'../src/routes/hackathon/details/+page.server.ts',
		'../src/routes/hackathon/you/+page.server.ts',
		'../src/routes/hackathon/+page.server.ts'
	]) {
		const source = readFileSync(new URL(page, import.meta.url), 'utf8');
		assert.match(source, /ownSubmitterView/);
		assert.doesNotMatch(source, /listReviews/);
	}
});
