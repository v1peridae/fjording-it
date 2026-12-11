<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import StitchIcon from './StitchIcon.svelte';

	type Props = Omit<HTMLInputAttributes, 'type'> & {
		label: string;
		description?: string;
		minus?: boolean;
	};

	let { label, description, minus = false, checked = $bindable(false), ...rest }: Props = $props();
</script>

<label class="grid cursor-pointer grid-cols-[16px_1fr] items-start gap-x-3 text-[16px] leading-none">
	<span class="relative mt-px grid size-4">
		<input
			type="checkbox"
			bind:checked
			{...rest}
			class="peer size-4 cursor-pointer appearance-none rounded border border-charcoal bg-white checked:bg-sea focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea"
		/>
		<span class="pointer-events-none absolute inset-0 hidden place-items-center text-white peer-checked:grid">
			<StitchIcon name={minus ? 'running' : 'cross'} size={minus ? 11 : 9} />
		</span>
	</span>
	<span class="text-coal">{label}</span>
	{#if description}
		<span class="col-start-2 text-stone">{description}</span>
	{/if}
</label>
