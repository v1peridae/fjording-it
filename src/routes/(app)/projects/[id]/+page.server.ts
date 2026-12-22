import { error, fail, redirect } from '@sveltejs/kit';
import { all, one, run } from '#lib/server/db.js';
import { hackatimeProjects } from '#lib/server/hackatime.js';
import { linked, projectHours, round1 } from '#lib/server/stats.js';
import { saveUpload, UploadError } from '#lib/server/uploads.js';
import { renderMarkdown } from '#lib/markdown.js';
import { isProjectColor } from '#lib/colors.js';
import type { Project, Ship, Stitch, User } from '#lib/types.js';
import type { Actions, PageServerLoad } from './$types';

function getProject(id: string, user: User, { write = false } = {}) {
	const project = one<Project>('SELECT * FROM projects WHERE id = ?', Number(id));
	if (!project) error(404, 'No project here.');
	const mine = project.user_id === user.id;
	if (!mine && (write || !user.is_admin)) error(404, 'No project here.');
	return { project, mine };
}

function unattachedHours(projectId: number, code: number) {
	const { attached } = one<{ attached: number }>(
		"SELECT COALESCE(SUM(hours), 0) AS attached FROM stitches WHERE project_id = ? AND kind = 'journal'",
		projectId
	)!;
	return Math.max(0, round1(code - attached));
}

export const load: PageServerLoad = async ({ params, locals }) => {
	const { project, mine } = getProject(params.id, locals.user!);
	const owner = mine
		? locals.user!
		: one<User>('SELECT * FROM users WHERE id = ?', project.user_id)!;

	const hackatime = await hackatimeProjects(owner);
	const { code, art } = projectHours(project, hackatime);
	const names = linked(project);

	const takenElsewhere = new Map(
		all<Pick<Project, 'title' | 'hackatime_projects'>>(
			'SELECT title, hackatime_projects FROM projects WHERE user_id = ? AND id != ?',
			owner.id,
			project.id
		).flatMap((p) => linked(p).map((n) => [n, p.title] as const))
	);

	const stitches = all<Stitch>(
		'SELECT * FROM stitches WHERE project_id = ? ORDER BY created_at DESC, id DESC',
		project.id
	);
	const ships = all<Ship>(
		'SELECT * FROM ships WHERE project_id = ? ORDER BY created_at DESC, id DESC',
		project.id
	);

	return {
		mine,
		project: {
			id: project.id,
			title: project.title,
			description: project.description,
			banner: project.banner,
			color: project.color
		},
		hours: { code: round1(code), art: round1(art), unattached: unattachedHours(project.id, code) },
		hackatime: {
			error: hackatime.error,
			linked: names,
			options: hackatime.projects.map((p) => ({
				name: p.name,
				hours: round1(p.seconds / 3600),
				takenBy: takenElsewhere.get(p.name) ?? null
			}))
		},
		pendingShip: ships.some((s) => s.status === 'pending'),
		timeline: [
			...stitches.map((s) => ({
				kind: s.kind,
				id: `s${s.id}`,
				at: s.created_at,
				title: s.title,
				hours: s.hours,
				lapse: s.lapse_url,
				html: renderMarkdown(s.body)
			})),
			...ships.map((s) => ({
				kind: 'ship' as const,
				id: `p${s.id}`,
				at: s.reviewed_at ?? s.created_at,
				status: s.status,
				hours: round1(s.approved_hours ?? s.code_hours + s.art_hours),
				feedback: s.feedback
			}))
		].sort((a, b) => b.at.localeCompare(a.at)),
		createdAt: project.created_at
	};
};

const text = (data: FormData, key: string) => String(data.get(key) ?? '').trim();

/** Only timelapses hosted on Lapse count as art time. */
function lapseLink(raw: string) {
	try {
		const url = new URL(raw);
		const host = url.hostname.toLowerCase();
		const onLapse = host === 'lapse.hackclub.com' || host.endsWith('.lapse.hackclub.com');
		if (url.protocol !== 'https:' || !onLapse) return null;
		if (url.pathname.replace(/\/+$/, '') === '') return null;
		url.hash = '';
		return url.toString();
	} catch {
		return null;
	}
}

