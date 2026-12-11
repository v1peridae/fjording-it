<script lang="ts">
	import StitchIcon from './StitchIcon.svelte';
	import type { IconName } from '#lib/stitch-icons.js';

	type Item =
		| { kind: 'journal' | 'art'; id: string; at: string; title: string; hours: number; lapse: string | null; html: string }
		| { kind: 'ship'; id: string; at: string; status: string; hours: number; feedback: string | null };

	let { items, createdAt }: { items: Item[]; createdAt: string } = $props();

	const date = (at: string, short = false) => {
		const d = new Date(at.replace(' ', 'T') + 'Z');
		return d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: short ? '2-digit' : 'numeric' });
	};

	const TINT: Partial<Record<IconName, string>> = { stitches: 'text-sea', boat: 'text-slate', palette: 'text-pine', needle: 'text-charcoal' };

	const STATUS_TINT: Record<string, { icon: string; note: string }> = {
		pending: { icon: 'text-slate', note: 'border-sky' },
		approved: { icon: 'text-pine', note: 'border-pine bg-pine/5' },
		changes: { icon: 'text-ochre', note: 'border-ochre bg-ochre/5' },
		rejected: { icon: 'text-rust', note: 'border-rust bg-rust/5' }
	};

	const SHIP_LABEL: Record<string, string> = {
		pending: 'Shipped! Waiting for review',
		approved: 'Ship approved',
		changes: 'Reviewer asked for changes',
		rejected: 'Ship rejected'
	};
</script>

{#snippet marker(label: string, icon: IconName = 'stitches', tint = TINT[icon])}
	<div class="relative flex items-center gap-[7px] py-px">
		<span class="h-0.5 w-[15px] shrink-0 bg-slate"></span>
		<span class="grid w-8 shrink-0 place-items-center"><StitchIcon name={icon} size={icon === 'stitches' ? 30 : 28} class={tint} /></span>
		<span class="ml-[7px] text-[22px] leading-tight font-light md:text-[25px]">{label}</span>
	</div>
{/snippet}

<section class="flex flex-col">
	<h2 class="text-[29px] font-bold tracking-[-1.16px]">Past Stitches</h2>
	<div class="relative mt-px ml-[2px] flex flex-col gap-[6px] border-l-2 border-slate pt-[6px] pb-px">
		<span class="absolute -top-px -left-[4px] size-[6px] rounded-full bg-slate"></span>
		{#each items as item (item.id)}
			{#if item.kind === 'ship'}
				{@render marker(`${SHIP_LABEL[item.status]} (${item.hours} hrs, ${date(item.at, true)})`, 'boat', STATUS_TINT[item.status]?.icon)}
				{#if item.feedback}
					<div class={['ml-6 rounded-[15px] border-2 px-[13px] py-3', STATUS_TINT[item.status]?.note ?? 'border-sky']}>
						<p class="text-[18px] font-bold italic">Note from your reviewer</p>
						<p class="text-[16px] leading-tight font-light whitespace-pre-line">{item.feedback}</p>
					</div>
				{/if}
			{:else}
				{@render marker(item.kind === 'art' ? 'Art stitch added' : 'Stitch added', item.kind === 'art' ? 'palette' : 'stitches')}
				<article class={['ml-6 rounded-[15px] px-[13px] py-3', item.kind === 'art' ? 'bg-mist' : 'bg-fog']}>
					<h3 class="text-[22px] leading-tight md:text-[24px]">
						<span class="font-bold italic">{item.title}</span>
						<span class="font-bold"> - {date(item.at)}</span>
					</h3>
					<p class="mb-1 text-[15px] text-slate italic">
						{item.hours} hrs {item.kind === 'art' ? 'of art' : 'of code'}
						{#if item.lapse}· <a class="underline" href={item.lapse} target="_blank" rel="noopener noreferrer nofollow">watch the timelapse</a>{/if}
					</p>
					{#if item.html}
						<div class="prose-stitch">{@html item.html}</div>
					{/if}
				</article>
			{/if}
		{/each}
		{@render marker(`Project created (${date(createdAt, true)})`, 'needle')}
	</div>
</section>
