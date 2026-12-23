<script lang="ts">
	import type { SubmitterView } from '#lib/submitter-status.ts';

	let { view, onDetails = false }: { view: SubmitterView; onDetails?: boolean } = $props();
</script>

{#if view.actionNeeded}
	<aside class="banner strip torn ask" role="status">
		<p class="ask-line">{view.ask}</p>
		{#if view.note}
			<p class="ask-note">{view.note}</p>
		{/if}
		<p class="ask-how">
			{#if onDetails}
				edit below and save to send it back for review.
			{:else}
				<a href="/hackathon/details">edit your details</a> and save to send it back for review.
			{/if}
		</p>
	</aside>
{:else}
	<p class="banner strip torn status-line" role="status">{view.label}</p>
{/if}

<style>
	.ask-line,
	.ask-note,
	.ask-how,
	.status-line {
		margin: 0;
		color: inherit;
	}

	.ask-note,
	.ask-how {
		margin-top: 10px;
	}

	.ask-how a {
		color: inherit;
		border-bottom: 2px solid var(--kiwi);
		text-decoration: none;
	}
</style>
