<script lang="ts">
	import { onMount } from 'svelte';
	import { timeUntilDeadline } from '#lib/hackathon.ts';
	import SubmitterStatus from '#lib/SubmitterStatus.svelte';
	import PublicNav from '../PublicNav.svelte';
	import Shore from '../Shore.svelte';
	import type { PageProps } from './$types';
	import '../hackathon.css';

	let { data }: PageProps = $props();
	let ticked = $state<number | undefined>(undefined);
	let view = $derived(timeUntilDeadline(new Date(ticked ?? data.now)));

	onMount(() => {
		ticked = Date.now();
		const id = setInterval(() => {
			ticked = Date.now();
		}, 30_000);
		return () => clearInterval(id);
	});
</script>

<svelte:head>
	<title>you · fjording it</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="hackathon submit-page">
	<div class="clouds" aria-hidden="true">
		<img class="left" src="/clouds/cloud-left.webp" width="1040" height="156" alt="" />
		<img class="right" src="/clouds/cloud-right.webp" width="809" height="147" alt="" />
	</div>
	<div class="topbar wrap">
		<PublicNav home="/hackathon" links={[{ href: '/hackathon#prizes', label: 'prizes' }]} label={data.label} />
	</div>
	<header class="submit-hero">
		<div class="wrap">
			<h1 class="ask">your challenge</h1>
		</div>
	</header>
	<main class="wrap formwrap">
		{#if data.review}
			<SubmitterStatus view={data.review} />
		{/if}
		<section class="formcard you-card">
			{#if data.review}
				<p class="k">your submission</p>
				<p class="v">{data.review.label}</p>
			{/if}
			<p class="k">people at 5 hours</p>
			<p class="v">{data.reached === 0 ? 'nobody has 5 hours yet' : data.reached}</p>
			<p class="k">time left</p>
			{#if view.phase === 'done'}
				<p class="v">that's a wrap</p>
			{:else}
				<p class="v">{view.days} days {view.hours} hrs {view.minutes} mins</p>
			{/if}
			<p class="k">your hours</p>
			{#if !data.linked}
				<p class="v">link a hackatime project to count hours</p>
			{:else if data.hoursUnknown}
				<p class="v">couldn't check your hours yet</p>
			{:else}
				<p class="v">{data.hours} so far</p>
				<p class="hint">{data.hoursHint}</p>
			{/if}
			<p class="next">
				{#if data.linked}
					<a href="/hackathon/details">your details</a>
				{:else}
					<a href="/hackathon/start">set up your project</a>
				{/if}
				· <a href="/hackathon/submit">submit</a>
			</p>
		</section>
	</main>
	<Shore />
</div>
