<script lang="ts">
	/**
	 * Cast, Bite, Reel. The bar here is only for fun: once you reel the fish in,
	 * the server picks the fish, its weight and the Sea Glass it's worth.
	 */
	let { seaGlass = 0 }: { seaGlass?: number } = $props();

	type Phase = 'idle' | 'waiting' | 'reeling' | 'landing' | 'caught' | 'lost';
	type Catch = { fish: string; rarity: string; weight: number; points: number; seaGlass: number; capped: boolean; balance: number };

	let dialog: HTMLDialogElement;
	let phase = $state<Phase>('idle');
	let balance = $state(0);
	$effect.pre(() => {
		balance = seaGlass;
	});
	let result = $state<Catch | null>(null);
	let problem = $state('');

	// The timing bar, as fractions of its height: 0 is the bottom.
	let pos = $state(0);
	let zone = $state(0.4);
	let size = $state(0.22);
	let hits = $state(0);
	let need = $state(3);
	let misses = $state(0);
	let flash = $state<'hit' | 'miss' | ''>('');
	let speed = 0.6;
	let dir = 1;
	let frame = 0;
	let last = 0;
	let wait: ReturnType<typeof setTimeout> | undefined;

	const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

	function stop() {
		cancelAnimationFrame(frame);
		clearTimeout(wait);
	}
	// Effects only run in the browser, where the animation lives.
	$effect(() => stop);

	function cast() {
		stop();
		problem = '';
		result = null;
		phase = 'waiting';
		wait = setTimeout(startReel, 1200 + Math.random() * 2300);
	}

	function startReel() {
		// One cast in three is a fighter: five hits, a smaller target and a faster needle.
		const hard = Math.random() < 0.33;
		need = hard ? 5 : 3;
		size = hard ? 0.14 : 0.22;
		speed = (hard ? 0.95 : 0.6) * (reduced() ? 0.5 : 1);
		hits = 0;
		misses = 0;
		pos = 0;
		dir = 1;
		moveZone();
		phase = 'reeling';
		last = performance.now();
		frame = requestAnimationFrame(tick);
	}

	function tick(t: number) {
		const dt = Math.min(0.05, (t - last) / 1000);
		last = t;
		pos += dir * speed * dt;
		if (pos >= 1) (pos = 1), (dir = -1);
		if (pos <= 0) (pos = 0), (dir = 1);
		frame = requestAnimationFrame(tick);
	}

	function moveZone() {
		let next = zone;
		while (Math.abs(next - zone) < 0.2) next = Math.random() * (1 - size);
		zone = next;
	}

	function reel() {
		if (phase !== 'reeling') return;
		if (pos >= zone && pos <= zone + size) {
			hits++;
			flash = 'hit';
			if (hits >= need) return land();
			moveZone();
		} else {
			misses++;
			flash = 'miss';
			if (misses >= 3) {
				stop();
				phase = 'lost';
			}
		}
		setTimeout(() => (flash = ''), 180);
	}

	async function land() {
		stop();
		phase = 'landing';
		const res = await fetch('/api/fishing/catch', { method: 'POST' });
		if (!res.ok) {
			problem = (await res.json().catch(() => null))?.message ?? 'The line snapped. Try again.';
			phase = 'lost';
			return;
		}
		result = await res.json();
		balance = result!.balance;
		phase = 'caught';
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key !== ' ' && e.key !== 'Enter') return;
		if (phase === 'reeling') {
			e.preventDefault();
			reel();
		}
	}

	// Leaderboards reset at midnight New York time.
	const RANGES = [
		['daily', 'Daily'],
		['weekly', 'Weekly'],
		['all', 'All-time']
	] as const;
	const METRICS = [
		['weight', 'Heaviest fish'],
		['points', 'Total points']
	] as const;
	let range = $state<'daily' | 'weekly' | 'all'>('daily');
	let metric = $state<'weight' | 'points'>('weight');
	let board = $state<{ username: string; score: number }[] | null>(null);

	async function loadBoard() {
		board = null;
		const res = await fetch(`/api/fishing/leaderboard?range=${range}&metric=${metric}`);
		board = res.ok ? await res.json() : [];
	}

	export function show() {
		dialog.showModal();
		phase = 'idle';
		loadBoard();
	}
</script>

<dialog
	bind:this={dialog}
	closedby="any"
	onclose={stop}
	{onkeydown}
	class="m-auto w-[min(640px,calc(100vw-32px))] rounded-[20px] border-2 border-neutral-200 bg-neutral-0 p-0 font-averia text-neutral-1000 shadow-card backdrop:bg-night/50"
