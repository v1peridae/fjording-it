<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	type Props = HTMLAttributes<HTMLElement> & {
		children: Snippet;
		href?: string;
		inner?: string;
	};

	let { children, href, class: klass = '', inner = '', ...rest }: Props = $props();
</script>

<svelte:element
	this={href ? 'a' : 'div'}
	{href}
	{...rest}
	class={[
		'block overflow-hidden rounded-2xl bg-white p-4',
		href &&
			'transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sea',
		klass
	]}
>
	<div class={['stitches h-full p-4', inner]}>
		{@render children()}
	</div>
</svelte:element>
