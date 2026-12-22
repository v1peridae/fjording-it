<script lang="ts">
	import { enhance } from '$app/forms';
	import Checkbox from './Checkbox.svelte';
	
	type Option = { name: string; hours: number; takenBy: string | null };
	let { linked, options, error }: { linked: string[]; options: Option[]; error?: string } = $props();

	let open = $state(false);
	let root: HTMLDivElement;

	const label = $derived(
		linked.length === 0 ? 'Pick projects' : linked.length === 1 ? linked[0] : `${linked.length} projects`
	);
	const all = $derived([
		...options,
		...linked.filter((n) => !options.some((o) => o.name === n)).map((name) => ({ name, hours: 0, takenBy: null }))
	]);
</script>

<svelte:window onclick={(e) => open && !root.contains(e.target as Node) && (open = false)} />

<div bind:this={root} class="relative w-[214px]">
	<button
		type="button"
		class="flex h-[43px] w-full cursor-pointer items-center rounded-[20px] border-2 border-neutral-200 bg-neutral-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brown-400"
		aria-expanded={open}
		aria-haspopup="true"
		aria-label="Hackatime projects: {label}"
		onclick={() => (open = !open)}
	>
		<span class={['min-w-0 flex-1 truncate px-[15px] text-center text-[17px] font-light', !linked.length && 'text-brown-400 italic']}>
			{label}
		</span>
		<span class="relative -my-0.5 -mr-0.5 grid h-[43px] w-[44px] shrink-0 place-items-center">
			<img src="/icons/dropdown-cap.svg" alt="" width="44" height="43" class="absolute inset-0" />
			<img
				src="/icons/dropdown-chevron.svg"
				alt=""
				width="24"
				height="26"
				class={['relative transition-transform', open && 'rotate-180']}
			/>
		</span>
	</button>

	{#if open}
		<form
			method="POST"
			action="?/hackatime"
			class="absolute top-[calc(100%+8px)] left-0 z-20 flex w-[min(300px,calc(100vw-40px))] flex-col gap-3 rounded-xl border-2 border-neutral-200 bg-neutral-100 px-4 py-4 shadow-card md:right-0 md:left-auto"
			use:enhance={() =>
				async ({ update }) => {
					await update({ reset: false });
					open = false;
				}}
		>
			<div>
				<p class="wavy text-[18px] leading-[1.4] font-bold">Hackatime projects</p>
				<p class="mt-1 text-[14px] leading-tight text-brown-400">Tick every one that's part of this project. Their hours add up.</p>
			</div>
			{#if error}<p class="text-[14px] text-rust">{error}</p>{/if}
			<div class="flex max-h-64 flex-col gap-2 overflow-y-auto rounded-lg bg-neutral-0 p-3">
				{#each all as option (option.name)}
					<Checkbox
						name="names"
						value={option.name}
						checked={linked.includes(option.name)}
						disabled={!!option.takenBy}
						label={option.name}
						description={option.takenBy ? `linked to ${option.takenBy}` : `${option.hours} hrs`}
					/>
				{:else}
					<p class="text-[15px] text-brown-400 italic">No Hackatime projects since the program started yet.</p>
				{/each}
			</div>
			<p class="text-[13px] leading-tight text-brown-400">A Hackatime project can only count toward one of your projects.</p>
			<button class="cursor-pointer rounded-lg bg-neutral-1000 p-2 text-[16px] text-neutral-0 hover:bg-neutral-1000/85">Save</button>
		</form>
	{/if}
</div>
