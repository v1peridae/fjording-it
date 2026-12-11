<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import StitchIcon from './StitchIcon.svelte';

	let { value = $bindable(''), placeholder, ...rest }: HTMLInputAttributes = $props();
</script>

<label class="flex h-8 min-w-[120px] items-center gap-2 rounded-full bg-white px-3 py-2 focus-within:outline-2 focus-within:outline-sea">
	<input
		type="search"
		bind:value
		{placeholder}
		aria-label={placeholder}
		autocomplete="off"
		{...rest}
		class="min-w-0 flex-1 bg-transparent text-[16px] leading-none outline-none placeholder:text-pale [&::-webkit-search-cancel-button]:hidden"
	/>
	<StitchIcon name="search" size={15} class="text-coal" />
</label>
