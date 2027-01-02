<script lang="ts">
	import { enhance } from '$app/forms';
	import Scenery from '#lib/components/Scenery.svelte';
	import StitchIcon from '#lib/components/StitchIcon.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const STATUS: Record<string, string> = { pending: 'on its way soon', fulfilled: 'sent', refunded: 'refunded' };
	const date = (at: string) => new Date(at.replace(' ', 'T') + 'Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

	// Sort and category filters from Joy's shop design. Featured keeps the order set in the database.
	const CATEGORIES = [
		['all', 'All categories'],
		['merch', 'Merch'],
		['grants', 'Grants'],
		['software', 'Software'],
		['hardware', 'Hardware']
	] as const;
	let sort = $state<'featured' | 'low' | 'high'>('featured');
	let category = $state<(typeof CATEGORIES)[number][0]>('all');
	let cheap = $state(false);
	const sorted = $derived(
		(sort === 'featured' ? data.items : [...data.items].sort((a, b) => (sort === 'low' ? a.price - b.price : b.price - a.price))).filter(
			(i) => (category === 'all' || i.category === category) && (!cheap || i.price <= 100)
		)
	);
	const hoursFor = (price: number) => {
		const h = price / data.perHour;
		return Number.isInteger(h) ? h : h.toFixed(1);
	};

	// With nothing to show, the islands float empty.
	const slots = $derived(sorted.length ? sorted : Array.from({ length: 3 }, () => null));
</script>

<svelte:head>
	<title>Shop · Fjording</title>
</svelte:head>

<div class="flex flex-wrap items-end justify-between gap-4 font-display">
	<div>
		<h1 class="text-[32px] leading-none">Shop</h1>
		<p class="mt-2 max-w-[640px] text-[18px] leading-snug font-light">
			Every approved hour pays out <b class="font-bold"><StitchIcon name="thread" em={0.8} class="align-[-0.05em] text-brown-400" /> {data.perHour} threads</b>.
			{#if data.open}
				Spend them here on prizes, or on puffins from the bag in the pond.
			{:else}
				The shop opens soon. Here's what you'll be able to get, and your threads will be waiting. Puffins are already for sale from the bag in the pond.
			{/if}
		</p>
	</div>
	<p class="rounded-2xl border-2 border-neutral-200 bg-neutral-0 px-5 py-3 text-[24px] leading-none shadow-card">
		<StitchIcon name="thread" em={0.8} class="align-[-0.05em] text-brown-400" />
		{data.balance} <span class="text-[16px]">threads</span>
	</p>
</div>

{#if form?.message}
	<p class="mt-4 rounded-2xl border-2 border-neutral-200 bg-neutral-0 px-6 py-4 text-[16px] text-rust">{form.message}</p>
{:else if form?.bought}
	<p class="mt-4 rounded-2xl border-2 border-neutral-200 bg-neutral-0 px-6 py-4 text-[16px] text-green-600">
		You bought {form.bought}! We'll be in touch to send it over.
	</p>
{/if}

{#if data.items.length > 1}
	<div class="mt-6 flex flex-wrap items-center gap-2 border-b-2 border-dashed border-neutral-200 pb-3 font-averia text-[15px]">
		<label for="sort" class="font-light">Sort by</label>
		<select id="sort" bind:value={sort} class="cursor-pointer rounded-full border border-neutral-200 bg-neutral-0 px-3 py-1 text-[15px]">
			<option value="featured">Featured</option>
			<option value="low">Price: low to high</option>
			<option value="high">Price: high to low</option>
		</select>
		<label for="category" class="ms-2 font-light">Category</label>
		<select id="category" bind:value={category} class="cursor-pointer rounded-full border border-neutral-200 bg-neutral-0 px-3 py-1 text-[15px]">
			{#each CATEGORIES as [value, label] (value)}<option {value}>{label}</option>{/each}
		</select>
		<label class="ms-2 flex cursor-pointer items-center gap-1.5 font-light">
			<input type="checkbox" bind:checked={cheap} class="size-4" /> 10 hours or less
		</label>
	</div>
{/if}

<ul class="mt-10 grid gap-x-2 gap-y-16 sm:grid-cols-2 lg:grid-cols-3" aria-label="Prizes">
	{#each slots as item, i (item?.id ?? `empty-${i}`)}
		<li class={["flex flex-col items-center gap-3 font-display", item && "pt-[min(33%,145px)]"]}>
			<div
				class="relative w-full max-w-[430px] motion-safe:animate-[float_6s_ease-in-out_infinite]"
				style:animation-delay="{-i * 1.7}s"
			>
				{#if item}
					<div class="absolute bottom-[86%] left-1/2 w-[42%] -translate-x-1/2">
						{#if item.image}
							<img src={item.image} alt="" class="aspect-square w-full rounded-xl border-2 border-neutral-200 bg-white object-contain p-3 shadow-card" loading="lazy" />
						{:else}
							<div class="grid aspect-square w-full place-items-center rounded-xl border-2 border-neutral-200 bg-neutral-0 shadow-card">
								<StitchIcon name="thread" size={56} class="text-brown-400" />
							</div>
						{/if}
					</div>
				{/if}
				<Scenery src={i % 2 ? '/shop/island-b.webp' : '/shop/island-a.webp'} width={830} height={514} class="relative w-full" />
			</div>

			{#if item}
				{@const soldOut = item.left !== null && item.left <= 0}
				<div class="flex w-full max-w-[340px] flex-col items-center gap-1 text-center">
					<p class="text-[22px] leading-tight font-medium italic">{item.name}</p>
					<p class="text-[16px] text-brown-400">
						<StitchIcon name="thread" em={0.8} class="align-[-0.05em]" />
						{item.price}{item.left !== null ? ` · ${item.left} left` : ''}
						<span class="block text-[13px] italic">~{hoursFor(item.price)} approved hours</span>
					</p>
					<p class="line-clamp-3 text-[14px] leading-snug font-light">{item.description}</p>
					<form
						method="POST"
						action="?/buy"
						class="mt-1"
						use:enhance={({ cancel }) => {
							if (!confirm(`Spend ${item.price} threads on ${item.name}?`)) cancel();
						}}
					>
						<input type="hidden" name="item" value={item.id} />
						<button
							disabled={!data.open || soldOut || data.balance < item.price}
							class="cursor-pointer rounded-[15px] border-2 border-neutral-200 bg-wood px-4 py-1.5 text-[16px] text-snow shadow-card disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-brown-400"
						>
							{!data.open ? 'Opens soon' : soldOut ? 'Sold out' : data.balance < item.price ? `${item.price - data.balance} to go` : 'Buy'}
						</button>
					</form>
				</div>
			{/if}
		</li>
	{/each}
</ul>

{#if data.orders.length}
	<section class="mt-12 font-display">
		<h2 class="text-[28px] leading-none">Your orders</h2>
		<ul class="mt-3 flex flex-col gap-2">
			{#each data.orders as order (order.id)}
				<li class="flex justify-between gap-4 rounded-2xl border-2 border-neutral-200 bg-neutral-0 px-5 py-3 text-[17px] shadow-card">
					<span><b class="font-bold">{order.name}</b> <span class="font-light text-brown-400">· {date(order.created_at)}</span></span>
					<span class="font-light italic"><StitchIcon name="thread" em={0.8} class="align-[-0.05em] text-brown-400" /> {order.price} · {STATUS[order.status]}</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}
