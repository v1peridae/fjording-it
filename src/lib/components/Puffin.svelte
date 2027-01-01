<script lang="ts">
	import { skinClass } from '#lib/skins.js';
	import { POKE_LINES } from '#lib/config.js';

	type Props = {
		skin?: string | null;
		label: string;
		/** Seconds for one trip across the pond and back. */
		duration?: number;
		delay?: number;
		/** Only your own puffin answers when poked. */
		pokeable?: boolean;
	};
	let { skin = null, label, duration = 60, delay = 0, pokeable = false }: Props = $props();

	let said = $state('');
	let last = -1;
	let timer: ReturnType<typeof setTimeout> | undefined;

	function poke() {
		let i = Math.floor(Math.random() * POKE_LINES.length);
		if (i === last) i = (i + 1) % POKE_LINES.length;
		last = i;
		said = POKE_LINES[i];
		clearTimeout(timer);
		timer = setTimeout(() => (said = ''), 3200);
	}
</script>

<!-- Joy's puffin waddles to the far side of the pond and back, turning round at each end. -->
<div
	class="puffin absolute bottom-0 left-0 aspect-[181/114] w-[var(--puffin-w,min(181px,100%))] motion-reduce:animate-none motion-reduce:[translate:calc(100cqw-100%)_0]"
	style:--trip="{duration}s"
	style:animation-delay="{delay}s"
>
	{#if said}
		<p
			role="status"
			class="absolute bottom-[calc(100%+6px)] left-1/2 w-max max-w-[220px] -translate-x-1/2 rounded-xl border-2 border-neutral-200 bg-neutral-0 px-3 py-1.5 font-averia text-[14px] leading-snug text-neutral-1000 shadow-card after:absolute after:top-full after:left-1/2 after:size-2.5 after:-translate-x-1/2 after:-translate-y-1/2 after:rotate-45 after:border-r-2 after:border-b-2 after:border-neutral-200 after:bg-neutral-0"
		>
			{said}
		</p>
	{/if}
	<svelte:element
		this={pokeable ? 'button' : 'div'}
		type={pokeable ? 'button' : undefined}
		role={pokeable ? undefined : 'img'}
		aria-label={pokeable ? `Poke ${label}` : label}
		title={label}
		onclick={pokeable ? poke : undefined}
		class={[
			'relative block size-full animate-[waddle-bob_1.1s_ease-in-out_infinite] motion-reduce:animate-none dark:brightness-[0.82]',
			pokeable && 'cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-snow'
		]}
		style:animation-delay="{delay}s"
	>
		<img
			src="/puffin/swim-right.webp"
			alt=""
			width="181"
			height="114"
			draggable="false"
			class="face-right absolute inset-0 block size-full select-none {skinClass(skin)}"
			style:animation-delay="{delay}s"
		/>
		<img
			src="/puffin/swim-left.webp"
			alt=""
			width="181"
			height="114"
			draggable="false"
			class="face-left absolute inset-0 block size-full select-none {skinClass(skin)}"
			style:animation-delay="{delay}s"
		/>
	</svelte:element>
</div>

<style>
	.puffin {
		animation: waddle var(--trip) linear infinite;
	}
	.face-right {
		animation: face-right var(--trip) step-end infinite;
	}
	.face-left {
		animation: face-left var(--trip) step-end infinite;
	}
	@keyframes waddle {
		0% {
			translate: 0 0;
		}
		50% {
			translate: calc(100cqw - 100%) 0;
		}
		100% {
			translate: 0 0;
		}
	}
	@keyframes face-right {
		0% {
			opacity: 1;
		}
		50% {
			opacity: 0;
		}
	}
	@keyframes face-left {
		0% {
			opacity: 0;
		}
		50% {
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.puffin,
		.face-right,
		.face-left {
			animation: none;
		}
		.face-right {
			opacity: 0;
		}
	}
</style>
