<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	type Props = Omit<HTMLInputAttributes, 'type'> & {
		label: string;
		description?: string;
		minus?: boolean;
	};

	let { label, description, minus = false, checked = $bindable(false), ...rest }: Props = $props();
</script>

<label class="grid cursor-pointer grid-cols-[16px_1fr] items-start gap-x-2 text-[16px] leading-tight">
	<span class="relative mt-0.5 grid size-4">
		<input
			type="checkbox"
			bind:checked
			{...rest}
			class="peer size-4 cursor-pointer appearance-none rounded-[3px] border border-neutral-1000 bg-neutral-0 checked:bg-neutral-1000 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-1000"
		/>
		<img
			src={minus ? '/icons/minus.svg' : '/icons/check.svg'}
			alt=""
			width="16"
			height="16"
			class="pointer-events-none absolute inset-0 hidden peer-checked:block dark:invert"
		/>
	</span>
	<span>{label}</span>
	{#if description}
		<span class="col-start-2 text-[14px] text-brown-400">{description}</span>
	{/if}
</label>
