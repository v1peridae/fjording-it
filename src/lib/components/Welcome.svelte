<script lang="ts">
	import { enhance } from '$app/forms';
	import StitchedCard from './StitchedCard.svelte';
	import StitchIcon from './StitchIcon.svelte';
	import type { IconName } from '#lib/stitch-icons.js';

	let { goal }: { goal: number } = $props();

	// A short tour for someone's first visit (asked for in the beta channel).
	const steps: { icon: IconName; title: string; body: string }[] = $derived([
		{ icon: 'needle', title: 'Start a project', body: 'Press the big needle below, then give it a name, a banner and a short description.' },
		{ icon: 'calendar', title: 'Log your time', body: 'Link your Hackatime projects for code, or add Lapse timelapses for art.' },
		{ icon: 'pencil', title: 'Write stitches', body: 'Journal as you go, with screenshots. Reviewers read them to see where your hours went.' },
		{ icon: 'boat', title: 'Ship it', body: `Send it for review. ${goal} approved hours earns your place in Norway.` }
	]);

	let step = $state(0);
	let closed = $state(false);
</script>

{#if !closed}
	<section aria-labelledby="welcome" class="mb-4">
		<StitchedCard stitch="v" inner="flex flex-col gap-4 p-6! md:p-8!">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2 id="welcome" class="font-display text-[26px] leading-tight font-medium italic md:text-[30px]">Welcome to Fjording!</h2>
				<p class="text-[14px] font-light" aria-live="polite">Step {step + 1} of {steps.length}</p>
			</div>
			<ol class="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
				{#each steps as s, i (s.title)}
					<li
						class={[
							'flex gap-3 rounded-xl border-2 p-3 transition-colors',
							i === step ? 'border-green-600 bg-neutral-100' : 'border-transparent opacity-70'
						]}
						aria-current={i === step ? 'step' : undefined}
					>
						<span class="grid size-10 shrink-0 place-items-center rounded-lg bg-neutral-100 text-green-600"><StitchIcon name={s.icon} size={24} /></span>
						<span>
							<span class="block font-display text-[18px] leading-tight font-medium">{i + 1}. {s.title}</span>
							<span class="block text-[14px] leading-snug font-light">{s.body}</span>
						</span>
					</li>
				{/each}
			</ol>
			<form
				method="POST"
				action="?/welcomed"
				class="flex flex-wrap items-center justify-end gap-3"
				use:enhance={() => {
					closed = true;
					return async () => {};
				}}
			>
				<a href="/guides" class="me-auto text-[15px] underline">Read the guides</a>
				<button class="cursor-pointer px-2 text-[16px] text-brown-400 underline">Skip the tour</button>
				{#if step < steps.length - 1}
					<button
						type="button"
						class="cursor-pointer rounded-[15px] border-2 border-neutral-200 bg-wood px-5 py-2 text-[18px] leading-5 text-snow shadow-card"
						onclick={() => step++}>Next</button
					>
				{:else}
					<button class="cursor-pointer rounded-[15px] border-2 border-neutral-200 bg-forest px-5 py-2 text-[18px] leading-5 text-snow shadow-card"
						>Let's go</button
					>
				{/if}
			</form>
		</StitchedCard>
	</section>
{/if}
