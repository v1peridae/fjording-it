<script lang="ts">
	import type { Snippet } from 'svelte';
	import StitchIcon from './StitchIcon.svelte';
	import type { IconName } from '#lib/stitch-icons.js';

	type Props = {
		label: string;
		/** A word shown under the icon, so it's clear what the button does. */
		caption?: string;
		/** A stitch icon, or `src` for an image icon from /static. */
		icon?: IconName;
		src?: string;
		size?: number;
		align?: 'left' | 'right';
		children: Snippet<[{ close: () => void }]>;
		onopen?: () => void;
	};

	let { label, caption, icon, src, size = 48, align = 'left', children, onopen }: Props = $props();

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

<!-- Each button sits on a rounded square so it reads against busy scenery (asked for in the beta channel). -->
<button
	bind:this={button}
	popovertarget={id}
	aria-label={label}
	title={label}
	class="flex shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl bg-night/45 p-1.5 text-white backdrop-blur-[2px] transition-[transform,background-color] hover:scale-105 hover:bg-night/60 focus-visible:outline-2 focus-visible:outline-snow"
>
	{#if src}
		<img {src} alt="" width={size * 0.75} height={size * 0.75} class="drop-shadow-[0_1px_2px_rgb(1_22_40/0.55)]" />
	{:else if icon}
		<StitchIcon name={icon} size={size * 0.75} class="drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]" />
	{/if}
	{#if caption}<span aria-hidden="true" class="font-averia text-[12px] leading-none">{caption}</span>{/if}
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
