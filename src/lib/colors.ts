/**
 * Thread colours a project's stitches can be sewn in (picked from the project header).
 * The values live in app.css as --thread-*, because each one is lighter in dark mode.
 */
export const PROJECT_COLORS = {
	teal: 'var(--thread-teal)',
	lime: 'var(--thread-lime)',
	green: 'var(--thread-green)',
	brown: 'var(--thread-brown)',
	navy: 'var(--thread-navy)'
} as const;

export type ProjectColor = keyof typeof PROJECT_COLORS;

export const DEFAULT_COLOR: ProjectColor = 'green';

export function isProjectColor(value: unknown): value is ProjectColor {
	return typeof value === 'string' && Object.hasOwn(PROJECT_COLORS, value);
}

export function projectColor(value: string | null | undefined) {
	return PROJECT_COLORS[isProjectColor(value) ? value : DEFAULT_COLOR];
}
