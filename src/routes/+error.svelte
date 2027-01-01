<script lang="ts">
	import { page } from '$app/state';
	import Wordmark from '#lib/components/Wordmark.svelte';

	const notFound = $derived(page.status === 404);
	const reason = $derived(notFound ? 'Page not found' : page.error?.message || 'Something went wrong');
</script>

<svelte:head>
	<title>{notFound ? 'Not found' : 'Error'} · Fjording</title>
</svelte:head>

<!-- Follows the device's light or dark setting: the nav's switch isn't on this page. -->
<div
	data-theme="system"
	class="flex min-h-dvh flex-col bg-neutral-100 font-display leading-normal text-neutral-1000"
>
	<header class="px-5 pt-6 md:px-20 md:pt-10">
		<a href="/home" class="inline-block rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-1000">
			<Wordmark class="w-[150px] md:w-[210px]" />
		</a>
	</header>
	<main class="m-auto flex flex-col items-center gap-1 px-5 pb-24 text-center">
		<img
			src="/puffin/questioning.webp"
			alt="A puffin tilting its head, puzzled"
			width="193"
			height="237"
			class="mb-3 h-auto w-[150px] md:w-[193px] dark:brightness-[0.9]"
		/>
		<h1 class="text-[24px] leading-tight font-medium md:text-[28px]">Well, this is awkward.</h1>
		<p class="text-[16px] font-light">
			{notFound ? "We couldn't find the page you were looking for." : 'We hit an error while trying to load this page.'}
		</p>
		<p class="text-[14px] font-light italic opacity-75">{page.status}: {reason}</p>
		<a
			href="/home"
			class="mt-5 rounded-[15px] border-2 border-neutral-200 bg-wood px-5 py-2.5 font-averia text-[18px] leading-5 text-snow shadow-card transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brown-400"
			>Back to your projects</a
		>
	</main>
</div>
