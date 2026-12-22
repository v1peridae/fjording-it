<script lang="ts">
	import { page } from '$app/state';
	import StitchIcon from './StitchIcon.svelte';

	type Props = {
		admin?: boolean;
		/** Whether dark mode is showing right now, chosen or from the device. */
		dark?: boolean;
		ontoggletheme: () => void;
	};
	let { admin = false, dark = false, ontoggletheme }: Props = $props();

	const links = $derived([
		{ href: '/home', label: 'Home' },
		{ href: '/explore', label: 'Explore' },
		{ href: '/guides', label: 'Guides' },
		{ href: '/shop', label: 'Shop' },
		...(admin ? [{ href: '/admin', label: 'Review' }] : [])
	]);

	const current = (href: string) =>
		page.url.pathname === href || page.url.pathname.startsWith(`${href}/`) ||
		(href === '/home' && page.url.pathname.startsWith('/projects'));
</script>

<nav
	class="relative z-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 pt-6 font-display text-neutral-1000 md:px-20 md:pt-10"
>
	<a href="/home" class="text-[34px] font-medium italic md:text-[45px]">Fjording</a>
	<!-- Narrow screens put the links on their own row, under the logo and the light switch. -->
	<div class="order-3 flex w-full flex-wrap items-center gap-x-5 gap-y-1 text-[22px] md:gap-x-7 md:text-[30px] lg:order-2 lg:ml-auto lg:w-auto xl:gap-x-10 xl:text-[36px]">
		{#each links as link (link.href)}
			<a
				href={link.href}
				class={['transition-opacity hover:opacity-70', current(link.href) && 'wavy']}
				aria-current={current(link.href) ? 'page' : undefined}>{link.label}</a
			>
		{/each}
	</div>
	<!-- The icon is picked in CSS so it's right on first paint, before the device's setting is known here. -->
	<button
		type="button"
		role="switch"
		aria-checked={dark}
		aria-label="Dark mode"
		title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
		class="order-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-neutral-1000 lg:order-3 lg:-ml-2"
		onclick={ontoggletheme}
	>
		<span class="dark:hidden"><StitchIcon name="moon" size={28} class="block" /></span>
		<span class="hidden dark:block"><StitchIcon name="sun" size={28} class="block" /></span>
	</button>
</nav>
