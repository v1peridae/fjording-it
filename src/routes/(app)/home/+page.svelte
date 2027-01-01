<script lang="ts">
	import StitchedCard from '#lib/components/StitchedCard.svelte';
	import ProjectCard from '#lib/components/ProjectCard.svelte';
	import StitchIcon from '#lib/components/StitchIcon.svelte';
	import Welcome from '#lib/components/Welcome.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const pct = (h: number) => Math.min(100, (h / data.goal) * 100);
	// Only approved hours earn the trip, so the percentage follows them (asked for in the beta channel).
	const percent = $derived(Math.floor(pct(data.reviewed)));
	const headline = $derived(
		data.reviewed >= data.goal
			? "You're coming to Norway! See you on the fjord."
			: data.shipped >= data.goal
				? `You're ${percent}% of the way there, and enough hours are waiting for review!`
				: data.logged >= data.goal
					? "You've logged enough hours. Ship them so we can review!"
					: `You're ${percent}% of the way to meeting us in Norway!`
	);
	const fmt = (h: number) => (Number.isInteger(h) ? h : h.toFixed(1));
</script>

<svelte:head>
	<title>Fjording</title>
</svelte:head>

{#if data.welcome}
	<Welcome goal={data.goal} />
{/if}

{#if data.challenge}
	{@const nc = data.challenge}
	<section aria-labelledby="northern-challenge" class="mb-4 rounded-2xl bg-night p-4 text-snow">
		<div class="stitches-aurora flex flex-col gap-5 p-4 md:flex-row md:items-end md:justify-between md:gap-10">
			<div class="max-w-[620px]">
				<h2 id="northern-challenge" class="text-[28px] leading-none font-bold italic md:text-[32px]">{nc.name}</h2>
				<p class="mt-2 text-[18px] leading-snug font-light text-snow/90">
					Code for {nc.capHours} hours on any software project and we'll send you a cap. HQ picks the top {nc.winners} projects, and each
					gets ${nc.flightGrant} toward a flight to Norway once you have your ticket.
				</p>
			</div>
			<div class="flex shrink-0 flex-col items-start gap-3 md:items-end">
				<p class="text-[16px] leading-tight text-snow/90 md:text-right">
					Ends {nc.closesLabel}<br /><b class="font-bold text-snow">{nc.left}</b>
				</p>
				<a
					href={nc.url}
					target="_blank"
					rel="noreferrer"
					class="rounded-[15px] bg-snow/90 px-5 py-2.5 text-[20px] leading-none text-night transition-colors hover:bg-snow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-snow"
					>Join the challenge</a
				>
			</div>
		</div>
	</section>
{/if}

<StitchedCard stitch="k" class="font-display" inner="flex flex-col gap-3">
	<div
		class="h-4 w-full overflow-hidden rounded-full bg-neutral-100"
		role="progressbar"
		aria-label="approved hours toward Norway"
		aria-valuemin={0}
		aria-valuemax={data.goal}
		aria-valuenow={data.reviewed}
		aria-valuetext="{fmt(data.reviewed)} of {data.goal} hours approved, {fmt(data.shipped)} shipped, {fmt(data.logged)} logged"
	>
		<div class="relative h-full w-full">
			<div class="absolute inset-y-0 left-0 rounded-full bg-green-400/35 transition-[width] duration-700" style:width="{pct(data.logged)}%"></div>
			<div class="absolute inset-y-0 left-0 rounded-full bg-green-400/65 transition-[width] duration-700" style:width="{pct(data.shipped)}%"></div>
			<div class="absolute inset-y-0 left-0 rounded-full bg-green-400 transition-[width] duration-700" style:width="{pct(data.reviewed)}%"></div>
		</div>
	</div>
	<div>
		<div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
			<p class="text-[22px] leading-tight md:text-[24px]">{headline}</p>
			<p class="text-[18px] leading-tight md:text-[22px] lg:whitespace-nowrap">
				<span class="whitespace-nowrap"><span class="me-1 inline-block size-3 rounded-full bg-green-400/35"></span>{fmt(data.logged)} hrs <span class="text-[14px]">logged</span></span>
				/ <span class="whitespace-nowrap"><span class="me-1 inline-block size-3 rounded-full bg-green-400/65"></span>{fmt(data.shipped)} hrs <span class="text-[14px]">shipped</span></span>
				/ <span class="whitespace-nowrap"><span class="me-1 inline-block size-3 rounded-full bg-green-400"></span>{fmt(data.reviewed)} hrs <span class="text-[14px]">approved</span></span>
			</p>
		</div>
		<p class="mt-1 text-[14px] leading-snug font-light">{data.tabloid}</p>
	</div>
</StitchedCard>

{#if data.hackatimeError}
	<p class="mt-4 rounded-2xl border-2 border-neutral-200 bg-neutral-0 px-6 py-4 text-[16px] shadow-card">
		{data.hackatimeError}
		<a class="underline" href="https://hackatime.hackclub.com" target="_blank" rel="noreferrer">Open Hackatime</a>
	</p>
{/if}

<section class="mt-8 font-display">
	<div class="flex items-end justify-between gap-4">
		<h1 class="text-[32px] leading-none">Projects</h1>
		<!-- The three birds from the sign-up page, heading for Norway. -->
		<div
			aria-hidden="true"
			class="mr-[6%] aspect-[600/156] w-[clamp(110px,12vw,180px)] bg-neutral-1000/75 mask-[url(/birds-flock.webp)] mask-contain mask-no-repeat motion-safe:animate-[drift-b_9s_ease-in-out_infinite_alternate]"
		></div>
	</div>
	<div class="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-2">
		{#each data.projects as project (project.id)}
			<ProjectCard {...project} />
		{/each}
		<form method="POST" action="?/create" class="contents">
			<button class="group h-[260px] cursor-pointer rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-600">
				<StitchedCard stitch="v" class="h-full opacity-70 transition-opacity group-hover:opacity-100" inner="grid place-items-center">
					<span class="flex flex-col items-center gap-1">
						<StitchIcon name="needle" size={68} class="text-green-600" />
						<span class="text-[20px] font-medium italic">
							{data.projects.length ? 'Start another project' : 'Start your first project'}
						</span>
					</span>
				</StitchedCard>
			</button>
		</form>
	</div>
</section>
