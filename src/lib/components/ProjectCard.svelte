<script lang="ts">
	import StitchedCard from './StitchedCard.svelte';

	type Props = { id: number; title: string; description: string; banner: string | null; hours: number };
	let { id, title, description, banner, hours }: Props = $props();
</script>

<StitchedCard href="/projects/{id}" class="h-[256px]" inner="flex flex-col gap-2.5 overflow-hidden">
	<div class="h-[72px] w-full shrink-0 overflow-hidden bg-linear-to-b from-sky via-glacier to-pale">
		{#if banner}
			<img src={banner} alt="" class="size-full object-cover" loading="lazy" />
		{/if}
	</div>
	<div class="flex min-h-0 flex-1 flex-col gap-1">
		<div class="flex items-start gap-2">
			<p class="min-w-0 flex-1 truncate pb-0.5 text-[20px] leading-[0.95] font-bold italic">{title}</p>
			<p class="shrink-0 font-light whitespace-nowrap text-slate">
				<span class="text-[20px] leading-[0.8]">{hours.toFixed(1)}</span><span class="text-[16px] leading-[0.8]"> hrs</span>
			</p>
		</div>
		<p class="line-clamp-4 text-[12px] font-light">
			{description || 'No description yet. Open the project to add one.'}
		</p>
	</div>
</StitchedCard>
