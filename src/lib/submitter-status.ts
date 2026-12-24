/** Review decisions whose notes a submitter is allowed to see. */
export const SUBMITTER_NOTE_DECISIONS = ['needs_changes', 'needs_info'] as const;

export type SubmitterNoteDecision = (typeof SUBMITTER_NOTE_DECISIONS)[number];

export type SubmitterReview = {
	decision: string;
	note: string | null;
};

export type SubmitterKind =
	| 'waiting'
	| 'in_review'
	| 'needs_changes'
	| 'needs_info'
	| 'confirmed'
	| 'rejected'
	| 'flagged';

export type SubmitterView = {
	kind: SubmitterKind;
	label: string;
	actionNeeded: boolean;
	ask: string | null;
	note: string | null;
	how: string | null;
};

const NOTE_DECISIONS = new Set<string>(SUBMITTER_NOTE_DECISIONS);

export function actionNeeded(status: string): boolean {
	return status === 'needs_changes' || status === 'needs_info';
}

export function submitterNoteAllowed(decision: string): boolean {
	return NOTE_DECISIONS.has(decision);
}

/**
 * Latest note attached to the current needs_changes or needs_info decision.
 * Other decisions never contribute a note, even if they are newer.
 * Only returned while the submission still needs the submitter.
 */
export function submitterFeedbackNote(status: string, reviews: SubmitterReview[]): string | null {
	if (!actionNeeded(status)) return null;
	for (let i = reviews.length - 1; i >= 0; i--) {
		const review = reviews[i];
		if (!review || review.decision !== status) continue;
		const note = review.note?.trim() ?? '';
		return note || null;
	}
	return null;
}

export function submitterStatus(stage: string, status: string, reviewCount = 0): SubmitterView {
	if (status === 'needs_changes') {
		return view('needs_changes', 'needs changes', true, 'a reviewer asked for changes.');
	}
	if (status === 'needs_info') {
		return view('needs_info', 'needs more info', true, 'a reviewer needs more info.');
	}
	if (status === 'confirmed' || stage === 'done') {
		return view('confirmed', 'confirmed', false, null);
	}
	if (status === 'rejected') {
		return view('rejected', 'turned down', false, null);
	}
	if (status === 'fraud') {
		return view('flagged', 'flagged', false, null);
	}
	if (reviewCount > 0 || stage !== 'first_pass' || status !== 'pending') {
		return view('in_review', 'in review', false, null);
	}
	return view('waiting', 'waiting for review', false, null);
}

export function submitterView(
	stage: string,
	status: string,
	reviews: SubmitterReview[] = [],
	reviewCount = reviews.length
): SubmitterView {
	const mapped = submitterStatus(stage, status, reviewCount);
	return { ...mapped, note: submitterFeedbackNote(status, reviews) };
}

/** Submitter pages load only change-request notes. Other review notes stay in the reviews table. */
export function submitterNoteSql(): string {
	return `SELECT decision, note
		 FROM submission_reviews
		 WHERE submission_id = $1
		   AND decision = $2
		   AND decision IN ('needs_changes', 'needs_info')
		 ORDER BY created_at ASC, id ASC`;
}

function view(
	kind: SubmitterKind,
	label: string,
	needed: boolean,
	ask: string | null
): SubmitterView {
	return {
		kind,
		label,
		actionNeeded: needed,
		ask,
		note: null,
		how: needed ? 'edit your details and save to send it back for review.' : null
	};
}