export const actions: Actions = {
	details: async ({ params, locals, request }) => {
		const { project } = getProject(params.id, locals.user!, { write: true });
		const data = await request.formData();
		const title = text(data, 'title');
		const description = text(data, 'description');
		if (!title || title.length > 60)
			return fail(400, { details: 'Titles need 1 to 60 characters.' });
		if (description.length > 1000)
			return fail(400, { details: 'Keep the description under 1000 characters.' });
		run(
			'UPDATE projects SET title = ?, description = ? WHERE id = ?',
			title,
			description,
			project.id
		);
	},

	color: async ({ params, locals, request }) => {
		const { project } = getProject(params.id, locals.user!, { write: true });
		const color = text(await request.formData(), 'color');
		if (!isProjectColor(color)) return fail(400, { details: 'Pick one of the thread colours.' });
		run('UPDATE projects SET color = ? WHERE id = ?', color, project.id);
	},

	banner: async ({ params, locals, request }) => {
		const { project } = getProject(params.id, locals.user!, { write: true });
		const file = (await request.formData()).get('banner');
		if (!(file instanceof File)) return fail(400, { banner: 'Pick an image first.' });
		try {
			run('UPDATE projects SET banner = ? WHERE id = ?', await saveUpload(file), project.id);
		} catch (err) {
			if (err instanceof UploadError) return fail(400, { banner: err.message });
			throw err;
		}
	},

	hackatime: async ({ params, locals, request }) => {
		const user = locals.user!;
		const { project } = getProject(params.id, user, { write: true });
		const wanted = (await request.formData()).getAll('names').map(String);

		const { projects } = await hackatimeProjects(user);
		const available = new Set(projects.map((p) => p.name));
		const taken = new Set(
			all<Pick<Project, 'hackatime_projects'>>(
				'SELECT hackatime_projects FROM projects WHERE user_id = ? AND id != ?',
				user.id,
				project.id
			).flatMap(linked)
		);
		const current = new Set(linked(project));
		const names = [...new Set(wanted)].filter(
			(n) => (available.has(n) || current.has(n)) && !taken.has(n)
		);
		run(
			'UPDATE projects SET hackatime_projects = ? WHERE id = ?',
			JSON.stringify(names),
			project.id
		);
	},

	journal: async ({ params, locals, request }) => {
		const user = locals.user!;
		const { project } = getProject(params.id, user, { write: true });
		const data = await request.formData();
		const title = text(data, 'title');
		const body = text(data, 'body');
		if (!title || title.length > 100)
			return fail(400, { journal: 'Give your entry a title (up to 100 characters).', title, body });
		if (body.length < 20)
			return fail(400, {
				journal: 'Write a little more: a few sentences about what you did.',
				title,
				body
			});
		if (body.length > 10_000)
			return fail(400, { journal: 'That entry is too long. Split it in two?', title, body });

		const { code } = projectHours(project, await hackatimeProjects(user));
		run(
			"INSERT INTO stitches (project_id, kind, title, body, hours) VALUES (?, 'journal', ?, ?, ?)",
			project.id,
			title,
			body,
			unattachedHours(project.id, code)
		);
		return { posted: true };
	},

	art: async ({ params, locals, request }) => {
		const { project } = getProject(params.id, locals.user!, { write: true });
		const data = await request.formData();
		const title = text(data, 'title');
		const raw = text(data, 'lapse');
		const lapse = lapseLink(raw);
		const hours = Number(text(data, 'hours'));
		const body = text(data, 'body');

		const fields = { title, lapse: raw, hours: text(data, 'hours'), body };
		if (!title || title.length > 100)
			return fail(400, { art: 'Give the art log a title.', ...fields });
		if (!lapse)
			return fail(400, {
				art: 'That needs to be a link to your timelapse on lapse.hackclub.com.',
				...fields
			});
		if (one("SELECT 1 FROM stitches WHERE kind = 'art' AND lapse_url = ?", lapse))
			return fail(400, { art: 'That timelapse has already been logged.', ...fields });
		if (!(hours > 0 && hours <= 24))
			return fail(400, { art: 'Hours should be between 0 and 24 for one log.', ...fields });
		if (body.length > 5000)
			return fail(400, { art: 'Keep the notes under 5000 characters.', ...fields });

		run(
			"INSERT INTO stitches (project_id, kind, title, body, hours, lapse_url) VALUES (?, 'art', ?, ?, ?, ?)",
			project.id,
			title,
			body,
			round1(hours),
			lapse
		);
		return { artPosted: true };
	},

	delete: ({ params, locals }) => {
		const { project } = getProject(params.id, locals.user!, { write: true });
		if (one('SELECT 1 FROM ships WHERE project_id = ?', project.id)) {
			return fail(400, {
				details: "Shipped projects stay on the record, so they can't be deleted."
			});
		}
		run('DELETE FROM projects WHERE id = ?', project.id);
		redirect(303, '/home');
	}
};
