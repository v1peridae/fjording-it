<script lang="ts">
	import Nav from '#lib/components/Nav.svelte';
	import Pond from '#lib/components/Pond.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<div class="flex min-h-dvh flex-col bg-mist bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--color-sky)_55%,var(--color-glacier)),var(--color-mist)_520px)] font-averia leading-normal text-coal caret-sea accent-sea selection:bg-glacier selection:text-coal">
	<Nav admin={data.me.admin} />
	<main class="mx-auto w-full max-w-[1440px] px-5 pt-6 pb-24 md:px-20 md:pt-8">
		{@render children()}
	</main>
	<p class="mx-auto w-full max-w-[1440px] px-5 pb-16 text-[13px] font-light text-stone md:px-20">
		Swan photo by <a class="underline decoration-sea underline-offset-2" href="https://commons.wikimedia.org/wiki/User:Sanchezn" target="_blank" rel="noreferrer">Sanchezn</a>,
		cut out from <a class="underline decoration-sea underline-offset-2" href="https://commons.wikimedia.org/wiki/File:CygneVaires.jpg" target="_blank" rel="noreferrer">the original on Wikimedia Commons</a>,
		<a class="underline decoration-sea underline-offset-2" href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>.
	</p>
	<Pond {...data.pond} />
</div>
