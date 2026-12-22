<script lang="ts">
	import { enhance } from '$app/forms';
	import StitchedCard from '#lib/components/StitchedCard.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const date = (at: string) =>
		new Date(at.replace(' ', 'T') + 'Z').toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
	const LABEL: Record<string, string> = { approved: 'approved', changes: 'changes requested', rejected: 'rejected', pending: 'pending' };
</script>

<svelte:head>
	<title>Review · Fjording</title>
</svelte:head>

<h1 class="text-[32px] leading-none">Review queue</h1>
<p class="mt-2 text-[18px] font-light">{data.queue.length} ship{data.queue.length === 1 ? '' : 's'} waiting, oldest first.</p>
{#if !data.yswsConfigured}
	<p class="mt-3 rounded-2xl border border-brown-400 bg-brown-400/10 px-5 py-3 text-[16px]">
		Approvals here aren't copied to Unified YSWS, because <code>YSWS_AIRTABLE_BASE_ID</code> or <code>AIRTABLE_TOKEN</code> isn't set. Fine for testing; set both before real reviews.
	</p>
{/if}

{#if data.uncopied.length}
	<section class="mt-4 rounded-2xl border border-rust bg-neutral-0 px-5 py-4">
		<h2 class="text-[22px] leading-none font-bold">Approved but not in Unified YSWS</h2>
		<ul class="mt-3 flex flex-col gap-2">
			{#each data.uncopied as ship (ship.id)}
				<li class="flex flex-wrap items-center justify-between gap-3 text-[17px]">
					<span><a class="font-bold italic underline" href="/projects/{ship.projectId}">{ship.title}</a> by @{ship.username}, {ship.approved} hrs</span>
					<form method="POST" action="?/resync" use:enhance class="flex items-center gap-3">
						<input type="hidden" name="ship" value={ship.id} />
						{#if form && 'resync' in form && form.resync === ship.id}<span class="text-[15px] text-rust">{form.message}</span>{/if}
						<button class="cursor-pointer rounded-lg bg-wood px-3 py-1.5 text-[15px] text-snow hover:bg-wood/90">Copy again</button>
					</form>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<div class="mt-4 flex flex-col gap-3">
	{#each data.queue as ship (ship.id)}
		<StitchedCard inner="grid gap-6 md:grid-cols-[1fr_340px]">
			<div class="flex min-w-0 flex-col gap-2">
				<div class="flex flex-wrap items-baseline gap-x-3">
					<a href="/projects/{ship.projectId}" class="text-[28px] leading-none font-bold italic hover:underline">{ship.title}</a>
					<span class="text-[17px] text-brown-400">
						by @{ship.username}
						{#if ship.slackId}· {ship.slackId}{/if}
						· {ship.verified ? 'verified' : 'NOT verified'} · shipped {date(ship.at)}
					</span>
				</div>
				<p class="text-[16px] leading-snug font-light whitespace-pre-line">{ship.description}</p>
				<p class="flex flex-wrap gap-x-4 text-[16px]">
					<a class="underline" href={ship.repo} target="_blank" rel="noreferrer">Repository</a>
					<a class="underline" href={ship.demo} target="_blank" rel="noreferrer">Demo</a>
					<a class="underline" href="/projects/{ship.projectId}">Journal ({ship.journals})</a>
					{#if ship.quest}<span>Quest: {ship.quest}</span>{/if}
				</p>
				{#if ship.hardware}
					<p class="text-[15px] text-brown-400">
						<b class="font-bold text-neutral-1000">Hardware project</b>: check the BOM, schematic, PCB and CAD files, and firmware in the repository.
					</p>
				{/if}
				<p class="text-[15px] text-brown-400">Hackatime: {ship.hackatime.join(', ') || 'none linked'}</p>
				{#if ship.banner}<img src={ship.banner} alt="" class="mt-1 max-h-48 w-fit rounded-lg" loading="lazy" />{/if}
			</div>

			<form method="POST" action="?/review" class="flex flex-col gap-2" use:enhance={() => async ({ update }) => update({ reset: false })}>
				<input type="hidden" name="ship" value={ship.id} />
				<p class="text-[18px]">
					<b class="font-bold">{ship.claimed} hrs</b> claimed
					<span class="font-light text-brown-400">({ship.code} code, {ship.art} art)</span>
				</p>
				<label class="flex flex-col gap-1 text-[16px] font-light">
					Approved hours
					<input
						name="hours"
						type="number"
						min="0"
						max={ship.claimed}
						step="0.1"
						value={ship.claimed}
						class="rounded-[15px] border border-neutral-1000/60 px-[15px] py-2 text-[17px]"
					/>
				</label>
				<label class="flex flex-col gap-1 text-[16px] font-light">
					Note to the builder
					<textarea
						name="feedback"
						rows="3"
						placeholder="Required when cutting hours, asking for changes or rejecting"
						class="rounded-[15px] border border-neutral-1000/60 px-[15px] py-2 text-[16px] leading-snug placeholder:text-neutral-1000/60"
					></textarea>
				</label>
				<div class="flex flex-wrap gap-2">
					<button name="status" value="approved" class="cursor-pointer rounded-lg bg-forest px-3 py-2 text-[15px] text-snow">Approve</button>
					<button name="status" value="changes" class="cursor-pointer rounded-lg border border-brown-400 px-3 py-2 text-[15px] text-brown-400">Ask for changes</button>
					<button name="status" value="rejected" class="cursor-pointer rounded-lg border border-rust px-3 py-2 text-[15px] text-rust">Reject</button>
				</div>
				{#if form && form.ship === ship.id && form.message}<p class="text-[15px] text-rust">{form.message}</p>{/if}
			</form>
		</StitchedCard>
	{:else}
		<p class="rounded-2xl bg-neutral-0 px-6 py-4 text-[17px] italic">Nothing to review. Go look at the fjord for a bit.</p>
	{/each}
</div>

{#if data.orders.length}
	<section class="mt-10">
		<h2 class="text-[28px] leading-none">Orders to send</h2>
		<ul class="mt-3 flex flex-col gap-2">
			{#each data.orders as order (order.id)}
				<li class="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-neutral-0 px-5 py-3 text-[17px]">
					<span><b class="font-bold">{order.item}</b> for @{order.username} <span class="font-light text-brown-400">· {order.email} · {date(order.created_at)}</span></span>
					<form method="POST" action="?/order" use:enhance class="flex gap-2">
						<input type="hidden" name="order" value={order.id} />
						<button name="status" value="fulfilled" class="cursor-pointer rounded-lg bg-wood text-snow hover:bg-wood/90 px-3 py-1.5 text-[15px]">Mark sent</button>
						<button name="status" value="refunded" class="cursor-pointer rounded-lg border border-neutral-1000/60 px-3 py-1.5 text-[15px]">Refund</button>
					</form>
				</li>
			{/each}
		</ul>
	</section>
{/if}

{#if data.recent.length}
	<section class="mt-10">
		<h2 class="text-[28px] leading-none">Recently reviewed</h2>
		<ul class="mt-3 flex flex-col gap-2">
			{#each data.recent as ship (ship.id)}
				<li class="rounded-2xl bg-neutral-0 px-5 py-3 text-[17px]">
					<a class="font-bold italic underline" href="/projects/{ship.projectId}">{ship.title}</a>
					<span class="font-light"> by @{ship.username}: {LABEL[ship.status]}{ship.status === 'approved' ? `, ${ship.approved} of ${ship.claimed} hrs` : ''} by @{ship.reviewer}</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}
