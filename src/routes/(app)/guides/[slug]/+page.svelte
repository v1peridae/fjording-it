<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const guide = $derived(data.guide);

	let active = $state('');
	let content: HTMLElement;

	// Highlight the section being read in the side list.
	$effect(() => {
		void guide.html;
		const sections = [...content.querySelectorAll('h2[id]')];
		const seen = new IntersectionObserver(
			(entries) => {
				for (const e of entries) if (e.isIntersecting) active = e.target.id;
			},
			{ rootMargin: '0px 0px -70% 0px' }
		);
		sections.forEach((s) => seen.observe(s));
		active = sections[0]?.id ?? '';
		return () => seen.disconnect();
	});
</script>

<svelte:head>
	<title>{guide.title} · Fjording</title>
</svelte:head>

<div class="grid gap-8 md:grid-cols-[200px_1fr] lg:grid-cols-[250px_1fr]">
	<nav aria-label="In this guide" class="hidden md:block">
		<ul class="sticky top-6 flex flex-col gap-3 border-r border-neutral-200 pr-5 text-right font-display text-[15px] leading-tight">
			{#each guide.headings as h (h.id)}
				<li>
					<a href="#{h.id}" class={['hover:underline', active === h.id ? 'font-medium' : 'font-light']} aria-current={active === h.id ? 'location' : undefined}
						>{h.text}</a
					>
				</li>
			{/each}
		</ul>
	</nav>

	<article class="min-w-0">
		<header class="flex items-start justify-between gap-4">
			<div>
				<h1 class="font-display text-[30px] leading-tight font-medium md:text-[36px]">{guide.title}</h1>
				<p class="text-[14px] font-light italic">by {guide.author}</p>
			</div>
			<a href="/guides" aria-label="Back to all guides" title="Back to all guides" class="grid size-11 shrink-0 place-items-center rounded-full hover:bg-neutral-200/60">
				<img src="/icons/x.svg" alt="" width="24" height="24" class="icon-ink" />
			</a>
		</header>
		<div bind:this={content} class="guide mt-4 max-w-[70ch] text-[17px] leading-relaxed font-light">
			{@html guide.html}
		</div>
		{#if data.next}
			<a href="/guides/{data.next.slug}" class="mt-10 inline-block font-display text-[20px] italic underline">Next: {data.next.title} →</a>
		{/if}
	</article>
</div>

<style>
	.guide :global(h2) {
		margin-top: 2rem;
		scroll-margin-top: 1.5rem;
		font-family: var(--font-display);
		font-size: 26px;
		font-weight: 500;
		line-height: 1.2;
	}
	.guide :global(h3) {
		margin-top: 1rem;
		font-weight: 700;
	}
	.guide :global(p) {
		margin-top: 0.75rem;
	}
	.guide :global(ul) {
		margin-top: 0.5rem;
		margin-inline-start: 1.5rem;
		list-style: disc;
	}
	.guide :global(ol) {
		margin-top: 0.5rem;
		margin-inline-start: 1.5rem;
		list-style: decimal;
	}
	.guide :global(li) {
		margin-top: 0.25rem;
	}
	.guide :global(a) {
		text-decoration: underline;
	}
	.guide :global(strong) {
		font-weight: 700;
	}
	.guide :global(em) {
		color: var(--color-brown-400);
	}
</style>
