<script lang="ts">
	import { skinClass } from '#lib/skins.js';

	let {
		skin = null,
		label,
		duration = 60,
		delay = 0
	}: { skin?: string | null; label: string; duration?: number; delay?: number } = $props();
</script>

<div
	class="absolute bottom-0 left-0 aspect-[464/324] w-[var(--swan-w,min(232px,100%))] animate-[swim_var(--swim)_linear_infinite] motion-reduce:animate-none motion-reduce:[translate:calc(100cqw-100%)_0]"
	style:--swim="{duration}s"
	style:animation-delay="{delay}s"
	role="img"
	aria-label={label}
	title={label}
>
	<div class="size-full dark:brightness-[0.82] animate-[bob_3.2s_ease-in-out_infinite] motion-reduce:animate-none">
		<img
			src="/pond/swan.webp"
			alt=""
			width="464"
			height="324"
			draggable="false"
			class="block size-full select-none {skinClass(skin)}"
		/>
	</div>
</div>
