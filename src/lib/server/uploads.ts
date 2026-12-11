import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { UPLOADS_DIR } from '$app/env/private';

const MAX_UPLOAD = 5 * 1024 * 1024;
const UPLOAD_NAME = /^[0-9a-f-]{36}\.(png|jpg|gif|webp)$/;

const TYPES = {
	png: 'image/png',
	jpg: 'image/jpeg',
	gif: 'image/gif',
	webp: 'image/webp'
} as const;

type Ext = keyof typeof TYPES;

function sniff(b: Uint8Array): Ext | null {
	if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
	if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
	if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'gif';
	if (
		b[0] === 0x52 &&
		b[1] === 0x49 &&
		b[2] === 0x46 &&
		b[3] === 0x46 &&
		b[8] === 0x57 &&
		b[9] === 0x45 &&
		b[10] === 0x42 &&
		b[11] === 0x50
	)
		return 'webp';
	return null;
}

export async function saveUpload(file: File) {
	if (file.size === 0) throw new UploadError('that file is empty');
	if (file.size > MAX_UPLOAD) throw new UploadError('images have to be under 5 MB');

	const bytes = new Uint8Array(await file.arrayBuffer());
	const ext = sniff(bytes);
	if (!ext) throw new UploadError('only PNG, JPEG, GIF and WebP images work');

	const name = `${randomUUID()}.${ext}`;
	await mkdir(UPLOADS_DIR, { recursive: true });
	await writeFile(join(UPLOADS_DIR, name), bytes);
	return `/uploads/${name}`;
}

export async function readUpload(name: string) {
	if (!UPLOAD_NAME.test(name)) return null;
	try {
		const bytes = await readFile(join(UPLOADS_DIR, name));
		return { bytes, type: TYPES[name.split('.').pop() as Ext] };
	} catch {
		return null;
	}
}

export class UploadError extends Error {}
