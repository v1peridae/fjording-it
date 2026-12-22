<script lang="ts">
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';
	import { renderMarkdown } from '#lib/markdown.js';

	type Props = {
		unattached: number;
		error?: string;
		title?: string;
		body?: string;
	};
	let { unattached, error, title = $bindable(''), body = $bindable('') }: Props = $props();

	const TABS = ['write', 'preview'] as const;
	let open = $state(true);
	let guidelinesOpen = $state(true);
	let tab = $state<(typeof TABS)[number]>('write');
	let area = $state<HTMLTextAreaElement>();
	let titleInput = $state<HTMLInputElement>();
	let sending = $state(false);
	let uploading = $state(0);
	let uploadError = $state('');

	export async function focus() {
		open = true;
		tab = 'write';
		await tick();
		titleInput?.focus();
		titleInput?.scrollIntoView({ behavior: 'smooth', block: 'center' });
	}

	async function edit(fn: (sel: string, start: number, end: number) => { text: string; select?: [number, number] }) {
		if (!area) return;
		const { selectionStart: start, selectionEnd: end } = area;
		const { text, select } = fn(body.slice(start, end), start, end);
		body = body.slice(0, start) + text + body.slice(end);
		await tick();
		area.focus();
		const [a, b] = select ?? [start + text.length, start + text.length];
		area.setSelectionRange(a, b);
	}

	const wrap = (before: string, after = before, fallback = 'text') =>
		edit((sel, start) => {
			const inner = sel || fallback;
			return { text: before + inner + after, select: [start + before.length, start + before.length + inner.length] };
		});

	const prefix = (mark: string) =>
		edit((sel, start) => {
			const atLineStart = start === 0 || body[start - 1] === '\n';
			const lines = (sel || 'text').split('\n').map((l, i) => (mark === '1. ' ? `${i + 1}. ` : mark) + l);
			return { text: (atLineStart ? '' : '\n') + lines.join('\n') };
		});

	const tools: { label: string; title: string; run: () => void; class?: string }[] = [
		{ label: 'B', title: 'Bold', run: () => wrap('**'), class: 'font-normal' },
		{ label: 'I', title: 'Italic', run: () => wrap('_'), class: 'italic' },
		{ label: 'U', title: 'Underline', run: () => wrap('++'), class: 'underline' },
		{ label: '|', title: '', run: () => {} },
		{ label: 'H1', title: 'Big heading', run: () => prefix('# ') },
		{ label: 'H2', title: 'Heading', run: () => prefix('## ') },
		{ label: 'H3', title: 'Small heading', run: () => prefix('### ') },
		{ label: '|', title: '', run: () => {} },
		{ label: '☰', title: 'Bulleted list', run: () => prefix('- ') },
		{ label: '⁝', title: 'Numbered list', run: () => prefix('1. ') },
		{ label: '|', title: '', run: () => {} },
		{ label: '</>', title: 'Code', run: () => (area && body.slice(area.selectionStart, area.selectionEnd).includes('\n') ? wrap('```\n', '\n```', 'code') : wrap('`', '`', 'code')) },
		{ label: '🔗', title: 'Link', run: () => wrap('[', '](https://)', 'link text') }
	];

	const LIST_ITEM = /^(\s*)([-*+]|(\d+)([.)]))(\s+)(\[[ xX]\]\s+)?/;

	async function setBody(next: string, caret: number) {
		body = next;
		await tick();
		area?.setSelectionRange(caret, caret);
	}

	/** Keep lists going: Enter adds the next bullet, Enter on an empty one ends the list, Tab nests. */
	function onkeydown(e: KeyboardEvent) {
		if (!area || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
		const { selectionStart: start, selectionEnd: end } = area;
		const lineStart = body.lastIndexOf('\n', start - 1) + 1;
		const nextBreak = body.indexOf('\n', start);
		const lineEnd = nextBreak === -1 ? body.length : nextBreak;
		const m = LIST_ITEM.exec(body.slice(lineStart, lineEnd));
		if (!m) return;

		if (e.key === 'Enter' && !e.shiftKey && start === end) {
			e.preventDefault();
			if (lineEnd - lineStart === m[0].length) {
				// Empty item: drop the marker and leave the list.
				setBody(body.slice(0, lineStart) + body.slice(lineEnd), lineStart);
				return;
			}
			const marker = m[3] ? `${Number(m[3]) + 1}${m[4]}` : m[2];
			const insert = '\n' + m[1] + marker + m[5] + (m[6] ? '[ ] ' : '');
			setBody(body.slice(0, start) + insert + body.slice(end), start + insert.length);
		} else if (e.key === 'Tab' && !body.slice(start, end).includes('\n')) {
			e.preventDefault();
			const step = m[2].length + m[5].length;
			if (e.shiftKey) {
				const remove = Math.min(m[1].length, step);
				if (!remove) return;
				setBody(body.slice(0, lineStart) + body.slice(lineStart + remove), Math.max(lineStart, start - remove));
			} else {
				// A nested numbered list starts again at 1.
				const restart = m[3] ? `1${m[4]}` : m[2];
				const markerAt = lineStart + m[1].length;
				const shift = step + restart.length - m[2].length;
				setBody(
					body.slice(0, lineStart) + ' '.repeat(step) + m[1] + restart + body.slice(markerAt + m[2].length),
					start + shift
				);
			}
		}
	}

	async function upload(file: File) {
		uploading++;
		uploadError = '';
		const marker = `![uploading ${file.name || 'image'}…]()`;
		await edit(() => ({ text: marker }));
		try {
			const form = new FormData();
			form.set('file', file);
			const res = await fetch('/api/upload', { method: 'POST', body: form });
			const out = await res.json();
			if (!res.ok) throw new Error(out?.message ?? 'upload failed');
			body = body.replace(marker, `![${file.name.replace(/[[\]]/g, '') || 'image'}](${out.url})`);
		} catch (err) {
			body = body.replace(marker, '');
			uploadError = err instanceof Error ? err.message : 'upload failed';
		} finally {
			uploading--;
		}
	}

	function onpaste(e: ClipboardEvent) {
		const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
		if (!files.length) return;
		e.preventDefault();
		files.forEach(upload);
	}

	function ondrop(e: DragEvent) {
		const files = [...(e.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith('image/'));
		if (!files.length) return;
		e.preventDefault();
		files.forEach(upload);
	}
</script>

<section id="journal" class="flex flex-col gap-2.5">
	<div class="flex items-start justify-between">
		<h2 class="text-[29px] leading-normal font-bold tracking-[-0.04em]">Journal Entry</h2>
		<button
			class="mt-1.5 grid size-8 cursor-pointer place-items-center rounded-md focus-visible:outline-2 focus-visible:outline-neutral-1000"
			aria-expanded={open}
			aria-controls="journal-body"
			aria-label={open ? 'Hide the journal editor' : 'Show the journal editor'}
			onclick={() => (open = !open)}
		>
			<img src="/icons/chevron-down.svg" alt="" width="32" height="32" class={['icon-ink transition-transform', !open && '-rotate-90']} />
		</button>
	</div>

	{#if open}
		<form
			id="journal-body"
			method="POST"
			action="?/journal"
			class="flex flex-col gap-2.5"
			use:enhance={() => {
				sending = true;
				return async ({ result, update }) => {
					await update({ reset: false });
					if (result.type === 'success') {
						title = '';
						body = '';
						tab = 'write';
					}
					sending = false;
				};
			}}
		>
			<div class="flex gap-2.5 text-[18px] leading-5" role="tablist">
				{#each TABS as t (t)}
					<button
						type="button"
						role="tab"
						aria-selected={tab === t}
						class={['cursor-pointer capitalize', tab === t ? 'font-normal underline' : 'font-light']}
						onclick={() => (tab = t)}>{t}</button
					>
				{/each}
			</div>

			<!-- Ink on lime (moss at night): the design's white-on-lime only reaches about 2.9:1. -->
			<div class="flex items-start gap-2.5 rounded-[15px] bg-note p-3 text-[16px] leading-5 text-neutral-1000">
				<div id="journal-guidelines" class="min-w-0 flex-1">
					<p class={[!guidelinesOpen && 'line-clamp-1']}>
						<b class="font-bold">Guidelines</b>: a good entry tells reviewers what changed and how you got there.
					</p>
					{#if guidelinesOpen}
						<ul class="ms-6 list-disc font-light">
							<li>What did you make since your last entry?</li>
							<li>What got in your way, and how did you get past it?</li>
							<li>Paste a screenshot or two so we can see it.</li>
							<li>A few honest sentences beats an essay.</li>
							<li>Your project will be seen by the community, so keep it kind and don't share private details.</li>
						</ul>
					{/if}
				</div>
				<button
					type="button"
					class="grid size-5 shrink-0 cursor-pointer place-items-center rounded focus-visible:outline-2 focus-visible:outline-neutral-1000"
					aria-expanded={guidelinesOpen}
					aria-controls="journal-guidelines"
					aria-label={guidelinesOpen ? 'Collapse guidelines' : 'Expand guidelines'}
					onclick={() => (guidelinesOpen = !guidelinesOpen)}
				>
					<img src="/icons/chevron-down.svg" alt="" width="20" height="20" class={['icon-ink transition-transform', guidelinesOpen && 'rotate-180']} />
				</button>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				<input
					bind:this={titleInput}
					bind:value={title}
					name="title"
					required
					maxlength="100"
					placeholder="Journal entry title"
					class="w-full rounded-[15px] bg-neutral-100 p-3 text-[20px] leading-5 font-light placeholder:text-neutral-1000/60 md:flex-1"
				/>
				<p class="text-[20px] leading-5 font-light italic">{unattached} hours attached</p>
			</div>

			{#if tab === 'write'}
				<div
					class="flex flex-wrap items-center gap-2.5 rounded-[15px] bg-night p-3 text-[18px] leading-5 font-light text-snow/90"
					role="toolbar"
					aria-label="Formatting"
				>
					{#each tools as tool, i (i)}
						{#if tool.label === '|'}
							<span aria-hidden="true">|</span>
						{:else}
							<button
								type="button"
								title={tool.title}
								aria-label={tool.title}
								class={['cursor-pointer hover:text-snow', tool.class]}
								onclick={tool.run}>{tool.label}</button
							>
						{/if}
					{/each}
				</div>
				<textarea
					bind:this={area}
					bind:value={body}
					name="body"
					required
					minlength="20"
					maxlength="10000"
					{onpaste}
					{ondrop}
					{onkeydown}
					placeholder="Write your journal entry in markdown, pasting images directly or dragging and dropping."
					class="min-h-[160px] w-full resize-y rounded-[15px] bg-neutral-100 p-3 text-[16px] leading-5 font-light field-sizing-content placeholder:text-neutral-1000/60 placeholder:italic"
				></textarea>
			{:else}
				<input type="hidden" name="body" value={body} />
				<div class="prose-stitch min-h-[160px] rounded-[15px] bg-neutral-100 p-3">
					{#if body.trim()}
						{@html renderMarkdown(body)}
					{:else}
						<p class="text-brown-400 italic">Nothing to preview yet.</p>
					{/if}
				</div>
			{/if}

			{#if uploading}<p class="text-[14px] text-brown-400">Uploading image…</p>{/if}
			{#if uploadError || error}<p class="text-[15px] text-rust">{uploadError || error}</p>{/if}

			<button
				disabled={sending || uploading > 0}
				class="cursor-pointer self-start rounded-[15px] bg-wood p-3 text-[20px] leading-5 font-light text-snow transition-colors hover:bg-wood/90 disabled:cursor-wait disabled:opacity-60"
				>Post Blot</button
			>
		</form>
	{/if}
</section>
