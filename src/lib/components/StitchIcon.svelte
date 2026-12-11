<script lang="ts">
	import type { ClassValue } from 'svelte/elements';
	import { ICONS, type IconName } from '#lib/stitch-icons.js';

	type Props = {
		name: IconName;
		size?: number;
		em?: number;
		class?: ClassValue;
	};

	let { name, size = 24, em, class: klass = '' }: Props = $props();

	const icon = $derived(ICONS[name]);
	const long = $derived(Math.max(icon.w, icon.h));
	const cell = $derived((em ? em * 16 : size) / long);
	const weight = $derived(Math.min(0.42, Math.max(0.24, 1.2 / cell)));
	const width = $derived(em ? `${n(em * (icon.w / long))}em` : n(size * (icon.w / long)));
	const height = $derived(em ? `${n(em * (icon.h / long))}em` : n(size * (icon.h / long)));

	function n(v: number) {
		return +v.toFixed(3);
	}
</script>

<svg
	{width}
	{height}
	viewBox="0 0 {icon.w} {icon.h}"
	fill="none"
	stroke="currentColor"
	stroke-width={weight}
	stroke-linecap="round"
	aria-hidden="true"
	class={['inline-block shrink-0', klass]}
>
	{#if icon.light}<path d={icon.light} opacity="0.45" />{/if}
	{#if icon.dark}<path d={icon.dark} />{/if}
</svg>
