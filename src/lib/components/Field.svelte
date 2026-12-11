<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import type { Snippet } from 'svelte';

	type Props = HTMLInputAttributes & { label: string; hint?: string; after?: Snippet; inputClass?: string };
	let { label, hint, after, inputClass = '', value = $bindable(), class: klass = '', ...rest }: Props = $props();
</script>

<label class={['flex flex-col gap-[5px] text-[17px] leading-none font-light', klass]}>
	<span>{label}</span>
	<span class="flex overflow-hidden rounded-[15px] border border-charcoal bg-white focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-sea">
		<input
			bind:value
			{...rest}
			class={['min-w-0 flex-1 bg-transparent px-[15px] py-[10px] text-[17px] leading-none outline-none placeholder:text-coal/50', inputClass]}
		/>
		{@render after?.()}
	</span>
	{#if hint}<span class="text-[14px] text-stone">{hint}</span>{/if}
</label>
