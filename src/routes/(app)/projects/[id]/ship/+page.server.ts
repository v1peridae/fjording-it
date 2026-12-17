import { error, fail, redirect } from '@sveltejs/kit';
import { HCA_URL } from '$app/env/private';
import { one, run, tx } from '#lib/server/db.js';
import { hackatimeProjects } from '#lib/server/hackatime.js';
import { linked, projectHours, round1, shippedHours } from '#lib/server/stats.js';
import { MIN_SHIP_HOURS, QUESTS, SHIP_CHECKLIST } from '#lib/config.js';
import type { Address, Project, User } from '#lib/types.js';
import type { Actions, PageServerLoad } from './$types';

function ageOn(birthday: string, day = new Date()) {
	const b = new Date(`${birthday}T00:00:00Z`);
	if (Number.isNaN(b.getTime())) return null;
	let age = day.getUTCFullYear() - b.getUTCFullYear();
	const m = day.getUTCMonth() - b.getUTCMonth();
	if (m < 0 || (m === 0 && day.getUTCDate() < b.getUTCDate())) age--;
	return age;
}

async function context(id: string, user: User) {
	const project = one<Project>(
		'SELECT * FROM projects WHERE id = ? AND user_id = ?',
		Number(id),
		user.id
	);
	if (!project) error(404, 'No project here.');

	const hackatime = await hackatimeProjects(user);
	const { code, art } = projectHours(project, hackatime);
	const shipped = shippedHours(project.id);
	const newCode = Math.max(0, round1(code - shipped.code));
	const newArt = Math.max(0, round1(art - shipped.art));
	const pending = Boolean(
		one("SELECT 1 FROM ships WHERE project_id = ? AND status = 'pending'", project.id)
	);
	const address = user.address ? (JSON.parse(user.address) as Address) : null;

	const names = linked(project);
	const rows = hackatime.projects
		.filter((p) => names.includes(p.name))
		.map((p) => ({ name: p.name, hours: round1(p.seconds / 3600) }));

	const age = user.birthday ? ageOn(user.birthday) : null;
	const blockers = [
		pending && 'This project already has a ship waiting for review.',
		user.verification_status !== 'verified' &&
			"Verify your identity on Hack Club Auth first. It's how we know you're a teen. Then refresh your details below.",
		user.verification_status === 'verified' &&
			user.ysws_eligible === 0 &&
			"Hack Club Auth says your account can't take part in YSWS programs right now. Ask in #fjording-help.",
		age !== null && (age < 13 || age > 18) && 'Fjording is for teens aged 13 to 18.',
		!project.banner && 'Add an image of your project (the "+ Add image" button on the banner).',
		project.description.trim().length < 20 &&
			'Write a project description of at least 20 characters.',
		newCode + newArt < MIN_SHIP_HOURS &&
			`Log at least ${MIN_SHIP_HOURS} new hour${MIN_SHIP_HOURS === 1 ? '' : 's'} since your last ship.`
	].filter((b): b is string => Boolean(b));

	return { project, rows, newCode, newArt, address, blockers, names };
}

export const load: PageServerLoad = async ({ params, locals }) => {
	const user = locals.user!;
	const c = await context(params.id, user);
	return {
		project: {
			id: c.project.id,
			title: c.project.title,
			description: c.project.description
		},
		rows: c.rows,
		newCode: c.newCode,
		newArt: c.newArt,
		blockers: c.blockers,
		quests: QUESTS,
		checklist: SHIP_CHECKLIST,
		hardware: c.project.hardware === 1,
		address: c.address,
		manageAddresses: HCA_URL,
		defaults: {
			github: user.github_username ?? '',
			repo: c.project.repo_url ?? '',
			demo: c.project.demo_url ?? '',
			first: user.first_name,
			last: user.last_name,
			email: user.email,
			birthday: user.birthday ?? ''
		}
	};
};

const text = (data: FormData, key: string) => String(data.get(key) ?? '').trim();

export const actions: Actions = {
	default: async ({ params, locals, request }) => {
		const user = locals.user!;
		const c = await context(params.id, user);
		const data = await request.formData();

		const v = {
			github: text(data, 'github').replace(/^@/, ''),
			repo: text(data, 'repo'),
			demo: text(data, 'demo'),
			quest: text(data, 'quest'),
			first: text(data, 'first'),
			last: text(data, 'last'),
			email: text(data, 'email').toLowerCase(),
			birthday: text(data, 'birthday')
		};
		const hardware = data.get('hardware') === 'on';
		const problem = (message: string) => fail(400, { message, ...v, hardware });

		if (c.blockers.length) return problem(c.blockers[0]);
		if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(v.github))
			return problem("That doesn't look like a GitHub username.");
		if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/i.test(v.repo))
			return problem('The repository URL should look like https://github.com/you/project.');
		if (!/^https:\/\/\S+\.\S+$/.test(v.demo))
			return problem(
				hardware
					? 'Add a https:// link to a video, photos or renders of your project.'
					: 'Add a https:// link where anyone can try your project.'
			);
		if (v.quest && !QUESTS.includes(v.quest)) return problem('Pick a quest from the list.');
		if (!v.first || !v.last) return problem('We need your first and last name.');
		if (!/^\S+@\S+\.\S+$/.test(v.email)) return problem("That email doesn't look right.");
		const age = ageOn(v.birthday);
		if (age === null) return problem('Add your birthday.');
		if (age < 13 || age > 18) return problem('Fjording is for teens aged 13 to 18.');
		if (!c.address)
			return problem('Add a shipping address on Hack Club Auth so we can send you prizes.');
		const ticked = new Set(data.getAll('checklist').map(String));
		if (SHIP_CHECKLIST[hardware ? 'hardware' : 'software'].some((item) => !ticked.has(item.value)))
			return problem('Tick every box on the pre-submission checklist.');

		const stillPending = tx(() => {
			if (one("SELECT 1 FROM ships WHERE project_id = ? AND status = 'pending'", c.project.id))
				return true;
			run(
				`INSERT INTO ships (project_id, user_id, code_hours, art_hours, hackatime_projects, github_username, repo_url,
				 demo_url, quest, hardware, first_name, last_name, email, birthday, address)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
				c.project.id,
				user.id,
				c.newCode,
				c.newArt,
				JSON.stringify(c.names),
				v.github,
				v.repo,
				v.demo,
				v.quest || null,
				hardware ? 1 : 0,
				v.first,
				v.last,
				v.email,
				v.birthday,
				JSON.stringify(c.address)
			);
			run(
				'UPDATE projects SET repo_url = ?, demo_url = ?, hardware = ? WHERE id = ?',
				v.repo,
				v.demo,
				hardware ? 1 : 0,
				c.project.id
			);
			run('UPDATE users SET github_username = ? WHERE id = ?', v.github, user.id);
			return false;
		});
		if (stillPending) return problem('This project already has a ship waiting for review.');

		redirect(303, `/projects/${c.project.id}?shipped`);
	}
};
