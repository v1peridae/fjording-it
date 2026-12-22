<script lang="ts">
	import ProjectCard from '#lib/components/ProjectCard.svelte';
	import Waves from '#lib/components/Waves.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Explore · Fjording</title>
</svelte:head>

<h1 class="text-center font-display text-[30px] leading-tight md:text-[36px]">Featured Projects</h1>

<!-- The river: a wave topper, 200px of water, and the topper again upside down. -->
<section aria-label="Shipped projects" class="relative left-1/2 mt-2 -ml-[50vw] h-[448px] w-screen">
	<div class="absolute inset-x-0 top-0 h-[100px]"><Waves direction="right" class="h-full" /></div>
	<div class="absolute inset-x-0 top-[100px] h-[200px] bg-water"></div>
	<div class="absolute inset-x-0 top-[300px] h-[100px] -scale-y-100"><Waves direction="right" class="h-full" /></div>

	{#if data.projects.length}
		<ul
			class="relative flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 pt-[70px] pb-8 [scrollbar-width:thin] md:scroll-px-20 md:px-20"
		>
			{#each data.projects as project (project.id)}
				<li class="w-[min(314px,80vw)] shrink-0 snap-start">
					<ProjectCard
						title={project.title}
						description={project.description}
						banner={project.banner}
						color={project.color}
						hours={project.hours}
						href={project.href ?? undefined}
						target={project.href ? '_blank' : undefined}
					/>
				</li>
			{/each}
		</ul>
	{:else}
		<div class="relative grid h-full place-items-center px-5 text-center font-display">
			<div class="rounded-2xl border-2 border-neutral-200 bg-neutral-0 px-8 py-6 shadow-card">
				<p class="text-[24px] font-medium italic">Nothing has floated by yet.</p>
				<p class="mt-1 text-[16px] font-light">Projects show up here once a reviewer approves their ship.</p>
			</div>
		</div>
	{/if}
</section>

<p class="mt-2 text-center font-display text-[15px] font-light">
	Every project here was shipped by a fjorder and approved by a reviewer. Cards open the project's demo in a new tab.
</p>
