<script lang="ts">
	type Item =
		| { kind: 'journal' | 'art'; id: string; at: string; title: string; hours: number; lapse: string | null; html: string }
		| { kind: 'ship'; id: string; at: string; status: string; hours: number; feedback: string | null };

	let { items, createdAt }: { items: Item[]; createdAt: string } = $props();

	const date = (at: string, short = false) => {
		const d = new Date(at.replace(' ', 'T') + 'Z');
		return d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: short ? '2-digit' : 'numeric' });
	};

	const NOTE_BORDER: Record<string, string> = {
		pending: 'border-blue-200',
		approved: 'border-green-600',
		changes: 'border-brown-400',
		rejected: 'border-rust'
	};

	const SHIP_LABEL: Record<string, string> = {
		pending: 'Shipped! Waiting for review',
		approved: 'Ship approved',
		changes: 'Reviewer asked for changes',
		rejected: 'Ship rejected'
	};
</script>

{#snippet marker(label: string, green = false)}
	<div class="flex items-center gap-2.5">
		<span class="h-0.5 w-4 shrink-0 bg-neutral-1000"></span>
		<span
			aria-hidden="true"
			class={['size-6 shrink-0 rotate-90 mask-[url(/icons/stitch-event.svg)] mask-contain', green ? 'bg-green-600' : 'bg-neutral-1000']}
		></span>
		<span class="text-[22px] leading-tight font-light md:text-[25px]">{label}</span>
	</div>
{/snippet}

<section class="flex flex-col gap-[7px]">
	<h2 class="text-[29px] leading-normal font-bold tracking-[-0.04em]">Past Stitches</h2>
	<!-- Backbone: a 2px thread with an arrowhead pointing to the newest stitch. -->
	<div class="relative ml-[7px] flex flex-col gap-2.5 border-l-2 border-neutral-1000 pt-4">
		<span
			aria-hidden="true"
			class="absolute -top-px -left-[7px] size-3 rotate-45 border-t-2 border-l-2 border-neutral-1000"
		></span>
		{#each items as item (item.id)}
			{#if item.kind === 'ship'}
				{@render marker(`${SHIP_LABEL[item.status]} (${item.hours} hrs, ${date(item.at, true)})`, true)}
				{#if item.feedback}
					<div class="pl-5">
						<div class={['rounded-[15px] border-2 bg-neutral-100 px-5 py-2.5', NOTE_BORDER[item.status] ?? 'border-blue-200']}>
							<p class="text-[20px] font-bold italic">Note from your reviewer</p>
							<p class="text-[16px] leading-snug font-light whitespace-pre-line">{item.feedback}</p>
						</div>
					</div>
				{/if}
			{:else}
				{@render marker(item.kind === 'art' ? 'Art stitch added' : 'Stitch added')}
				<div class="pl-5">
					<article class="flex flex-col gap-[3px] rounded-[15px] bg-neutral-100 px-5 py-2.5">
						<h3 class="text-[20px] leading-tight md:text-[24px]">
							<span class="font-bold italic">{item.title}</span>
							<span class="font-bold"> - {date(item.at)}</span>
						</h3>
						<p class="text-[15px] text-brown-400 italic">
							{item.hours} hrs {item.kind === 'art' ? 'of art' : 'of code'}
							{#if item.lapse}· <a class="underline" href={item.lapse} target="_blank" rel="noopener noreferrer nofollow">watch the timelapse</a>{/if}
						</p>
						{#if item.html}
							<div class="prose-stitch">{@html item.html}</div>
						{/if}
					</article>
				</div>
			{/if}
		{/each}
		{@render marker(`Project created (${date(createdAt, true)})`, true)}
	</div>
</section>
