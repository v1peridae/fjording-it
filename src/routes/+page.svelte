<script lang="ts">
	import { enhance } from '$app/forms';
	import Clouds from '#lib/components/Clouds.svelte';
	import Scenery from '#lib/components/Scenery.svelte';
	import Waves from '#lib/components/Waves.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let sending = $state(false);

	const entry = $derived('entry' in data);
</script>

<svelte:head>
	<title>Fjording</title>
	<meta name="description" content="Code passion projects, get prizes, and come to a fjord in Norway this April. A Hack Club program for teens." />
</svelte:head>

<!-- The landing page from Joy's design: the stitched wordmark over the fjord. -->
<div
	data-theme={data.theme}
	class="relative isolate flex min-h-dvh flex-col overflow-x-clip bg-neutral-100 font-display leading-normal text-neutral-1000 selection:bg-blue-200/60"
>
	<Clouds />
	<header class="relative z-10 flex items-center justify-end px-5 pt-5 md:px-10 md:pt-8">
		{#if entry || !('signedIn' in data) || !data.signedIn}
			<a href="/auth/login" class="flex items-center gap-2 text-[20px] italic opacity-75 transition-opacity hover:opacity-100">
				Log in <img src="/icons/chevrons-right.svg" alt="" width="22" height="22" class="icon-ink" />
			</a>
		{:else}
			<a href="/home" class="flex items-center gap-2 text-[20px] italic opacity-75 transition-opacity hover:opacity-100">
				Your projects <img src="/icons/chevrons-right.svg" alt="" width="22" height="22" class="icon-ink" />
			</a>
		{/if}
	</header>

	<main class="relative z-10 mx-auto flex w-full max-w-[1100px] flex-col items-center px-5 pt-8 text-center md:pt-14">
		<p class="text-[18px] leading-snug italic md:text-[24px]">Code passion projects. Get prizes. Come to Norway this April.</p>
		<h1 class="mt-4 w-full md:mt-6">
			<Wordmark variant="stitch" class="mx-auto w-[min(100%,760px)] text-green-600" />
		</h1>

		<div class="mt-8 w-full max-w-[420px] font-averia">
			{#if 'entry' in data}
				{#if data.notInvited}
					<p class="rounded-2xl bg-neutral-0/90 px-5 py-3 text-[18px] shadow-card">
						This beta is invite-only :) Please let @lou know if you're facing any issues!
					</p>
				{:else}
					{#if data.signedOut}<p class="mb-2 text-[18px]">You're signed out.</p>{/if}
					<a
						href="/auth/login"
						class="inline-flex items-center gap-2 rounded-full bg-neutral-0 px-6 py-3 text-[17px] italic shadow-card transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-1000"
						>Sign in with your Hack Club account <span aria-hidden="true">→</span></a
					>
				{/if}
			{:else if form?.success}
				<p class="rounded-full bg-neutral-0 px-6 py-3 text-[17px] shadow-card">You're in! Keep an eye on your inbox.</p>
			{:else}
				<form
					method="POST"
					class="flex items-center rounded-full bg-neutral-0 p-1.5 ps-5 shadow-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-neutral-1000"
					use:enhance={() => {
						sending = true;
						return async ({ update }) => {
							await update();
							sending = false;
						};
					}}
				>
					<input
						type="email"
						name="email"
						placeholder="Enter your email to get started"
						aria-label="Your email"
						autocomplete="email"
						maxlength="254"
						value={form?.email ?? ''}
						required
						class="min-w-0 flex-1 bg-transparent text-[16px] italic outline-none placeholder:text-neutral-1000/70"
					/>
					<div class="absolute -left-[9999px]" aria-hidden="true">
						<input type="text" name="website" tabindex="-1" autocomplete="off" />
					</div>
					<button
						disabled={sending}
						aria-label="Sign up"
						class="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-neutral-1000 text-neutral-0 disabled:cursor-wait disabled:opacity-60"
						>→</button
					>
				</form>
				{#if form?.error}
					<p class="mt-2 text-[14px] text-rust">{form.error}</p>
				{:else if 'signups' in data && data.signups !== null}
					<p class="mt-3 text-[16px]">{data.signups}/2000 sign ups to launch</p>
				{/if}
			{/if}
		</div>
	</main>

	<!-- Joy's cliffs and river, with the pond's water topper behind them. -->
	<div aria-hidden="true" class="pointer-events-none relative mt-auto aspect-[1440/500] w-[max(100%,760px)] self-center [container-type:inline-size]">
		<div class="absolute inset-x-0 bottom-0 h-[55%] bg-water"></div>
		<div class="absolute inset-x-0 bottom-[54%] h-[20%] [--u:calc(100cqw/1440)]"><Waves class="h-full" /></div>
		<Scenery src="/pond/fjord-cliffs.webp" width={2880} height={1275} class="absolute bottom-0 left-0 w-full" />
	</div>
	<p class="absolute inset-x-0 bottom-3 z-10 text-center font-averia text-[13px] text-snow italic">
		Made with love by
		<a href="https://hackclub.slack.com/team/U0AA446NTJA" class="underline underline-offset-2 hover:text-white">@johnny</a>,
		<a href="https://hackclub.slack.com/team/U06EMBJH71S" class="underline underline-offset-2 hover:text-white">@lou</a> and
		<a href="https://hackclub.slack.com/team/U09G78T3MM2" class="underline underline-offset-2 hover:text-white">Joy</a> from Hack Club
	</p>
</div>
