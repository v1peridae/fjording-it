<script lang="ts">
	import type { Snippet } from 'svelte';
	import StitchIcon from './StitchIcon.svelte';
	import type { IconName } from '#lib/stitch-icons.js';

	type Props = {
		label: string;
		/** A stitch icon, or `src` for an image icon from /static. */
		icon?: IconName;
		src?: string;
		size?: number;
		align?: 'left' | 'right';
		children: Snippet<[{ close: () => void }]>;
		onopen?: () => void;
	};

	let { label, icon, src, size = 48, align = 'left', children, onopen }: Props = $props();

	const id = $props.id();
	let button: HTMLButtonElement;
	let panel: HTMLDivElement;
	let open = $state(false);

	function place() {
		const r = button.getBoundingClientRect();
		panel.style.bottom = `${Math.max(8, innerHeight - r.top + 12)}px`;
		panel.style.maxHeight = `${Math.max(240, r.top - 20)}px`;
		if (align === 'left') {
			panel.style.left = `${Math.max(8, r.left)}px`;
			panel.style.right = 'auto';
		} else {
			panel.style.right = `${Math.max(8, innerWidth - r.right)}px`;
			panel.style.left = 'auto';
		}
	}

	const close = () => panel.hidePopover();
</script>

<svelte:window onscroll={() => open && place()} onresize={() => open && place()} />

<button
	bind:this={button}
	popovertarget={id}
	aria-label={label}
	title={label}
	class="grid shrink-0 cursor-pointer place-items-center rounded-lg text-white transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-snow"
	style:width="{size}px"
	style:height="{size}px"
>
	{#if src}
		<img {src} alt="" width={size} height={size} class="drop-shadow-[0_1px_2px_rgb(1_22_40/0.55)]" />
	{:else if icon}
		<StitchIcon name={icon} {size} class="drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]" />
	{/if}
</button>

<div
	bind:this={panel}
	{id}
	popover="auto"
	class="fixed inset-auto m-0 overflow-y-auto bg-transparent p-0 text-neutral-1000"
	ontoggle={(e) => {
		open = e.newState === 'open';
		if (open) {
			place();
			onopen?.();
		}
	}}
>
	{@render children({ close })}
</div>
