<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import Popover from './Popover.svelte';
	import Waves from './Waves.svelte';
	import Puffin from './Puffin.svelte';
	import Fishing from './Fishing.svelte';
	import Scenery from './Scenery.svelte';
	import Checkbox from './Checkbox.svelte';
	import SearchPill from './SearchPill.svelte';
	import StitchIcon from './StitchIcon.svelte';
	import { skinClass } from '#lib/skins.js';
	import type { Swan as SwanT } from '#lib/types.js';
	import type { Snippet } from 'svelte';

	type Guest = { id: number; username: string; name: string };
	type Item = { id: number; name: string; description: string; price: number; skin: string | null };

	type Props = {
		swans: SwanT[];
		away: string | null;
		balance: number;
		seaGlass: number;
		items: Item[];
		owned: string[];
		skin: string | null;
		open: boolean;
		permitted: Guest[];
		blocked: Guest[];
	};

	let { swans, away, balance, seaGlass, items, owned, skin, open, permitted, blocked }: Props = $props();
	let fishing: Fishing;

	let busy = $state(false);
	let message = $state('');

	async function act(body: Record<string, unknown>) {
		busy = true;
		message = '';
		try {
			const res = await fetch('/api/swan', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(body)
			});
			if (!res.ok) {
				message = (await res.json().catch(() => null))?.message ?? 'something went wrong';
				return false;
			}
			await invalidateAll();
			return true;
		} finally {
			busy = false;
		}
	}

	async function search(q: string): Promise<Guest[]> {
		if (q.trim().replace(/^@/, '').length < 2) return [];
		const res = await fetch(`/api/swan?q=${encodeURIComponent(q)}`);
		return res.ok ? res.json() : [];
	}

	const TABS = ['shop', 'owned'] as const;
	let tab = $state<(typeof TABS)[number]>('shop');
	let shopQuery = $state('');
	let selected = $state<Item | null>(null);
	const ownedItems = $derived(items.filter((i) => i.skin && owned.includes(i.skin)));
	const shown = $derived(
		(tab === 'shop' ? items.filter((i) => !i.skin || !owned.includes(i.skin)) : ownedItems).filter((i) =>
			i.name.toLowerCase().includes(shopQuery.trim().toLowerCase())
		)
	);

	let visitQuery = $state('');
	let visitResults = $state<Guest[]>([]);

	let settingsOpen = $state(false);
	let keep = $state(new Set<number>());
	let pending = $state<(Guest & { blocked: boolean })[]>([]);
	let guestQuery = $state('');
	let guestResults = $state<Guest[]>([]);

	function resetSettings() {
		settingsOpen = open;
		keep = new Set([...permitted, ...blocked].map((g) => g.id));
		pending = [];
		guestQuery = '';
		guestResults = [];
		message = '';
	}

	const toggle = (id: number) => {
		const next = new Set(keep);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		keep = next;
	};

	function addGuest(guest: Guest, isBlocked: boolean) {
		pending = [...pending.filter((g) => g.id !== guest.id), { ...guest, blocked: isBlocked }];
		keep = new Set([...keep, guest.id]);
		guestQuery = '';
		guestResults = [];
	}

	const known = $derived(new Set([...permitted, ...blocked, ...pending].map((g) => g.id)));
	const listPermitted = $derived([...permitted.filter((g) => !pending.some((p) => p.id === g.id)), ...pending.filter((g) => !g.blocked)]);
	const listBlocked = $derived([...blocked.filter((g) => !pending.some((p) => p.id === g.id)), ...pending.filter((g) => g.blocked)]);

	const visitors = $derived(swans.filter((s) => !s.me));
	const mine = $derived(swans.find((s) => s.me));
</script>

