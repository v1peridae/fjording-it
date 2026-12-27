<script lang="ts">
	import { CHALLENGE_CLOSES, CHALLENGE_ENDS, CHALLENGE_SPAN, challengeDays, countdownAt } from '#lib/hackathon.ts';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';
	import AdminNav from '#lib/AdminNav.svelte';
	import DayStrip from './DayStrip.svelte';
	import PublicNav from './PublicNav.svelte';
	import Shore from './Shore.svelte';
	import SubmitterStatus from '#lib/SubmitterStatus.svelte';
	import './hackathon.css';

	let { data }: PageProps = $props();
	// Stays unset through hydration so the server clock and the client clock match.
	let ticked = $state<number | undefined>(undefined);
	let now = $derived(ticked ?? data.now);
	let view = $derived(countdownAt(new Date(now)));
	let days = $derived(challengeDays(new Date(now)));

	onMount(() => {
		ticked = Date.now();
		const id = setInterval(() => {
			ticked = Date.now();
		}, 30_000);
		return () => clearInterval(id);
	});
</script>

<svelte:head>
	<title>fjording it: The Northern Challenge</title>
	<meta name="description" content="{CHALLENGE_SPAN}. {CHALLENGE_CLOSES}." />
	<meta name="robots" content="noindex, nofollow" />
	<link
		rel="preload"
		href="/fonts/Fraunces-wght.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
</svelte:head>

<div class="hackathon">
	{#if data.nav.staff}
		<div class="staffbar">
			<div class="wrap">
				<AdminNav role={data.nav.staff} route="/hackathon" email={data.email ?? ''} handle={data.handle} />
			</div>
		</div>
	{/if}

	<div class="sky">
		<div class="clouds" aria-hidden="true">
			<img class="left" src="/clouds/cloud-left.webp" width="1040" height="156" alt="" />
			<img class="right" src="/clouds/cloud-right.webp" width="809" height="147" alt="" />
		</div>

		<div class="topbar wrap">
			<PublicNav home="/" links={data.nav.public} label={data.participantLabel} />
		</div>

		<header class="hero wrap">
			<div class="lead">
				<h1>The Northern <span>Challenge</span></h1>
				<p class="mark">fjording it <span>Hack Club</span></p>
			</div>
			<div class="geese" aria-hidden="true">
				<img class="g1" src="/hackathon/goose-1.webp" width="480" height="427" alt="" />
				<img class="g2" src="/hackathon/goose-2.webp" width="480" height="390" alt="" />
				<img class="g3" src="/hackathon/goose-3.webp" width="480" height="289" alt="" />
			</div>
			<p class="pitch">
				ship a project with 5+ hours to get a cap, and the 5 best projects get a $300 flight stipend to fjord it if eligible.
			</p>

			{#if data.notice}
				<p class="banner">{data.notice}</p>
			{:else if data.participantLabel}
				<p class="yourein">you're in, {data.participantLabel}. <a href="/hackathon/details">your details</a></p>
			{/if}
			{#if data.review?.actionNeeded}
				<div class="status-wrap">
					<SubmitterStatus view={data.review} />
				</div>
			{/if}
			{#if data.showJoin}
				<form class="join" method="POST" action="?/join">
					<button class="btn" type="submit">join the Northern Challenge</button>
				</form>
			{:else if data.needsOnboarding}
				<p class="remind">when you're ready, <a href="/hackathon/start">name your project and link Hackatime</a>.</p>
			{/if}

			<div class="night" class:over={view.phase === 'done'}>
				<div class="sewn">
					<div class="clock" aria-live="polite">
						<p class="lbl">{view.label}</p>
						{#if view.phase === 'done'}
							<p class="judging">judging now</p>
						{:else}
							<p class="count">
								<span>{view.days}<small>days</small></span>
								<span>{view.hours}<small>hrs</small></span>
								<span>{view.minutes}<small>mins</small></span>
							</p>
						{/if}
					</div>
					<div class="when">
						<p><span>live now</span> <b>{CHALLENGE_ENDS}</b></p>
						<p class="close">{CHALLENGE_CLOSES}</p>
					</div>
					<a class="btn go" href="/hackathon/submit">Submit</a>
					<DayStrip {days} />
				</div>
			</div>
		</header>
	</div>

	<section class="prizes wrap" id="prizes">
		<h2>what you can win</h2>
		<div class="pair">
			<div class="stipend">
				<div class="sewn">
					<p class="amt">$300</p>
					<p class="what">flight stipend to norway</p>
					<p class="top">top 5 projects, each</p>
					<div class="terms">
						<p>top 5 projects voted by HQ</p>
						<p>unlocks when you buy your ticket.</p>
					</div>
				</div>
			</div>
			<div class="cap">
				<!-- Made from static/hackathon/cap.png (2000px), cropped to the cap. -->
				<img
					src="/hackathon/cap-1100.webp"
					srcset="/hackathon/cap-550.webp 550w, /hackathon/cap-1100.webp 1100w"
					sizes="(max-width: 820px) 62vw, 400px"
					width="1100"
					height="1166"
					alt="navy fjording it dad cap: three geese over the wordmark"
				/>
				<div class="words">
					<p class="what">ship 5+ hours, get the cap</p>
					<p>everyone who ships 5 or more tracked hours gets one.</p>
				</div>
			</div>
		</div>
	</section>

	<section class="rules wrap" id="rules">
		<div class="ask">
			<h2>the rules</h2>
			<p class="headline">
				ship any software project, <em>at least 5 hours long</em>, with a <em>playable url</em> and
				a <em>github link</em>.
			</p>
			<a class="btn" class:quiet={view.phase === 'done'} href="/hackathon/submit">Submit</a>
		</div>
		<div class="card">
			<div class="sewn">
				<dl>
					<dt>who</dt>
					<dd>ages 13 to 18, signed up on fjording.hackclub.com</dd>
					<dt>who picks</dt>
					<dd>the best projects are chosen by a vote run by Hack Club HQ</dd>
					<dt>stuck?</dt>
					<dd>ask in <a class="chan" href="https://hackclub.slack.com/app_redirect?channel=fjording-help">#fjording-help</a></dd>
				</dl>
			</div>
		</div>
	</section>

	<Shore />
</div>
