<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import ModalCard from '#lib/components/ModalCard.svelte';
	import HackatimeSelect from '#lib/components/HackatimeSelect.svelte';
	import JournalEditor from '#lib/components/JournalEditor.svelte';
	import ArtLogDialog from '#lib/components/ArtLogDialog.svelte';
	import Timeline from '#lib/components/Timeline.svelte';
	import StitchIcon from '#lib/components/StitchIcon.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let editing = $state(page.url.searchParams.has('new'));
	let editor = $state<ReturnType<typeof JournalEditor>>();
	let artDialog = $state<ReturnType<typeof ArtLogDialog>>();
	let bannerForm = $state<HTMLFormElement>();
	let uploadingBanner = $state(false);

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

<ModalCard>
	<div class="relative h-[148px] border-b-2 border-fog">
		{#if data.project.banner}
			<img src={data.project.banner} alt="" class="size-full object-cover" />
		{:else}
			<div class="size-full bg-[url(/pond/pond.webp)] bg-size-[100.3%_535px] bg-position-[0.02%_-119.66px]"></div>
		{/if}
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
					class="absolute top-4 right-4 cursor-pointer rounded-[20px] border-2 border-charcoal bg-white px-2.5 py-[5px] text-[20px] leading-[27.5px] opacity-50 transition-opacity focus-within:opacity-90 hover:opacity-90 md:right-[21px] md:text-[23px]"
				>
					{uploadingBanner ? 'Uploading…' : data.project.banner ? 'Change image' : 'Add image'}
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

	<div class="flex flex-col gap-[15px] px-5 pt-[29px] pb-8 md:px-[33px]">
		{#if form && 'banner' in form && form.banner}<p class="text-[16px] text-rust">{form.banner}</p>{/if}

		<div class="flex flex-wrap items-center justify-between gap-x-[10px] gap-y-4">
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
						class="w-full rounded-[15px] bg-mist px-3 text-[40px] leading-[55px] font-bold tracking-[-0.04em] md:text-[56px]"
					/>
					<textarea
						name="description"
						maxlength="1000"
						rows="3"
						aria-label="Project description"
						placeholder="What is it? Who is it for? What does it do?"
						class="w-full resize-y rounded-[15px] bg-mist p-3 text-[20px] leading-5 font-light placeholder:text-slate"
						>{data.project.description}</textarea
					>
					{#if form && 'details' in form && form.details}<p class="text-[15px] text-rust">{form.details}</p>{/if}
					<div class="flex gap-3">
						<button class="cursor-pointer rounded-[15px] bg-sea text-white hover:bg-slate px-4 py-2 text-[18px]">Save</button>
						<button type="button" class="cursor-pointer text-[18px] text-slate underline" onclick={() => (editing = false)}>Cancel</button>
					</div>
				</form>
			{:else}
				<div class="w-full max-w-[652px] break-words">
					<h1 class="text-[44px] leading-[0.9] font-bold tracking-[-0.04em] md:min-h-[62px] md:text-[67px] md:leading-[55px]">
						{data.project.title}
					</h1>
					<p class="text-[20px] leading-5 font-light whitespace-pre-line">
						{data.project.description || (data.mine ? 'Add a description so reviewers know what you built.' : '')}
						{#if data.mine}
							<button class="ml-1 cursor-pointer text-[16px] text-slate italic underline" aria-label="Edit title and description" onclick={() => (editing = true)}>
								edit
							</button>
						{/if}
					</p>
				</div>
			{/if}

			{#if data.mine}
				<div class="flex flex-col items-end gap-[9px]">
					{#if data.pendingShip}
						<span class="grid h-[52px] place-items-center rounded-[20px] bg-fog px-6 text-[20px] leading-[27.5px] text-slate">In review</span>
					{:else}
						<a
							href="/projects/{data.project.id}/ship"
							class="grid h-[52px] w-[115px] place-items-center rounded-[20px] bg-sea text-[23px] leading-[27.5px] text-white hover:bg-slate"
							>Ship</a
						>
					{/if}
					<HackatimeSelect linked={data.hackatime.linked} options={data.hackatime.options} error={data.hackatime.error} />
				</div>
			{/if}
		</div>

		<hr class="mx-[11px] h-0.5 border-0 bg-fog" />

		<div class="flex flex-wrap items-start gap-2.5">
			<div class="relative h-[128px] w-[317px] max-w-full overflow-hidden rounded-[20px] bg-glacier/60">
				<p class="absolute top-[18px] left-[29px] text-[50px] leading-normal font-bold italic">{data.hours.code} hrs</p>
				<p class="absolute top-[75px] left-[28px] text-[20px] leading-5 font-light">logged via Hackatime</p>
			</div>

			<div class="relative h-[129px] w-[355px] max-w-full overflow-hidden rounded-[20px] bg-glacier/60">
				{#if data.mine}
					<button
						class="group absolute top-[-4.26px] left-[5.37px] h-[127.28px] w-[123.45px] cursor-pointer"
						aria-label="Add art log"
						onclick={() => artDialog?.show()}
					>
						<img src="/modal/ellipse-dashed.png" alt="" class="absolute top-[18.23px] left-[18.77px] h-[89.83px] w-[86.88px] transition-transform group-hover:rotate-45" />
						<span class="absolute top-[18.23px] left-[18.77px] grid h-[89.83px] w-[86.88px] place-items-center">
							<StitchIcon name="palette" size={40} class="text-pine" />
						</span>
						<svg class="absolute inset-0 size-full overflow-visible" viewBox="0 0 123.45 127.28" aria-hidden="true">
							<path id="art-arc" d="M 7.2 63.1 A 55 55 0 0 0 117.2 63.1" fill="none" />
							<text class="fill-coal text-[11.5px] font-light"><textPath href="#art-arc" startOffset="50%" text-anchor="middle">Add Art Log</textPath></text>
						</svg>
					</button>
				{/if}
				<p class="absolute top-[21px] left-[130px] text-[50px] leading-normal font-bold italic">{data.hours.art} hrs</p>
				<p class="absolute top-[77px] left-[128px] text-[20px] leading-5 font-light">logged via Lapse</p>
			</div>

			{#if data.mine}
				<button class="relative h-[124.5px] w-[120.66px] cursor-pointer transition-transform hover:scale-105" aria-label="Post progress" onclick={() => editor?.focus()}>
					<span class="absolute top-[16.84px] left-[17.37px] grid h-[89.83px] w-[86.88px] place-items-center rounded-[50%] bg-linear-to-br from-slate to-sea text-white">
						<StitchIcon name="pencil" size={42} />
					</span>
					<svg class="absolute inset-0 size-full overflow-visible" viewBox="0 0 120.66 124.5" aria-hidden="true">
						<path id="post-arc" d="M 5.8 61.75 A 55 55 0 0 0 115.8 61.75" fill="none" />
						<text class="fill-coal text-[11.5px] font-light"><textPath href="#post-arc" startOffset="50%" text-anchor="middle">Post progress</textPath></text>
					</svg>
				</button>
			{/if}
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
				<button class="cursor-pointer text-[15px] text-stone underline">Delete project</button>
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
