/** What to say when linking Hackatime did not produce a project list. */
export function hackatimeLinkMessage(input: {
	configured: boolean;
	linked: boolean;
	failed: boolean;
	projects: number;
}): string | null {
	if (!input.configured) return 'hackatime is not set up on this site yet.';
	if (!input.linked) return null;
	if (input.failed) return "couldn't load your hackatime projects. reconnect and try again.";
	if (input.projects === 0) return 'hackatime connected, but no projects came back. reconnect if yours should be there.';
	return null;
}
