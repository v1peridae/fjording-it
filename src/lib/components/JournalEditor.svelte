<script lang="ts">
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';
	import { renderMarkdown } from '#lib/markdown.js';
	import StitchIcon from './StitchIcon.svelte';

	type Props = {
		unattached: number;
		error?: string;
		title?: string;
		body?: string;
	};
	let { unattached, error, title = $bindable(''), body = $bindable('') }: Props = $props();

	const TABS = ['write', 'preview'] as const;
	let open = $state(true);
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
		{ label: '•', title: 'Bulleted list', run: () => prefix('- ') },
		{ label: '1.', title: 'Numbered list', run: () => prefix('1. ') },
		{ label: '|', title: '', run: () => {} },
		{ label: '</>', title: 'Code', run: () => (area && body.slice(area.selectionStart, area.selectionEnd).includes('\n') ? wrap('```\n', '\n```', 'code') : wrap('`', '`', 'code')) },
		{ label: 'link', title: 'Link', run: () => wrap('[', '](https://)', 'link text') }
	];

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
	<div class="flex items-start justify-between text-[29px] tracking-[-1.16px]">
		<h2 class="font-bold">Journal Entry</h2>
		<button
			class="mt-3 cursor-pointer px-1 text-coal/50 transition-transform"
			class:rotate-180={!open}
			aria-expanded={open}
			aria-controls="journal-body"
			aria-label={open ? 'Hide the journal editor' : 'Show the journal editor'}
			onclick={() => (open = !open)}><StitchIcon name="chevron" size={18} /></button
		>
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

			<div class="rounded-[15px] bg-fog p-3 text-[16px] leading-5 text-slate">
				<p>Guidelines:</p>
				<ul class="ms-6 list-disc font-light">
					<li>What did you make since your last entry?</li>
					<li>What got in your way, and how did you get past it?</li>
					<li>Paste a screenshot or two so we can see it</li>
					<li>A few honest sentences beats an essay</li>
				</ul>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				<input
					bind:this={titleInput}
					bind:value={title}
					name="title"
					required
					maxlength="100"
					placeholder="Journal entry title"
					class="w-full rounded-[15px] bg-mist p-3 text-[20px] leading-5 font-light placeholder:text-coal md:w-[687px]"
				/>
				<p class="text-[20px] leading-5 font-light italic">{unattached} hours attached</p>
			</div>

			{#if tab === 'write'}
				<div class="flex flex-wrap items-center gap-2.5 rounded-[15px] bg-charcoal p-3 text-[18px] leading-5 font-light text-mist" role="toolbar" aria-label="Formatting">
					{#each tools as tool, i (i)}
						{#if tool.label === '|'}
							<span aria-hidden="true">|</span>
						{:else}
							<button type="button" title={tool.title} aria-label={tool.title} class={['cursor-pointer hover:text-white', tool.class]} onclick={tool.run}
								>{tool.label}</button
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
					placeholder="Write your journal entry in markdown, pasting images directly."
					class="min-h-[160px] w-full resize-y rounded-[15px] bg-mist p-3 text-[16px] leading-5 font-light placeholder:text-coal placeholder:italic field-sizing-content"
				></textarea>
			{:else}
				<input type="hidden" name="body" value={body} />
				<div class="prose-stitch min-h-[160px] rounded-[15px] bg-mist p-3">
					{#if body.trim()}
						{@html renderMarkdown(body)}
					{:else}
						<p class="italic text-slate">Nothing to preview yet.</p>
					{/if}
				</div>
			{/if}

			{#if uploading}<p class="text-[14px] text-slate">Uploading image…</p>{/if}
			{#if uploadError || error}<p class="text-[15px] text-rust">{uploadError || error}</p>{/if}

			<button
				disabled={sending || uploading > 0}
				class="self-start cursor-pointer rounded-[15px] bg-sea text-white hover:bg-slate p-3 text-[20px] leading-5 font-light disabled:cursor-wait disabled:opacity-60"
				>Post Blot</button
			>
		</form>
	{/if}
</section>
