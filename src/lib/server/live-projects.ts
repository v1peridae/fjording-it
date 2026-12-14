import { privateEnv } from '#lib/server/private-env.ts';
import { appDatabase } from '#lib/server/app-db.ts';
import {
	fetchHackatimeProjects,
	formatHours,
	hackatimeCredentials,
	refreshAccessToken,
	type HackatimeProject
} from '#lib/server/hackatime.ts';
import { projectTotalSeconds } from '#lib/hackatime-projects.ts';
import { readHackatimeConnection, saveCountedSeconds, updateHackatimeTokens } from '#lib/server/northern-store.ts';
import { hoursEligible } from '#lib/northern.ts';

export async function liveProjects(email: string, bypassHours = false): Promise<{
	github: string | null;
	linked: boolean;
	projects: { name: string; seconds: number; hours: string; eligible: boolean }[];
	failed: boolean;
}> {
	const empty = { github: null, linked: false, projects: [], failed: false };
	const client = hackatimeCredentials({
		HACKATIME_CLIENT_ID: privateEnv('HACKATIME_CLIENT_ID'),
		HACKATIME_CLIENT_SECRET: privateEnv('HACKATIME_CLIENT_SECRET')
	});
	if (!client) return empty;

	const db = await appDatabase();
	let connection = await readHackatimeConnection(db, email);
	if (!connection) return empty;

	const remembered = connection.githubUsername;
	if (connection.expiresAt != null && connection.expiresAt <= Date.now() + 30_000) {
		if (!connection.refreshToken) {
			return { github: remembered, linked: true, projects: [], failed: true };
		}
		try {
			const tokens = await refreshAccessToken({
				refreshToken: connection.refreshToken,
				clientId: client.id,
				clientSecret: client.secret
			});
			await updateHackatimeTokens(db, email, tokens);
			connection = await readHackatimeConnection(db, email);
		} catch {
			return { github: remembered, linked: true, projects: [], failed: true };
		}
	}
	if (!connection) return { github: null, linked: true, projects: [], failed: true };

	const list = await fetchHackatimeProjects(connection.accessToken);
	if (!list) return { github: connection.githubUsername, linked: true, projects: [], failed: true };
	return {
		github: connection.githubUsername,
		linked: true,
		failed: false,
		projects: list.map((project: HackatimeProject) => ({
			name: project.name,
			seconds: project.totalSeconds,
			hours: formatHours(project.totalSeconds),
			eligible: hoursEligible(project.totalSeconds, bypassHours)
		}))
	};
}

/** All-time seconds for the linked project. Saves them when we know who they belong to. */
export async function countedSeconds(email: string, projectName: string, participantId?: number): Promise<number | null> {
	const live = await liveProjects(email);
	if (!live.linked || live.failed) return null;
	const seconds = projectTotalSeconds(
		live.projects.map((project) => ({ name: project.name, totalSeconds: project.seconds })),
		projectName
	);
	if (seconds == null) return null;
	const stored = Math.round(seconds);
	if (participantId != null) {
		await saveCountedSeconds(await appDatabase(), {
			participantId,
			email,
			project: projectName,
			seconds: stored
		});
	}
	return stored;
}
