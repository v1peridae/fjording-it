<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	type Props = {
		/** pixel: Joy's rounded pixel wordmark with its water line. stitch: the cross-stitched one on the landing page. */
		variant?: 'pixel' | 'stitch';
		class?: ClassValue;
	};
	let { variant = 'pixel', class: klass = '' }: Props = $props();

	// Joy's art is drawn in one colour, so it's used as a mask and takes the text colour. That keeps it right in dark mode.
	const art = {
		pixel: { src: '/brand/wordmark.webp', ratio: '1328/368' },
		stitch: { src: '/brand/wordmark-stitch.webp', ratio: '1428/312' }
	};
	const a = $derived(art[variant]);
</script>

<span
	role="img"
	aria-label="Fjording"
	class={['block bg-current mask-contain mask-center mask-no-repeat', klass]}
	style:aspect-ratio={a.ratio}
	style:mask-image="url({a.src})"
	style:-webkit-mask-image="url({a.src})"
></span>
