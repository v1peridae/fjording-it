<script lang="ts">
	import { projectColor } from '#lib/colors.js';
	import StitchedCard from './StitchedCard.svelte';

	type Props = {
		title: string;
		description: string;
		banner: string | null;
		hours: number;
		color?: string | null;
		href?: string;
		id?: number;
		target?: string;
	};
	let { id, title, description, banner, hours, color = null, href, target }: Props = $props();
</script>

<StitchedCard
	href={href ?? (id != null ? `/projects/${id}` : undefined)}
	{target}
	rel={target === '_blank' ? 'noreferrer' : undefined}
	color={projectColor(color)}
	class="h-[260px] font-display"
	inner="flex flex-col gap-2 overflow-hidden"
>
	<div class="h-[72px] w-full shrink-0 overflow-hidden rounded-t-[6px] bg-water">
		<img src={banner ?? '/modal/ocean.webp'} alt="" class="size-full object-cover" loading="lazy" />
	</div>
	<div class="flex min-h-0 flex-1 flex-col gap-1">
		<div class="flex items-baseline gap-2">
			<p class="min-w-0 flex-1 truncate text-[20px] leading-tight font-medium italic">{title}</p>
			<p class="shrink-0 text-[16px] whitespace-nowrap opacity-75">{hours.toFixed(1)} hrs</p>
		</div>
		<p class="line-clamp-4 text-[12px] leading-snug font-light">
			{description || 'No description yet. Open the project to add one.'}
		</p>
	</div>
</StitchedCard>
