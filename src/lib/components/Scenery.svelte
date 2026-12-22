<script lang="ts">
	/**
	 * A painted cut-out (cliffs, islands). At night the same file is graded to
	 * moonlight: a blue wash multiplied over the paint. The whole group is then
	 * cut back to the painting's outline over a dark base, so no pale rim shows.
	 */
	type Props = { src: string; width: number; height: number; class?: string };
	let { src, width, height, class: klass = '' }: Props = $props();
</script>

<div class="isolate dark:bg-[#16232c] dark:mask-(image:--art) dark:mask-size-[100%_100%] {klass}" style:--art="url({src})">
	<img {src} alt="" {width} {height} class="block w-full max-w-none dark:saturate-[0.8]" />
	<div class="absolute inset-0 hidden bg-linear-to-b from-[#7f9fc6] to-[#466690] mix-blend-multiply dark:block"></div>
</div>