{#snippet panel(title: string, width: string, body: Snippet)}
	<div class="flex flex-col gap-2 rounded-xl border-2 border-neutral-200 bg-neutral-100 px-4 py-4 font-averia shadow-card {width}">
		{#if title}<p class="wavy text-[18px] leading-[1.4] font-bold">{title}</p>{/if}
		{@render body()}
		{#if message}<p class="text-[14px] text-rust">{message}</p>{/if}
	</div>
{/snippet}

<footer class="relative mt-auto w-full shrink-0 overflow-x-clip" aria-label="Your pond">
	<!-- Night only: a sky sewn above the fjord. Karlsvogna (the Big Dipper) sits in the corner, clear of page text. -->
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-x-0 bottom-[calc(100%-24px)] -z-10 hidden h-[200px] bg-[url(/sky/stars.svg)] bg-bottom bg-repeat-x mask-t-from-30% dark:block"
	></div>
	<img
		src="/sky/karlsvogna.svg"
		alt=""
		width="254"
		height="138"
		class="pointer-events-none absolute right-[3%] bottom-[calc(100%+30px)] -z-10 hidden xl:dark:block"
	/>

	<!-- The stage keeps the 1440x376 design proportions; anything sized in --u scales with it. -->
	<div class="relative ml-[min(0px,calc((100%-760px)/2))] aspect-[1440/376] w-[max(100%,760px)] [container-type:inline-size]">
		<div class="absolute inset-x-0 bottom-0 h-[67.3%] bg-water"></div>
		<div class="absolute right-0 bottom-[67.02%] h-[30.85%] w-[68.75%] [--u:calc(100cqw/1440)]">
			<Waves class="h-full" />
		</div>

		<div class="absolute top-[1.33%] right-0 h-[30.6%] w-[68.75%] [container-type:inline-size] [--puffin-w:17cqw]">
			{#each visitors as swan, i (swan.username)}
				<div class="absolute inset-0" style:translate="0 {-4 - i * 3}%" style:scale="{0.62 - (i % 3) * 0.05}" style:transform-origin="bottom center">
					<Puffin skin={swan.skin} label="@{swan.username}'s puffin is visiting" duration={96 + i * 18} delay={-i * 34} />
				</div>
			{/each}
			{#if mine}
				<Puffin skin={mine.skin} label="your puffin" duration={84} pokeable />
			{/if}
		</div>

		<div class="pointer-events-none absolute inset-x-0 bottom-0 h-[160.37%] overflow-hidden">
			<Scenery src="/pond/fjord-cliffs.webp" width={2880} height={1275} class="absolute top-0 left-0 w-full" />
		</div>

		<!-- Joy's fishing rod leans over the water on the right; it opens the fishing minigame. -->
		<button
			type="button"
			aria-label="Go fishing"
			title="Go fishing"
			class="group absolute right-[3%] bottom-[30%] w-[5.4%] origin-bottom cursor-pointer transition-transform hover:-rotate-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-snow"
			onclick={() => fishing.show()}
		>
			<img src="/fishing/rod.webp" alt="" width="114" height="479" draggable="false" class="block h-auto w-full drop-shadow-[0_2px_2px_rgb(1_22_40/0.35)] select-none dark:brightness-[0.85]" />
		</button>
	</div>

	<!-- Controls sit on the footer, not the stage, so they stay on screen when the stage is wider than the viewport. -->
	<div class="absolute inset-x-0 bottom-0 flex items-center justify-between px-3 pb-4 md:px-[60px] md:pb-8">
		<div class="flex items-center gap-2">
			<Popover label="Puffin shop" caption="Shop" src="/icons/shopping-bag.svg" onopen={() => ((selected = null), (message = ''))}>
				{#snippet children()}
					{#snippet body()}
						<div class="flex justify-between text-[18px] leading-[1.4] font-bold">
							{#each TABS as t (t)}
								<button
									class={['cursor-pointer capitalize', tab === t ? 'wavy' : 'opacity-70 hover:opacity-100']}
									onclick={() => ((tab = t), (selected = null))}>{t}</button
								>
							{/each}
						</div>
						<SearchPill bind:value={shopQuery} placeholder="Search puffins..." />
						<div class="flex flex-wrap gap-2">
							{#if tab === 'owned'}
								{@render shopItem({ id: 0, name: 'Plain puffin', description: 'The classic. Always yours.', price: 0, skin: null })}
							{/if}
							{#each shown as item (item.id)}
								{@render shopItem(item)}
							{:else}
								{#if tab === 'shop'}<p class="text-[14px] text-brown-400 italic">You own every puffin. Show-off.</p>{/if}
							{/each}
						</div>
						{#if tab === 'shop' && selected}
							<button
								disabled={busy || balance < selected.price}
								class="cursor-pointer rounded-lg bg-neutral-1000 p-2 text-[16px] text-neutral-0 hover:bg-neutral-1000/85 disabled:cursor-not-allowed disabled:opacity-50"
								onclick={async () => {
									if (selected && (await act({ action: 'buy', item: selected.id }))) {
										selected = null;
										tab = 'owned';
									}
								}}
							>
								{#if balance < selected.price}Needs {selected.price - balance} more threads{:else}Buy {selected.name} for <StitchIcon name="thread" em={0.8} class="align-[-0.05em]" /> {selected.price}{/if}
							</button>
						{/if}
						<p class="text-[13px] text-brown-400">You have <StitchIcon name="thread" em={0.8} class="align-[-0.05em]" /> {balance} threads</p>
					{/snippet}
					{@render panel('', 'w-[248px]', body)}
				{/snippet}
			</Popover>

			<Popover label="Send your puffin visiting" caption="Visit" src="/icons/chevrons-right.svg" onopen={() => ((message = ''), (visitQuery = ''), (visitResults = []))}>
				{#snippet children({ close })}
					{#snippet body()}
						{#if away}
							<p class="text-[16px] leading-tight">Your puffin is waddling around <b>@{away}</b>'s pond.</p>
							<button
								disabled={busy}
								class="cursor-pointer rounded-lg bg-neutral-1000 p-2 text-[16px] text-neutral-0 hover:bg-neutral-1000/85 disabled:opacity-50"
								onclick={async () => (await act({ action: 'home' })) && close()}>Call your puffin home</button
							>
						{:else}
							<p class="text-[16px] leading-tight text-brown-400">Send your puffin to waddle round a friend's pond.</p>
						{/if}
						<SearchPill
							bind:value={visitQuery}
							placeholder="Search by username..."
							oninput={async () => (visitResults = await search(visitQuery))}
						/>
						{#each visitResults as guest (guest.id)}
							<button
								class="flex cursor-pointer flex-col items-start rounded-lg bg-neutral-0 px-3 py-2 text-left hover:bg-neutral-200/60"
								disabled={busy}
								onclick={async () => (await act({ action: 'visit', username: guest.username })) && close()}
							>
								<span class="text-[16px]">{guest.name || guest.username}</span>
								<span class="text-[14px] text-brown-400">@{guest.username}</span>
							</button>
						{/each}
					{/snippet}
					{@render panel('Go visiting', 'w-[300px]', body)}
				{/snippet}
			</Popover>
		</div>

		<Popover label="Visitation settings" caption="Settings" src="/icons/settings.svg" size={40} align="right" onopen={resetSettings}>
			{#snippet children({ close })}
				{#snippet body()}
					<SearchPill
						bind:value={guestQuery}
						placeholder="Search by username..."
						oninput={async () => (guestResults = (await search(guestQuery)).filter((g) => !known.has(g.id)))}
					/>
					{#each guestResults as guest (guest.id)}
						<div class="flex items-center gap-2 rounded-lg bg-neutral-0 px-3 py-2">
							<span class="min-w-0 flex-1 truncate text-[15px]">@{guest.username}</span>
							<button class="cursor-pointer text-[14px] underline" onclick={() => addGuest(guest, false)}>permit</button>
							<button class="cursor-pointer text-[14px] underline" onclick={() => addGuest(guest, true)}>block</button>
						</div>
					{/each}
					<div class="rounded-lg bg-neutral-0 p-3">
						<Checkbox
							bind:checked={settingsOpen}
							label="Allow other users to send you their puffins?"
							description="Checking this box will allow visitors who aren't whitelisted. Any guests who visit will automatically be added to the 'permitted guests' section unless explicitly removed."
						/>
					</div>
					<div class="flex flex-col gap-1">
						<p class="text-[16px] leading-[1.4] font-bold italic">Permitted guests</p>
						{#each listPermitted as guest (guest.id)}
							<Checkbox checked={keep.has(guest.id)} onchange={() => toggle(guest.id)} label={guest.name || guest.username} description="@{guest.username}" />
						{:else}
							<p class="text-[14px] text-brown-400 italic">Nobody yet.</p>
						{/each}
					</div>
					<div class="flex flex-col gap-1">
						<p class="text-[16px] leading-[1.4] font-bold italic">Blocked guests</p>
						{#each listBlocked as guest (guest.id)}
							<Checkbox minus checked={keep.has(guest.id)} onchange={() => toggle(guest.id)} label={guest.name || guest.username} description="@{guest.username}" />
						{:else}
							<p class="text-[14px] text-brown-400 italic">Nobody blocked.</p>
						{/each}
					</div>
					<button
						disabled={busy}
						class="cursor-pointer rounded-lg bg-neutral-1000 p-2 text-[16px] text-neutral-0 hover:bg-neutral-1000/85 disabled:opacity-50"
						onclick={async () => {
							const ok = await act({
								action: 'settings',
								open: settingsOpen,
								keep: [...keep].filter((id) => !pending.some((p) => p.id === id)),
								add: pending.filter((p) => keep.has(p.id)).map((p) => ({ id: p.id, blocked: p.blocked }))
							});
							if (ok) close();
						}}>Save</button
					>
					<form method="POST" action="/auth/logout" class="text-center">
						<button class="cursor-pointer text-[14px] text-brown-400 underline">Sign out</button>
					</form>
				{/snippet}
				{@render panel('Visitation Settings', 'w-[300px]', body)}
			{/snippet}
		</Popover>
	</div>
</footer>

<Fishing bind:this={fishing} {seaGlass} />

{#snippet shopItem(item: Item)}
	{@const equipped = (item.skin ?? null) === skin}
	<button
		class={[
			'flex w-[100px] cursor-pointer flex-col items-start overflow-hidden rounded-lg bg-neutral-0 p-2 text-left outline-offset-2',
			(tab === 'shop' ? selected?.id === item.id : equipped) && 'outline-2 outline-neutral-1000'
		]}
		disabled={busy}
		onclick={() => {
			if (tab === 'shop') selected = selected?.id === item.id ? null : item;
			else if (!equipped) act({ action: 'equip', skin: item.skin });
		}}
	>
		<span class="grid h-16 w-full place-items-center overflow-hidden rounded bg-neutral-200">
			<img src="/puffin/swim-right.webp" alt="" class="h-12 w-auto {skinClass(item.skin)}" />
		</span>
		<span class="text-[12px] leading-[1.4] font-bold">{item.name}</span>
		<span class="text-[10px] leading-tight italic">
			{item.description}
			<StitchIcon name="thread" em={0.8} class="align-[-0.05em] text-brown-400" />
			<span class="text-brown-400 not-italic">{tab === 'owned' ? (equipped ? 'swimming now' : 'tap to wear') : `${item.price} threads`}</span>
		</span>
	</button>
{/snippet}
