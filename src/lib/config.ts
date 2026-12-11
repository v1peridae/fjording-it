export const GOAL_HOURS = 100;
export const THREADS_PER_HOUR = 10;
export const PROGRAM_START = '2026-12-01';
export const SHOP_OPEN = false;
export const MIN_SHIP_HOURS = 1;
export const QUESTS: string[] = [];

type ChecklistItem = {
	value: string;
	label: string;
	description?: string;
};

export const SHIP_CHECKLIST: Record<'software' | 'hardware', ChecklistItem[]> = {
	software: [
		{ value: 'repo', label: 'Project has a public GitHub repository' },
		{
			value: 'demo',
			label: 'Project has a publicly available demo that everyone can access on the web'
		},
		{
			value: 'readme',
			label: 'Project has a completed README.md file including:',
			description:
				'an image of your project · a description of your project · instructions on how to access your project · the technologies you used · the inspiration behind it'
		}
	],
	hardware: [
		{ value: 'repo', label: 'Project has a public GitHub repository' },
		{
			value: 'demo',
			label: 'Project has a demo anyone can open:',
			description:
				"a video or photos of it working · or, for a design that isn't built yet, renders or a KiCanvas link"
		},
		{
			value: 'readme',
			label: 'Project has a completed README.md file including:',
			description:
				'photos or renders of your project · what it does and how to use it · how to build it · the inspiration behind it'
		},
		{
			value: 'bom',
			label:
				'Repository has a bill of materials (BOM) as a CSV, with a link and price for every part'
		},
		{
			value: 'design',
			label: 'Repository has the design files, unzipped:',
			description:
				'a schematic or wiring diagram · PCB source files, if you made a board · CAD of the full assembly, including any case'
		},
		{
			value: 'firmware',
			label: 'Repository has the firmware or code that runs on it, if there is any'
		}
	]
};

export const NORTHERN_CHALLENGE = {
	name: 'The Northern Challenge',
	closes: '2026-12-14T05:00:00Z',
	closesLabel: 'Mon Dec 14 at 12:00am ET',
	url: 'https://fjording.hackclub.com/hackathon',
	capHours: 5,
	winners: 5,
	flightGrant: 300
};

export const HACK_CLUB_PRIVACY = 'https://hackclub.com/privacy-and-terms/';

export const TABLOIDS = [
	'Local swan refuses to leave fjord until your project compiles.',
	'BREAKING: Norwegian ferry captain reportedly "very excited" to meet you.',
	'Scientists confirm fjords are 40% more beautiful when you have shipped something.',
	'Experts warn: unshipped side projects may be visible from space.',
	'Swan spotted reading your README. Says it "needs more screenshots."',
	'Fjord water temperature: cold. Your commit streak: hopefully not.',
	'Area teen logs one more hour, immediately feels the Arctic breeze.',
	'Reindeer union demands better documentation from all participants.',
	'Midnight sun not until June, but your laptop screen is doing its best.',
	'Trolls under Norwegian bridges now accepting pull requests.',
	'Hackatime heartbeat detected. Swans cautiously optimistic.',
	'Tabloid exclusive: the fjord has been carved for exactly 10,000 years waiting for you.',
	'Brown cheese industry braces for record demand this April.',
	'Report: 9 out of 10 swans prefer projects with a live demo link.',
	'Viking longship builders say your refactor "looks seaworthy."',
	'Fog rolls over the fjord; developers blame it on an unclosed tag.'
];
