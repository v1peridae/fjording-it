<script lang="ts">
	import { tick, untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { page } from '$app/state';
	import Clouds from '#lib/components/Clouds.svelte';
	import Nav from '#lib/components/Nav.svelte';
	import Pond from '#lib/components/Pond.svelte';
	import { saveTheme, THEME_COLOR, type Theme } from '#lib/theme.js';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const path = $derived(page.url.pathname);
	const clouds = $derived(path === '/home' || path === '/explore');

	// Only the first value matters: after that the switch in the nav is in charge.
	let theme = $state<Theme>(untrack(() => data.theme));
	const deviceDark = new MediaQuery('(prefers-color-scheme: dark)', false);
	const dark = $derived(theme === 'system' ? deviceDark.current : theme === 'dark');

	function toggleTheme() {
		const next = dark ? 'light' : 'dark';
		// Choosing what the device already uses goes back to following it.
		const value: Theme = (next === 'dark') === deviceDark.current ? 'system' : next;
		saveTheme(value);

		if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
			theme = value;
			return;
		}
		const fade = document.startViewTransition(async () => {
			theme = value;
			await tick();
		});
		// The browser skips the fade if the tab is hidden mid-switch. The mode still changes.
		fade.ready.catch(() => {});
	}
</script>

<svelte:head>
	{#if theme === 'system'}
		<meta name="theme-color" media="(prefers-color-scheme: light)" content={THEME_COLOR.light} />
		<meta name="theme-color" media="(prefers-color-scheme: dark)" content={THEME_COLOR.dark} />
	{:else}
		<meta name="theme-color" content={THEME_COLOR[theme]} />
	{/if}
</svelte:head>

<div
	data-theme={theme}
	class="relative isolate flex min-h-dvh flex-col overflow-x-clip bg-neutral-100 font-averia leading-normal text-neutral-1000 caret-green-600 accent-green-600 selection:bg-blue-200/60 selection:text-neutral-1000 dark:selection:bg-blue-200 dark:selection:text-night"
>
	{#if clouds}
		<Clouds />
	{/if}
	<Nav admin={data.me.admin} {dark} ontoggletheme={toggleTheme} />
	<main class="relative z-10 mx-auto w-full max-w-[1440px] flex-1 px-5 pt-6 pb-24 md:px-20 md:pt-8">
		{@render children()}
	</main>
	<Pond {...data.pond} />
</div>
