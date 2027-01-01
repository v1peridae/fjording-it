<script lang="ts">
	import { enhance } from '$app/forms';
	import Field from './Field.svelte';

	type Props = { error?: string; values?: { title?: string; lapse?: string; hours?: string; body?: string } };
	let { error, values = {} }: Props = $props();

	let dialog: HTMLDialogElement;
	let sending = $state(false);

	export function show() {
		dialog.showModal();
	}
</script>

<dialog
	bind:this={dialog}
	class="m-auto w-[min(560px,calc(100vw-32px))] rounded-[20px] border-2 border-neutral-200 bg-neutral-0 p-0 font-averia text-neutral-1000 shadow-card backdrop:bg-night/50 dark:backdrop:bg-night/75"
	closedby="any"
>
	<form
		method="POST"
		action="?/art"
		class="flex flex-col gap-[5px] p-7"
		use:enhance={() => {
			sending = true;
			return async ({ result, update }) => {
				await update();
				sending = false;
				if (result.type === 'success') dialog.close();
			};
		}}
	>
		<h2 class="mb-1 text-[40px] leading-[55px] font-bold tracking-[-1.6px] italic">Add Art Log</h2>
		<p class="mb-3 text-[16px] leading-tight font-light">
			Recorded art time on <a class="underline" href="https://lapse.hackclub.com" target="_blank" rel="noreferrer">Lapse</a>? Log it here so
			it counts toward Norway. Paste the link to the timelapse itself. A reviewer watches it before the hours are approved, so log the time the video shows.
		</p>
		<Field label="What did you make?" name="title" required maxlength={100} placeholder="Sprites for the puffin" value={values.title} />
		<Field label="Lapse link" name="lapse" type="url" required pattern="https://([^\/]+\.)?lapse\.hackclub\.com/.+" title="A link to your timelapse on lapse.hackclub.com" placeholder="https://lapse.hackclub.com/..." value={values.lapse} />
		<Field label="Hours" name="hours" type="number" required min="0.1" max="24" step="0.1" placeholder="1.5" value={values.hours} />
		<label class="flex flex-col gap-[5px] text-[17px] leading-none font-light">
			Notes (optional)
			<textarea
				name="body"
				maxlength="5000"
				rows="3"
				class="rounded-[15px] border border-neutral-1000 bg-neutral-0 dark:border-neutral-1000/50 dark:bg-neutral-100 px-[15px] py-[10px] text-[17px] leading-tight placeholder:text-neutral-1000/60"
				placeholder="What did you draw, model or animate?">{values.body ?? ''}</textarea
			>
		</label>
		{#if error}<p class="text-[15px] text-rust">{error}</p>{/if}
		<div class="mt-3 flex justify-end gap-3">
			<button type="button" class="cursor-pointer px-3 text-[18px] text-brown-400 underline" onclick={() => dialog.close()}>Cancel</button>
			<button disabled={sending} class="cursor-pointer rounded-[20px] border-2 border-neutral-200 bg-wood px-6 py-2.5 text-[23px] leading-[27.5px] text-snow shadow-card disabled:opacity-60"
				>Log it</button
			>
		</div>
	</form>
</dialog>
