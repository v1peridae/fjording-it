<script lang="ts">
	import { enhance } from '$app/forms';
	import StitchedCard from '#lib/components/StitchedCard.svelte';
	import StitchIcon from '#lib/components/StitchIcon.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const STATUS: Record<string, string> = { pending: 'on its way soon', fulfilled: 'sent', refunded: 'refunded' };
	const date = (at: string) => new Date(at.replace(' ', 'T') + 'Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
</script>

<svelte:head>
	<title>Shop · Fjording</title>
</svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<h1 class="text-[32px] leading-none">Shop</h1>
		{#if data.open}
		<p class="mt-2 max-w-[640px] text-[18px] leading-snug font-light">
			Every approved hour pays out <b class="font-bold"><StitchIcon name="thread" em={0.8} class="align-[-0.05em] text-ochre" /> {data.perHour} threads</b>. Spend them here on prizes, or on swans from the menu in the pond.
		</p>
		{/if}
	</div>
	<p class="rounded-2xl bg-white px-5 py-3 text-[24px] leading-none"><StitchIcon name="thread" em={0.8} class="align-[-0.05em] text-ochre" /> {data.balance} <span class="text-[16px]">threads</span></p>
</div>

{#if form?.message}
	<p class="mt-4 rounded-2xl bg-white px-6 py-4 text-[16px] text-rust">{form.message}</p>
{:else if form?.bought}
	<p class="mt-4 rounded-2xl bg-white px-6 py-4 text-[16px] text-pine">You bought {form.bought}! We'll be in touch to send it over.</p>
{/if}

{#if !data.open}
	<StitchedCard class="mt-4" inner="flex flex-col items-center gap-3 py-10 text-center">
		<StitchIcon name="barrier" size={72} class="text-ochre" />
		<h2 class="text-[30px] leading-none font-bold italic">Under construction</h2>
		<p class="max-w-[440px] text-[18px] leading-snug font-light">
			We're still stocking the shelves. Every approved hour keeps paying out
			<b class="font-bold"><StitchIcon name="thread" em={0.8} class="align-[-0.05em] text-ochre" /> {data.perHour} threads</b>, so they'll be
			waiting for you when the shop opens.
		</p>
		<p class="text-[16px] font-light text-slate">Swans are already for sale in the pond at the bottom of the page.</p>
	</StitchedCard>
{/if}

<div class="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-2">
	{#each data.items as item (item.id)}
		{@const soldOut = item.left !== null && item.left <= 0}
		<StitchedCard class="h-[256px]" inner="flex gap-2.5">
			<div class="h-full w-[40%] max-w-[160px] shrink-0 overflow-hidden bg-linear-to-b from-sky via-glacier to-pale">
				{#if item.image}<img src={item.image} alt="" class="size-full object-cover" loading="lazy" />{/if}
			</div>
			<div class="flex min-w-0 flex-1 flex-col gap-1 leading-none">
				<p class="text-[18px] leading-tight font-bold">{item.name}</p>
				<p class="text-[16px] text-slate"><StitchIcon name="thread" em={0.8} class="align-[-0.05em] text-ochre" /> {item.price}{item.left !== null ? ` · ${item.left} left` : ''}</p>
				<p class="line-clamp-4 text-[13px] leading-tight font-light">{item.description}</p>
				<form
					method="POST"
					action="?/buy"
					class="mt-auto"
					use:enhance={({ cancel }) => {
						if (!confirm(`Spend ${item.price} threads on ${item.name}?`)) cancel();
					}}
				>
					<input type="hidden" name="item" value={item.id} />
					<button
						disabled={soldOut || data.balance < item.price}
						class="cursor-pointer rounded-lg bg-sea text-white hover:bg-slate px-3 py-1.5 text-[15px] disabled:cursor-not-allowed disabled:bg-fog disabled:text-slate"
					>
						{soldOut ? 'Sold out' : data.balance < item.price ? `${item.price - data.balance} to go` : 'Buy'}
					</button>
				</form>
			</div>
		</StitchedCard>
	{/each}
</div>

{#if data.orders.length}
	<section class="mt-10">
		<h2 class="text-[28px] leading-none">Your orders</h2>
		<ul class="mt-3 flex flex-col gap-2">
			{#each data.orders as order (order.id)}
				<li class="flex justify-between gap-4 rounded-2xl bg-white px-5 py-3 text-[17px]">
					<span><b class="font-bold">{order.name}</b> <span class="font-light text-slate">· {date(order.created_at)}</span></span>
					<span class="font-light italic"><StitchIcon name="thread" em={0.8} class="align-[-0.05em] text-ochre" /> {order.price} · {STATUS[order.status]}</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}
