<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import ModalCard from '#lib/components/ModalCard.svelte';
	import HackatimeSelect from '#lib/components/HackatimeSelect.svelte';
	import JournalEditor from '#lib/components/JournalEditor.svelte';
	import ArtLogDialog from '#lib/components/ArtLogDialog.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import StitchIcon from '#lib/components/StitchIcon.svelte';
	import { PROJECT_COLORS, projectColor } from '#lib/colors.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let editing = $state(page.url.searchParams.has('new'));
	let editor = $state<ReturnType<typeof JournalEditor>>();
	let artDialog = $state<ReturnType<typeof ArtLogDialog>>();
	let bannerForm = $state<HTMLFormElement>();
	let uploadingBanner = $state(false);
	let wide = $state(false);
	const color = $derived(data.project.color ?? 'green');

	let journalTitle = $state('');
	let journalBody = $state('');
	$effect(() => {
		if (form && 'journal' in form && form.journal) {
			journalTitle = form.title ?? '';
			journalBody = form.body ?? '';
		}
	});

	const select = (node: HTMLInputElement) => {
		node.focus();
		node.select();
	};
</script>

<svelte:head>
	<title>{data.project.title} · Fjording</title>
</svelte:head>

<ModalCard expandable bind:wide>
	{#snippet header({ close })}
		<div class="relative h-[147px] overflow-hidden rounded-t-[18px] border-2 border-neutral-100">
			<img src={data.project.banner ?? '/modal/ocean.webp'} alt="" class="absolute inset-0 size-full object-cover" />
			<div class="relative flex h-full flex-col items-end justify-between p-4 md:p-5">
				{@render close()}
				{#if data.mine}
					<form
						bind:this={bannerForm}
						method="POST"
						action="?/banner"
						enctype="multipart/form-data"
						use:enhance={() => {
							uploadingBanner = true;
							return async ({ update }) => {
								await update();
								uploadingBanner = false;
							};
						}}
					>
						<label
							class="block cursor-pointer rounded-[20px] border-2 border-neutral-1000 bg-neutral-0 px-2.5 py-[5px] text-[20px] leading-[27.5px] opacity-60 transition-opacity focus-within:opacity-95 hover:opacity-95 md:text-[23px]"
						>
							{uploadingBanner ? 'Uploading…' : data.project.banner ? 'Change image' : '+ Add image'}
							<input
								type="file"
								name="banner"
								accept="image/png,image/jpeg,image/gif,image/webp"
								class="sr-only"
								onchange={() => bannerForm?.requestSubmit()}
							/>
						</label>
					</form>
				{/if}
			</div>
			{#if data.mine}
				<form method="POST" action="?/color" use:enhance={() => async ({ update }) => update({ reset: false })} class="absolute top-[18px] left-[18px]">
					<fieldset class="flex h-8 items-center gap-[3px]">
						<legend class="sr-only">Thread colour for this project</legend>
						{#each Object.entries(PROJECT_COLORS) as [key, thread] (key)}
							{@const on = color === key}
							<button
								name="color"
								value={key}
								aria-label="{key} thread"
								aria-pressed={on}
								title="{key} thread"
								class={[
									'cursor-pointer rounded-full border-2 border-snow transition-[width,height] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-snow',
									on ? 'size-8' : 'size-6 hover:scale-110'
								]}
								style:background-color={thread}
							></button>
						{/each}
					</fieldset>
				</form>
			{/if}
		</div>
	{/snippet}

	<div class="flex flex-col gap-[15px] px-5 pt-6 pb-8 md:px-[35px] md:pt-8">
		{#if form && 'banner' in form && form.banner}<p class="text-[16px] text-rust">{form.banner}</p>{/if}

		<div class="flex flex-wrap items-start justify-between gap-x-2.5 gap-y-4 md:flex-nowrap md:items-center">
			{#if editing && data.mine}
				<form
					method="POST"
					action="?/details"
					class="flex w-full max-w-[652px] flex-col gap-2"
					use:enhance={() =>
						async ({ result, update }) => {
							await update({ reset: false });
							if (result.type === 'success') editing = false;
						}}
				>
					<input
						use:select
						name="title"
						value={data.project.title}
						maxlength="60"
						required
						aria-label="Project title"
						class="w-full rounded-[15px] bg-neutral-100 px-3 text-[40px] leading-[55px] font-bold tracking-[-0.04em] md:text-[56px]"
					/>
					<textarea
						name="description"
						maxlength="1000"
						rows="3"
						aria-label="Project description"
						placeholder="What is it? Who is it for? What does it do?"
						class="w-full resize-y rounded-[15px] bg-neutral-100 p-3 text-[20px] leading-5 font-light placeholder:text-neutral-1000/60"
						>{data.project.description}</textarea
					>
					{#if form && 'details' in form && form.details}<p class="text-[15px] text-rust">{form.details}</p>{/if}
					<div class="flex gap-3">
						<button class="cursor-pointer rounded-[15px] bg-wood px-4 py-2 text-[18px] text-snow hover:bg-wood/90">Save</button>
						<button type="button" class="cursor-pointer text-[18px] text-brown-400 underline" onclick={() => (editing = false)}>Cancel</button>
					</div>
				</form>
			{:else}
				<div class="w-full max-w-[652px] min-w-0 break-words">
					<h1 class="text-[44px] leading-[0.95] font-bold tracking-[-0.04em] md:min-h-[62px] md:text-[67px] md:leading-[55px]">
						{data.project.title}
					</h1>
					<p class="text-[20px] leading-5 font-light whitespace-pre-line">
						{data.project.description || (data.mine ? 'Add a description so reviewers know what you built.' : '')}
						{#if data.mine}
							<button
								class="ml-1 inline-grid size-6 cursor-pointer place-items-center rounded align-[-0.2em] text-brown-400 hover:text-neutral-1000"
								aria-label="Edit title and description"
								title="Edit title and description"
								onclick={() => (editing = true)}
							>
								<StitchIcon name="pencil" size={18} />
							</button>
						{/if}
					</p>
					{#if form && 'details' in form && form.details && !editing}<p class="mt-1 text-[15px] text-rust">{form.details}</p>{/if}
				</div>
			{/if}

			{#if data.mine}
				<div class="flex flex-wrap items-center gap-2.5 md:w-[214px] md:shrink-0 md:flex-col md:items-end md:gap-[9px]">
					{#if data.pendingShip}
						<span class="grid h-[51px] place-items-center rounded-[20px] border-2 border-neutral-200 bg-neutral-100 px-5 text-[20px] leading-[27.5px] text-brown-400">In review</span>
					{:else}
						<a
							href="/projects/{data.project.id}/ship"
							class="grid place-items-center rounded-[20px] border-2 border-neutral-200 bg-wood px-5 py-2.5 text-[23px] leading-[27.5px] text-snow shadow-card transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown-400"
							>Ship</a
						>
					{/if}
					<HackatimeSelect linked={data.hackatime.linked} options={data.hackatime.options} error={data.hackatime.error} />
				</div>
			{/if}
		</div>

		<div class="stitch-x stitch-rule w-full" style:--stitch-color={projectColor(color)}></div>

		<div class="grid gap-2.5 sm:grid-cols-2">
			<div class="flex items-center gap-5 rounded-[20px] bg-forest px-6 py-5 text-snow md:px-10">
				<img src="/icons/leaf.svg" alt="" width="48" height="48" class="shrink-0 rotate-90" />
				<div class="min-w-0 leading-none">
					<p class="text-[40px] font-bold italic md:text-[50px]">{data.hours.code} hrs</p>
					<p class="text-[20px] font-light">logged via Hackatime</p>
				</div>
			</div>
			<div class="@container relative flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[20px] bg-water px-6 py-5 text-neutral-1000 md:px-10">
				<img src="/icons/leaf.svg" alt="" width="48" height="48" class="shrink-0 rotate-90" />
				<div class="min-w-0 leading-none">
					<p class="text-[40px] font-bold italic md:text-[50px]">{data.hours.art} hrs</p>
					<p class="text-[20px] font-light">logged via Lapse</p>
				</div>
				{#if data.mine}
					<button
						class="ml-auto cursor-pointer @[320px]:absolute @[320px]:right-3 @[320px]:bottom-3 rounded-[20px] border-2 border-neutral-1000/70 bg-neutral-0/85 px-2.5 py-0.5 text-[16px] leading-6 transition-colors hover:bg-neutral-0"
						onclick={() => artDialog?.show()}>+ Add art log</button
					>
				{/if}
			</div>
		</div>

		{#if data.mine}
			<JournalEditor
				bind:this={editor}
				bind:title={journalTitle}
				bind:body={journalBody}
				unattached={data.hours.unattached}
				error={form && 'journal' in form ? form.journal : undefined}
			/>
		{/if}

		<Timeline items={data.timeline} createdAt={data.createdAt} />

		{#if data.mine && !data.timeline.some((t) => t.kind === 'ship')}
			<form
				method="POST"
				action="?/delete"
				class="self-end"
				use:enhance={({ cancel }) => {
					if (!confirm(`Delete "${data.project.title}" and all its journal entries? This can't be undone.`)) cancel();
				}}
			>
				<button class="cursor-pointer text-[15px] text-brown-400 underline">Delete project</button>
			</form>
		{/if}
	</div>
</ModalCard>

{#if data.mine}
	<ArtLogDialog
		bind:this={artDialog}
		error={form && 'art' in form ? form.art : undefined}
		values={form && 'art' in form ? form : undefined}
	/>
{/if}
