<script lang="ts">
	import StitchedCard from '#lib/components/StitchedCard.svelte';
	import ProjectCard from '#lib/components/ProjectCard.svelte';
	import StitchIcon from '#lib/components/StitchIcon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const pct = (h: number) => Math.min(100, (h / data.goal) * 100);
	const percent = $derived(Math.floor(pct(data.logged)));
	const headline = $derived(
		data.reviewed >= data.goal
			? "You're coming to Norway! See you on the fjord."
			: data.logged >= data.goal
				? "You've logged enough hours. Ship them so we can review!"
				: `You're ${percent}% of the way to meeting us in Norway!`
	);
	const fmt = (h: number) => (Number.isInteger(h) ? h : h.toFixed(1));
</script>

<svelte:head>
	<title>Fjording</title>
</svelte:head>

{#if data.challenge}
	{@const nc = data.challenge}
	<section aria-labelledby="northern-challenge" class="mb-4 rounded-2xl bg-charcoal p-4 text-white">
		<div class="stitches-aurora flex flex-col gap-5 p-4 md:flex-row md:items-end md:justify-between md:gap-10">
			<div class="max-w-[620px]">
				<h2 id="northern-challenge" class="text-[28px] leading-none font-bold italic md:text-[32px]">{nc.name}</h2>
				<p class="mt-2 text-[18px] leading-snug font-light text-glacier">
					Code for {nc.capHours} hours on any software project and we'll send you a cap. HQ picks the top {nc.winners} projects, and each
					gets ${nc.flightGrant} toward a flight to Norway once you have your ticket.
				</p>
			</div>
			<div class="flex shrink-0 flex-col items-start gap-3 md:items-end">
				<p class="text-[16px] leading-tight text-glacier md:text-right">
					Ends {nc.closesLabel}<br /><b class="font-bold text-white">{nc.left}</b>
				</p>
				<a
					href={nc.url}
					target="_blank"
					rel="noreferrer"
					class="rounded-[15px] bg-glacier px-5 py-2.5 text-[20px] leading-none text-coal transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glacier"
					>Join the challenge</a
				>
			</div>
		</div>
	</section>
{/if}

<StitchedCard inner="flex flex-col gap-2">
	<div
		class="h-5 w-full rounded-full bg-mist p-1"
		role="progressbar"
		aria-label="hours toward Norway"
		aria-valuemin={0}
		aria-valuemax={data.goal}
		aria-valuenow={data.logged}
	>
		<div class="relative h-full w-full">
			<div class="absolute inset-y-0 left-0 rounded-full bg-glacier transition-[width] duration-700" style:width="{pct(data.logged)}%"></div>
			<div class="absolute inset-y-0 left-0 rounded-full bg-sky transition-[width] duration-700" style:width="{pct(data.shipped)}%"></div>
			<div class="absolute inset-y-0 left-0 rounded-full bg-sea transition-[width] duration-700" style:width="{pct(data.reviewed)}%"></div>
		</div>
	</div>
	<div>
		<div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
			<p class="text-[22px] leading-none md:text-[24px]">{headline}</p>
			<p class="text-[20px] leading-none md:text-[24px] lg:whitespace-nowrap">
				<span class="whitespace-nowrap"><span class="me-1 inline-block size-3 rounded-full bg-glacier ring-1 ring-pale"></span>{fmt(data.logged)} hrs <span class="text-[16px]">logged</span></span>
				/ <span class="whitespace-nowrap"><span class="me-1 inline-block size-3 rounded-full bg-sky"></span>{fmt(data.shipped)} hrs <span class="text-[16px]">shipped</span></span>
				/ <span class="whitespace-nowrap"><span class="me-1 inline-block size-3 rounded-full bg-sea"></span>{fmt(data.reviewed)} hrs <span class="text-[16px]">reviewed</span></span>
			</p>
		</div>
		<p class="mt-1 text-[16px] leading-none text-slate italic">{data.tabloid}</p>
	</div>
</StitchedCard>

{#if data.hackatimeError}
	<p class="mt-4 rounded-2xl bg-white px-6 py-4 text-[16px]">
		{data.hackatimeError}
		<a class="underline" href="https://hackatime.hackclub.com" target="_blank" rel="noreferrer">Open Hackatime</a>
	</p>
{/if}

<section class="mt-8">
	<h1 class="text-[32px] leading-none">Projects</h1>
	<div class="mt-2 grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-2">
		{#each data.projects as project (project.id)}
			<ProjectCard {...project} />
		{/each}
		<form method="POST" action="?/create" class="contents">
			<button class="group h-[256px] cursor-pointer text-left">
				<StitchedCard class="h-full opacity-70 transition-opacity group-hover:opacity-100" inner="grid place-items-center">
					<span class="flex flex-col items-center gap-1">
						<StitchIcon name="needle" size={68} class="text-sea" />
						<span class="text-[20px] font-bold italic">
							{data.projects.length ? 'Start another project' : 'Start your first project'}
						</span>
					</span>
				</StitchedCard>
			</button>
		</form>
	</div>
</section>
