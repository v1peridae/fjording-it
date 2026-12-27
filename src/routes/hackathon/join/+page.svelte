<script lang="ts">
	import { CHALLENGE_SPAN } from '#lib/hackathon.ts';
	import PublicNav from '../PublicNav.svelte';
	import Shore from '../Shore.svelte';
	import type { PageProps } from './$types';
	import '../hackathon.css';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>join · fjording it</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="hackathon submit-page">
	<div class="clouds" aria-hidden="true">
		<img class="left" src="/clouds/cloud-left.webp" width="1040" height="156" alt="" />
		<img class="right" src="/clouds/cloud-right.webp" width="809" height="147" alt="" />
	</div>
	<div class="topbar wrap">
		<PublicNav home="/" links={[{ href: '/hackathon#rules', label: 'rules' }]} label={data.label} />
	</div>
	<header class="submit-hero">
		<div class="wrap">
			<h1 class="ask">do you want to join the northern challenge?</h1>
		</div>
	</header>
	<main class="wrap formwrap">
		<form class="formcard join-ask" method="POST">
			{#if form?.error}<p class="banner ask" role="alert">{form.error}</p>{/if}
			<p>{CHALLENGE_SPAN}. you can set up a project now or come back to it.</p>
			<p class="prizes">
				code for 5 hours and we send you a cap. the top 5 projects, picked by HQ, each get $300 toward a flight to norway once you get your ticket.
			</p>
			<div class="ask">
				<button class="btn" name="choice" value="in" type="submit">yes</button>
				<button class="later-btn" name="choice" value="later" type="submit">not now</button>
			</div>
		</form>
	</main>
	<Shore />
</div>
