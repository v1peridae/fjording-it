<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		children: Snippet;
		/** Where the close button (and Escape) go. */
		back?: string;
		backLabel?: string;
		/** Let the person toggle a wider, full-width view. */
		expandable?: boolean;
		wide?: boolean;
		header?: Snippet<[{ close: Snippet }]>;
	};

	let { children, back = '/home', backLabel = 'Back to projects', expandable = false, wide = $bindable(false), header }: Props = $props();
</script>

{#snippet close()}
	<div class="flex items-center gap-2.5">
		{#if expandable}
			<button
				type="button"
				class="grid size-8 cursor-pointer place-items-center rounded-md drop-shadow-[0_1px_2px_rgb(1_22_40/0.6)] focus-visible:outline-2 focus-visible:outline-snow"
				aria-label={wide ? 'Narrow view' : 'Wide view'}
				aria-pressed={wide}
				title={wide ? 'Narrow view' : 'Wide view'}
				onclick={() => (wide = !wide)}
			>
				<img src={wide ? '/icons/minimize.svg' : '/icons/maximize.svg'} alt="" width="24" height="24" />
			</button>
		{/if}
		<a
			href={back}
			class="grid size-8 place-items-center rounded-md drop-shadow-[0_1px_2px_rgb(1_22_40/0.6)] focus-visible:outline-2 focus-visible:outline-snow"
			aria-label={backLabel}
			title={backLabel}
		>
			<img src="/icons/x.svg" alt="" width="32" height="32" />
		</a>
	</div>
{/snippet}

<article
	class={[
		'relative mx-auto overflow-x-clip rounded-[20px] border-2 border-neutral-200 bg-neutral-0 shadow-card transition-[max-width] duration-300',
		wide ? 'max-w-[1280px]' : 'max-w-[948px]'
	]}
>
	{#if header}
		{@render header({ close })}
	{:else}
		<!-- No banner behind the controls here, so the light icons need inverting in light mode. -->
		<div class="flex justify-end p-5 [&_a]:outline-neutral-1000! [&_a]:drop-shadow-none [&_button]:outline-neutral-1000! [&_button]:drop-shadow-none [&_img]:invert dark:[&_img]:invert-0">{@render close()}</div>
	{/if}
	{@render children()}
</article>
