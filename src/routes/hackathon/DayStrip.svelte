<script lang="ts">
	import type { ChallengeDay } from '#lib/hackathon.ts';

	/** The challenge as a row of cross-stitches. The countdown beside it carries the same facts as text. */
	let { days }: { days: ChallengeDay[] } = $props();
</script>

<ol class="days" style:--n={days.length} aria-hidden="true">
	{#each days as day, i (`${day.month}-${day.day}`)}
		<li class={day.state} style:--i={i}>
			<span class="month">{i === 0 || day.day === 1 ? day.month : ''}</span>
			<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round">
				<path class="hole" d="M6 6h.01M26 6h.01M6 26h.01M26 26h.01" />
				{#if day.state !== 'ahead'}
					<path class="under" d="M6 6l20 20" pathLength="1" />
					{#if day.state === 'done'}<path class="over" d="M26 6L6 26" pathLength="1" />{/if}
				{/if}
			</svg>
			<b>{day.day}</b>
		</li>
	{/each}
</ol>
