/** "system" follows the device; the other two are an explicit choice kept in a cookie. */
export type Theme = 'system' | 'light' | 'dark';

export const THEME_COOKIE = 'fjord_theme';

/** The page colour in each mode, for the browser's own chrome. Matches neutral-100 in app.css. */
export const THEME_COLOR = { light: '#ecece6', dark: '#071927' } as const;

export const parseTheme = (value: string | undefined): Theme =>
	value === 'light' || value === 'dark' ? value : 'system';

/** Client only. The server reads this back, so the first paint is already the right colour. */
export function saveTheme(theme: Theme) {
	const maxAge = theme === 'system' ? 0 : 60 * 60 * 24 * 365;
	document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${maxAge}; samesite=lax`;
}
