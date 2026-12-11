<script lang="ts">
	import { page } from '$app/state';

	let { admin = false }: { admin?: boolean } = $props();

	const links = $derived([
		...(admin ? [{ href: '/admin', label: 'Review' }] : []),
		{ href: '/shop', label: 'Shop' }
	]);
</script>

<nav class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 pt-6 md:px-20 md:pt-10">
	<a href="/home" class="text-[34px] font-bold text-charcoal italic md:text-[45px]">Fjording</a>
	<div class="flex items-center gap-4 text-[22px] md:gap-6 md:text-[36px]">
		{#each links as link (link.href)}
			<a
				href={link.href}
				class={['transition-colors hover:text-sea', page.url.pathname.startsWith(link.href) && 'wavy']}
				aria-current={page.url.pathname.startsWith(link.href) ? 'page' : undefined}>{link.label}</a
			>
		{/each}
	</div>
</nav>