>
	<div class="flex flex-col gap-4 p-6 md:p-7">
		<div class="flex items-start justify-between gap-4">
			<div>
				<h2 class="font-display text-[32px] leading-tight font-bold italic">Gone fishing</h2>
				<p class="text-[15px] font-light">Catch fish for Sea Glass and climb the leaderboard. Sea Glass is saved up for puffin looks, which are on their way. You have <b class="font-bold">{balance}</b> Sea Glass.</p>
			</div>
			<button type="button" aria-label="Close" class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-neutral-200/60" onclick={() => dialog.close()}>
				<img src="/icons/x.svg" alt="" width="22" height="22" class="icon-ink" />
			</button>
		</div>

		<div class="grid gap-6 sm:grid-cols-[1fr_200px]">
			<div class="flex min-h-[300px] items-center gap-5">
				<!-- Joy's timing bar: hit the green zone as the needle goes past. -->
				<button
					type="button"
					aria-label={phase === 'reeling' ? `Reel: ${hits} of ${need} hits` : 'Timing bar'}
					disabled={phase !== 'reeling'}
					onclick={reel}
					class={[
						'relative h-[300px] w-[56px] shrink-0 cursor-pointer rounded-[18px] border-4 border-neutral-200 bg-[#dedfcb] p-1.5 transition-shadow disabled:cursor-default',
						flash === 'hit' && 'shadow-[0_0_0_4px_var(--color-green-400)]',
						flash === 'miss' && 'shadow-[0_0_0_4px_var(--color-rust)]'
					]}
				>
					<span class="absolute inset-1.5 rounded-xl bg-[#e6e6d8]"></span>
					{#if phase === 'reeling'}
						<span
							class="absolute inset-x-1.5 rounded-lg border-2 border-green-600 bg-green-400"
							style:bottom="calc(6px + {zone} * (100% - 12px))"
							style:height="calc({size} * (100% - 12px))"
						></span>
						<span
							class="absolute -inset-x-2 h-[3px] rounded-full bg-neutral-1000 before:absolute before:-top-[5px] before:-left-1 before:border-y-[6px] before:border-l-[8px] before:border-y-transparent before:border-l-neutral-1000 after:absolute after:-top-[5px] after:-right-1 after:border-y-[6px] after:border-r-[8px] after:border-y-transparent after:border-r-neutral-1000"
							style:bottom="calc(6px + {pos} * (100% - 12px))"
						></span>
					{/if}
				</button>

				<div class="flex flex-col gap-3" aria-live="polite">
					{#if phase === 'idle'}
						<p class="text-[17px]">Cast your line and wait for a bite. When the bar appears, press <kbd class="rounded border border-neutral-200 px-1">Space</kbd> or click it while the needle is in the green.</p>
						<button type="button" class="self-start cursor-pointer rounded-[15px] border-2 border-neutral-200 bg-wood px-5 py-2 text-[20px] text-snow shadow-card" onclick={cast}>Cast</button>
					{:else if phase === 'waiting'}
						<p class="text-[17px] italic">Waiting for a bite…</p>
					{:else if phase === 'reeling'}
						<p class="text-[20px] font-bold">Bite! Reel it in.</p>
						<p class="text-[15px]">{hits} of {need} hits · {3 - misses} {3 - misses === 1 ? 'miss' : 'misses'} left</p>
					{:else if phase === 'landing'}
						<p class="text-[17px] italic">Landing it…</p>
					{:else if phase === 'caught' && result}
						<p class="text-[15px] uppercase tracking-wide text-brown-400">{result.rarity}</p>
						<p class="font-display text-[26px] leading-tight font-medium italic">{result.fish}, {result.weight} kg</p>
						<p class="text-[15px]">
							{result.points} points · +{result.seaGlass} Sea Glass{#if result.capped} (that's today's limit reached){/if}
						</p>
						<button type="button" class="self-start cursor-pointer rounded-[15px] border-2 border-neutral-200 bg-wood px-5 py-2 text-[18px] text-snow shadow-card" onclick={() => (cast(), loadBoard())}>Cast again</button>
					{:else if phase === 'lost'}
						<p class="text-[17px]">{problem || 'It got away!'}</p>
						<button type="button" class="self-start cursor-pointer rounded-[15px] border-2 border-neutral-200 bg-wood px-5 py-2 text-[18px] text-snow shadow-card" onclick={cast}>Try again</button>
					{/if}
				</div>
			</div>

			<section aria-labelledby="fish-board" class="flex flex-col gap-2">
				<h3 id="fish-board" class="font-display text-[20px] font-medium">Leaderboard</h3>
				<div class="flex gap-2 text-[13px]">
					{#each RANGES as [value, label] (value)}
						<button type="button" class={['cursor-pointer', range === value ? 'wavy font-bold' : 'opacity-70']} onclick={() => ((range = value), loadBoard())}>{label}</button>
					{/each}
				</div>
				<div class="flex gap-2 text-[13px]">
					{#each METRICS as [value, label] (value)}
						<button type="button" class={['cursor-pointer', metric === value ? 'wavy font-bold' : 'opacity-70']} onclick={() => ((metric = value), loadBoard())}>{label}</button>
					{/each}
				</div>
				{#if board === null}
					<p class="text-[14px] italic">Loading…</p>
				{:else if board.length}
					<ol class="flex flex-col gap-1 text-[14px]">
						{#each board as row, i (row.username)}
							<li class="flex justify-between gap-2"><span class="truncate">{i + 1}. @{row.username}</span><span class="font-bold">{metric === 'weight' ? `${row.score} kg` : row.score}</span></li>
						{/each}
					</ol>
				{:else}
					<p class="text-[14px] italic">Nobody has caught anything yet. Be the first!</p>
				{/if}
			</section>
		</div>
	</div>
</dialog>
