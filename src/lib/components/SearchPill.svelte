<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	let { value = $bindable(''), placeholder, ...rest }: HTMLInputAttributes = $props();
</script>

<label
	class="flex h-8 min-w-[120px] items-center gap-2 rounded-full bg-neutral-0 px-3 py-2 focus-within:outline-2 focus-within:outline-neutral-1000"
>
	<input
		type="search"
		bind:value
		{placeholder}
		aria-label={placeholder}
		autocomplete="off"
		{...rest}
		class="min-w-0 flex-1 bg-transparent text-[15px] leading-none outline-none placeholder:text-brown-400 [&::-webkit-search-cancel-button]:hidden"
	/>
	<img src="/icons/search.svg" alt="" width="16" height="16" class="icon-ink shrink-0" />
</label>
