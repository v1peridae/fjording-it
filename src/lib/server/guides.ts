import { Marked } from 'marked';
import { FISHING, USD_PER_HOUR, GOAL_HOURS, MIN_SHIP_HOURS, PROGRAM_START, SHIP_CHECKLIST, THREADS_PER_HOUR } from '#lib/config.js';

/**
 * Guides are markdown files in src/content/guides, so anyone can add or fix one
 * with a pull request. Frontmatter: title, author, description, order, and
 * optionally stitch (x, v, k), color (a thread colour) and cardImage.
 */
export type Guide = {
	slug: string;
	title: string;
	author: string;
	description: string;
	order: number;
	stitch: 'x' | 'v' | 'k';
	color: string | null;
	cardImage: string | null;
	html: string;
	headings: { id: string; text: string }[];
};

const files = import.meta.glob('/src/content/guides/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

const start = new Date(`${PROGRAM_START}T00:00:00Z`).toLocaleDateString('en-US', {
	month: 'long',
	day: 'numeric',
	year: 'numeric',
	timeZone: 'UTC'
});
const hours = (n: number) => `${n} hour${n === 1 ? '' : 's'}`;
const list = (items: { label: string; description?: string }[]) =>
	items.map((i) => `- ${i.label}${i.description ? ` *${i.description}*` : ''}`).join('\n');

// The guides read program numbers from config.ts, so they never drift from the app.
const values: Record<string, string> = {
	GOAL_HOURS: String(GOAL_HOURS),
	THREADS_PER_HOUR: String(THREADS_PER_HOUR),
	USD_PER_HOUR: USD_PER_HOUR.toFixed(2),
	DAILY_SEA_GLASS_CAP: String(FISHING.dailySeaGlassCap),
	PROGRAM_START: start,
	MIN_SHIP_HOURS: hours(MIN_SHIP_HOURS),
	SHIP_CHECKLIST_SOFTWARE: list(SHIP_CHECKLIST.software),
	SHIP_CHECKLIST_HARDWARE: list(
		SHIP_CHECKLIST.hardware.filter((h) => !SHIP_CHECKLIST.software.some((s) => s.value === h.value))
	)
};

const slugify = (text: string) =>
	text
		.toLowerCase()
		.replace(/<[^>]+>/g, '')
		.replace(/&[a-z#0-9]+;/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

function frontmatter(raw: string) {
	const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
	const meta: Record<string, string> = {};
	if (!match) return { meta, body: raw };
	for (const line of match[1].split(/\r?\n/)) {
		const i = line.indexOf(':');
		if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
	}
	return { meta, body: raw.slice(match[0].length) };
}

function render(body: string) {
	const headings: Guide['headings'] = [];
	const marked = new Marked({
		gfm: true,
		renderer: {
			heading({ tokens, depth }) {
				const text = this.parser.parseInline(tokens);
				if (depth !== 2) return `<h${depth}>${text}</h${depth}>`;
				const id = slugify(text) || `section-${headings.length + 1}`;
				headings.push({ id, text: text.replace(/<[^>]+>/g, '') });
				return `<h2 id="${id}">${text}</h2>`;
			},
			link({ href, tokens }) {
				const text = this.parser.parseInline(tokens);
				const external = /^https?:\/\//i.test(href);
				return external
					? `<a href="${href}" target="_blank" rel="noreferrer">${text}</a>`
					: `<a href="${href}">${text}</a>`;
			}
		}
	});
	const filled = body.replace(/\{\{([A-Z_]+)\}\}/g, (m, key: string) => values[key] ?? m);
	return { html: marked.parse(filled, { async: false }) as string, headings };
}

export const guides: Guide[] = Object.entries(files)
	.map(([path, raw]) => {
		const { meta, body } = frontmatter(raw);
		const slug = path.split('/').pop()!.replace(/\.md$/, '');
		const stitch = meta.stitch === 'x' || meta.stitch === 'k' ? meta.stitch : 'v';
		return {
			slug,
			title: meta.title || slug,
			author: meta.author || 'Fjording team',
			description: meta.description || '',
			order: Number(meta.order) || 99,
			stitch,
			color: meta.color || null,
			cardImage: meta.cardImage || null,
			...render(body)
		} satisfies Guide;
	})
	.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

export const guideBySlug = (slug: string) => guides.find((g) => g.slug === slug);
