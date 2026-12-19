import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value?.trim() || undefined;
const withDefault = (fallback: string) => (value: string | undefined) => value?.trim() || fallback;

export const variables = defineEnvVars({
	AIRTABLE_TOKEN: {},
	AIRTABLE_BASE_ID: {},
	AIRTABLE_TABLE: {},

	HACKCLUB_AUTH_CLIENT_ID: {
		schema: optional,
		description:
			'Hack Club Auth OAuth client id. Without it, only the dev login works (and only in dev).'
	},
	HACKCLUB_AUTH_CLIENT_SECRET: {
		schema: optional,
		description: 'Hack Club Auth OAuth client secret'
	},
	HCA_URL: { schema: withDefault('https://auth.hackclub.com') },
	HCA_SCOPES: { schema: withDefault('basic_info address') },

	HACKATIME_URL: { schema: withDefault('https://hackatime.hackclub.com') },
	HACKATIME_API_KEY: {
		schema: optional,
		description: "Hackatime stats API key, sent as a bearer token when reading users' project hours"
	},

	SKIP_LANDING: {
		schema: (value) => value?.trim().toLowerCase() === 'true',
		description:
			'Set to true to replace the sign-up landing page with the app: / goes to /home or a sign-in card'
	},

	DATABASE_PATH: { schema: withDefault('data/fjording.db') },
	UPLOADS_DIR: { schema: withDefault('data/uploads') },

	ADMIN_EMAILS: {
		schema: (value) =>
			(value ?? '')
				.split(',')
				.map((s) => s.trim().toLowerCase())
				.filter(Boolean),
		description: 'Comma-separated emails or Slack IDs of reviewers'
	},

	BETA_TESTERS: {
		schema: (value) =>
			(value ?? '')
				.split(',')
				.map((s) => s.trim().toLowerCase())
				.filter(Boolean),
		description:
			'Comma-separated emails or Slack IDs allowed to sign in. Empty lets anyone in; admins always can'
	},

	YSWS_AIRTABLE_BASE_ID: {
		schema: optional,
		description: 'Base that approved ships are copied into for the Unified YSWS database'
	},
	YSWS_AIRTABLE_TABLE: { schema: withDefault('YSWS Project Submission') }
});
