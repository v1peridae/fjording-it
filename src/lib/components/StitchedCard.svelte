<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	type Props = HTMLAttributes<HTMLElement> & {
		children: Snippet;
		href?: string;
		target?: string;
		rel?: string;
		inner?: string;
		/** Which embroidery pattern runs around the edge. */
		stitch?: 'x' | 'v' | 'k';
		/** Thread colour; any CSS colour. Defaults to green-600. */
		color?: string | null;
	};

	let {
		children,
		href,
		class: klass = '',
		inner = '',
		stitch = 'x',
		color = null,
		...rest
	}: Props = $props();

	const pattern = { x: 'stitch-x', v: 'stitch-v', k: 'stitch-k' } as const;
</script>

<svelte:element
	this={href ? 'a' : 'div'}
	{href}
	{...rest}
	class={[
		'block overflow-hidden rounded-2xl border-2 border-neutral-200 bg-neutral-0 p-4 shadow-card',
		href &&
			'transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-600',
		klass
	]}
>
	<div class={['stitched h-full p-8', pattern[stitch], inner]} style:--stitch-color={color}>
		{@render children()}
	</div>
</svelte:element>
