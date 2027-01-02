<script lang="ts">
	import StitchedCard from '#lib/components/StitchedCard.svelte';
	import StitchIcon from '#lib/components/StitchIcon.svelte';
	import { projectColor } from '#lib/colors.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Starter ideas pinned to Joy's mountains, lowest and easiest first.
	const ideas = [
		{ name: 'Personal website', note: 'An ideal first project', x: '6%', y: '46%' },
		{ name: 'Platformer', note: 'For beginners to game development (Godot)', x: '12%', y: '12%' },
		{ name: 'Visual novel', note: 'The storyteller (Python)', x: '64%', y: '14%' },
		{ name: 'Minecraft mod', note: 'For the tinkerer (Java)', x: '78%', y: '34%' }
	];
	// Cards float at slightly different heights and angles, like on the design.
	const tilt = ['md:-rotate-1 md:mt-10', 'md:rotate-1', 'md:-rotate-1 md:mt-16', 'md:rotate-1 md:mt-4'];
</script>

<svelte:head>
	<title>Guides · Fjording</title>
</svelte:head>

{#if !data.open}
<section class="relative z-10 mx-auto flex max-w-[560px] flex-col items-center gap-4 py-10 text-center font-display">
	<img src="/puffin/questioning.webp" alt="" class="w-28" />
	<h1 class="text-[32px] leading-none font-medium italic">Guides are under construction</h1>
	<p class="font-averia text-[16px] leading-snug font-light">
		We're rewriting them right now. Until they're back, ask anything in the Hack Club Slack and we'll help you out.
	</p>
</section>
<img
	src="/guides/mountains.webp"
	alt="Snowy mountains over the fjord"
	width="1440"
	height="437"
	loading="lazy"
	class="-mx-5 block h-auto w-[calc(100%+2.5rem)] max-w-none md:-mx-20 md:w-[calc(100%+10rem)] dark:brightness-[0.8]"
/>
{:else}
<h1 class="sr-only">Guides</h1>
<ul class="relative z-10 grid gap-4 font-display sm:grid-cols-2 xl:grid-cols-4">
	{#each data.guides as guide, i (guide.slug)}
		<li class={tilt[i % tilt.length]}>
			<StitchedCard
				href="/guides/{guide.slug}"
				stitch={guide.stitch}
				color={projectColor(guide.color)}
				class="h-full"
				inner="flex h-full items-start gap-3 p-6!"
			>
				{#if guide.cardImage}
					<img src={guide.cardImage} alt="" class="aspect-square w-20 shrink-0 object-contain" />
				{:else}
					<span class="grid aspect-square w-14 shrink-0 place-items-center rounded-md bg-neutral-100" style:color={projectColor(guide.color)}>
						<StitchIcon name="book" size={30} />
					</span>
				{/if}
				<span class="flex min-w-0 flex-col gap-1">
					<span class="text-[22px] leading-none font-medium italic">{guide.title}</span>
					<span class="font-averia text-[14px] leading-snug font-light">{guide.description}</span>
				</span>
			</StitchedCard>
		</li>
	{/each}
</ul>

<!-- Joy's mountains, with starter project ideas pinned to them. -->
<section aria-labelledby="ideas" class="relative -mx-5 mt-10 md:-mx-20">
	<h2 id="ideas" class="px-5 font-display text-[24px] font-medium md:sr-only md:px-20">Not sure what to build?</h2>
	<ul class="flex flex-col gap-2 px-5 py-3 md:absolute md:inset-0 md:block md:p-0">
		{#each ideas as idea (idea.name)}
			<li class="font-display md:absolute md:max-w-[220px]" style:--x={idea.x} style:--y={idea.y}>
				<a href="/guides/first-project" class="text-[17px] underline decoration-dotted underline-offset-4 md:text-[18px]">{idea.name}</a>
				<span class="block font-averia text-[13px] leading-snug font-light italic">{idea.note}</span>
			</li>
		{/each}
	</ul>
	<img
		src="/guides/mountains.webp"
		alt="Snowy mountains over the fjord"
		width="1440"
		height="437"
		loading="lazy"
		class="block h-auto w-full dark:brightness-[0.8]"
	/>
</section>
{/if}

<style>
	@media (min-width: 51.3125rem) {
		li[style*='--x'] {
			left: var(--x);
			top: var(--y);
		}
	}
</style>
