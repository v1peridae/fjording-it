<script lang="ts">
	/**
	 * The water topper: four sinusoidal layers that loop sideways at different
	 * speeds and bob up and down. Sizes are design pixels times --u (1px unless
	 * the parent scales it), so the same topper works for the pond and the river.
	 * Each layer's SVG is only a mask, so the colour is always the water token.
	 */
	let { direction = 'left', class: klass = '' }: { direction?: 'left' | 'right'; class?: string } = $props();

	const LAYERS = [
		{ name: 'mist', top: 18, period: 720, duration: 40, bob: 6, bobFor: 7 },
		{ name: 'swell', top: 34, period: 576, duration: 28, bob: -5, bobFor: 6 },
		{ name: 'current', top: 49, period: 480, duration: 19, bob: 5, bobFor: 5 },
		{ name: 'deep', top: 75, period: 360, duration: 12, bob: -4, bobFor: 4.5 }
	];
</script>

<div aria-hidden="true" class="pointer-events-none relative overflow-x-clip {klass}">
	{#each LAYERS as layer (layer.name)}
		<div
			class="absolute inset-x-0 motion-safe:animate-[wave-bob_var(--bob-for)_ease-in-out_infinite_alternate]"
			style:top="calc({layer.top} * var(--u, 1px))"
			style:--bob="calc({layer.bob} * var(--u, 1px))"
			style:--bob-for="{layer.bobFor}s"
		>
			<div
				class={[
					'h-[calc(77*var(--u,1px))] w-[calc(100%+var(--period))] bg-water mask-repeat-x motion-safe:animate-[wave-x_var(--loop)_linear_infinite]',
					direction === 'right' && '[animation-direction:reverse]'
				]}
				style:mask-image="url(/pond/waves/{layer.name}.svg)"
				style:mask-size="calc(2880 * var(--u, 1px)) 100%"
				style:--period="calc({layer.period} * var(--u, 1px))"
				style:--loop="{layer.duration}s"
			></div>
		</div>
	{/each}
</div>
