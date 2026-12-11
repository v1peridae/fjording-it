<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children, back = '/home', backLabel = 'back to projects' }: { children: Snippet; back?: string; backLabel?: string } =
		$props();
</script>

<a href={back} class="mx-auto mb-3 block max-w-[948px] text-[18px] text-slate hover:underline">← {backLabel}</a>
<article class="relative mx-auto max-w-[948px] overflow-hidden rounded-[20px] border-2 border-fog bg-white">
	{@render children()}
</article>
