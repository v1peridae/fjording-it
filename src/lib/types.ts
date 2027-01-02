export type Address = {
	line_1: string;
	line_2?: string;
	city: string;
	state?: string;
	postal_code?: string;
	country: string;
};

export type User = {
	id: number;
	hca_id: string | null;
	username: string;
	email: string;
	first_name: string;
	last_name: string;
	slack_id: string | null;
	github_username: string | null;
	birthday: string | null;
	verification_status: string | null;
	ysws_eligible: number | null;
	address: string | null;
	is_admin: number;
	swan_skin: string | null;
	swan_open: number;
	visiting_id: number | null;
	created_at: string;
};

export type Project = {
	id: number;
	user_id: number;
	title: string;
	description: string;
	banner: string | null;
	hackatime_projects: string;
	repo_url: string | null;
	demo_url: string | null;
	hardware: number;
	color: string | null;
	created_at: string;
};

export type Stitch = {
	id: number;
	project_id: number;
	kind: 'journal' | 'art';
	title: string;
	body: string;
	hours: number;
	lapse_url: string | null;
	created_at: string;
};

export type ShipStatus = 'pending' | 'approved' | 'changes' | 'rejected';

export type Ship = {
	id: number;
	project_id: number;
	user_id: number;
	status: ShipStatus;
	code_hours: number;
	art_hours: number;
	approved_hours: number | null;
	hackatime_projects: string;
	github_username: string;
	repo_url: string;
	demo_url: string;
	quest: string | null;
	hardware: number;
	first_name: string;
	last_name: string;
	email: string;
	birthday: string;
	address: string;
	feedback: string | null;
	reviewer_id: number | null;
	created_at: string;
	reviewed_at: string | null;
	ysws_synced_at: string | null;
};

export type ShopItem = {
	id: number;
	kind: 'prize' | 'swan';
	category: string | null;
	usd: number | null;
	name: string;
	description: string;
	price: number;
	image: string | null;
	skin: string | null;
	stock: number | null;
	active: number;
	sort: number;
};

export type Swan = { username: string; skin: string | null; me?: boolean };
