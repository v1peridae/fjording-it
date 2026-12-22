<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import ModalCard from '#lib/components/ModalCard.svelte';
	import Field from '#lib/components/Field.svelte';
	import Checkbox from '#lib/components/Checkbox.svelte';
	import StitchIcon from '#lib/components/StitchIcon.svelte';
	import { HACK_CLUB_PRIVACY } from '#lib/config.js';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let step = $state<1 | 2>(1);
	let sending = $state(false);
	let stepOne = $state<HTMLFieldSetElement>();
	let hardware = $state(untrack(() => data.hardware));

	const v = $derived({ ...data.defaults, ...(form ?? {}) });
	const total = $derived(Math.round((data.newCode + data.newArt) * 10) / 10);

	function next() {
		const fields = [...(stepOne?.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select') ?? [])];
		if (fields.every((f) => f.reportValidity())) {
			step = 2;
			scrollTo({ top: 0, behavior: 'smooth' });
		}
	}
</script>

<svelte:head>
	<title>Ship {data.project.title} · Fjording</title>
</svelte:head>

{#snippet heading(text: string)}
	<div>
		<h2 class="font-display text-[32px] leading-[55px] font-medium italic md:text-[40px]">{text}</h2>
		<hr class="h-0.5 border-0 bg-neutral-200" />
	</div>
{/snippet}

<ModalCard back="/projects/{data.project.id}" backLabel="Back to {data.project.title}">
	<form
		method="POST"
		class="flex flex-col gap-8 px-5 pb-10 md:px-[35px]"
		use:enhance={() => {
			sending = true;
			return async ({ update }) => {
				await update({ reset: false });
				sending = false;
			};
		}}
	>
		<h1 class="-mt-6 text-center text-[56px] leading-[55px] font-bold tracking-[-0.04em] md:text-[67px]">Ship</h1>

		{#if data.blockers.length}
			<div class="rounded-[15px] border-2 border-rust px-[15px] py-3 text-[17px]">
				<p class="text-[22px] font-bold">Before you can ship</p>
				<ul class="ms-6 list-disc font-light">
					{#each data.blockers as blocker (blocker)}<li>{blocker}</li>{/each}
				</ul>
				<p class="mt-2 font-light">
					Changed something on Hack Club Auth? <a class="underline" href="/auth/login?refresh" data-sveltekit-reload>Refresh my details</a>
				</p>
			</div>
		{/if}

		<fieldset bind:this={stepOne} hidden={step !== 1} class="contents">
			<div class="grid gap-x-[19px] gap-y-8 md:grid-cols-2">
				<div class="flex flex-col gap-3">
					{@render heading('Verify information')}
					<div class="flex flex-col gap-[7px] rounded-[20px] bg-neutral-100 p-[15px]">
						<p class="text-[35px] leading-none font-bold break-words">{data.project.title}</p>
						<p class="text-[17px] leading-none font-light whitespace-pre-line">{data.project.description}</p>
						<div class="flex flex-col gap-[7px] rounded-[10px] bg-neutral-0 p-[5px] text-[17px] leading-none font-light">
							<div class="grid grid-cols-2 gap-[7px] bg-neutral-100"><span>Hackatime project</span><span>Hours</span></div>
							{#each data.rows as row (row.name)}
								<div class="grid grid-cols-2 gap-[7px]"><span class="break-all">{row.name}</span><span>{row.hours} total</span></div>
							{:else}
								<p class="text-brown-400 italic">No Hackatime projects linked.</p>
							{/each}
							<div class="grid grid-cols-2 gap-[7px]"><span>Art logs (Lapse)</span><span>{data.newArt} new</span></div>
							<div class="grid grid-cols-2 gap-[7px] border-t border-neutral-200 pt-[5px] font-normal">
								<span>Shipping now</span><span>{total} hrs ({data.newCode} code, {data.newArt} art)</span>
							</div>
						</div>
					</div>
				</div>

				<div class="flex flex-col gap-3">
					{@render heading('Add information')}
					<div class="flex flex-col gap-[5px]">
						<Field label="Github username" name="github" required placeholder="username (ignore @ symbol!)" value={v.github} />
						<Field label="Repository URL" name="repo" type="url" required placeholder="github.com/..." value={v.repo} />
						<Field
							label={hardware ? 'Link to demo' : 'Link to playable project'}
							name="demo"
							type="url"
							required
							placeholder={hardware ? 'video, photos, KiCanvas link, ...' : 'itch.io, deployed link, ...'}
							value={v.demo}
						/>
						<label class="flex flex-col gap-[5px] text-[17px] leading-none font-light">
							Challenge/Quest?
							<span class="relative flex overflow-hidden rounded-[15px] border border-neutral-1000 bg-neutral-0 dark:border-neutral-1000/50 dark:bg-neutral-100 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-brown-400">
								<select name="quest" class="min-w-0 flex-1 cursor-pointer appearance-none bg-transparent px-[15px] py-[10px] text-[17px] leading-none outline-none">
									<option value="">N/A</option>
									{#each data.quests as quest (quest)}<option selected={v.quest === quest}>{quest}</option>{/each}
								</select>
								<span class="pointer-events-none grid w-[57px] place-items-center border-l border-neutral-1000 bg-neutral-100 dark:border-neutral-1000/50 dark:bg-neutral-200"><img src="/icons/chevron-down.svg" alt="" width="20" height="20" class="icon-ink" /></span>
							</span>
						</label>
						<div class="mt-3 text-[17px] font-light">
							<Checkbox
								name="hardware"
								bind:checked={hardware}
								label="This is a hardware project"
								description="Adds the hardware requirements to the checklist below."
							/>
						</div>
					</div>
				</div>
			</div>

			<!-- The design sets this in neutral-0 on neutral-200, which can't be read; dark text keeps the look. -->
			<div class="rounded-[15px] bg-neutral-200 p-[15px]">
				<p class="text-[30px] leading-none font-bold tracking-[-0.04em]">
					Pre-submission Checklist{#if hardware}<span class="ms-2 text-[20px] font-light tracking-normal text-brown-400">for hardware</span>{/if}
				</p>
				<div class="mt-2 flex flex-col gap-2 text-[17px] font-light">
					{#each data.checklist[hardware ? 'hardware' : 'software'] as item (item.value)}
						<Checkbox name="checklist" value={item.value} required label={item.label} description={item.description} />
					{/each}
				</div>
			</div>

			<div class="flex justify-end">
				<button
					type="button"
					onclick={next}
					disabled={data.blockers.length > 0}
					class="h-[52px] w-[115px] cursor-pointer rounded-[20px] border-2 border-neutral-200 bg-neutral-100 dark:bg-neutral-200 text-[23px] leading-[27.5px] text-neutral-1000 shadow-card active:translate-y-0.5 active:shadow-[0_2px_0_0_var(--color-ledge)] disabled:cursor-not-allowed disabled:opacity-40"
					>NEXT</button
				>
			</div>
		</fieldset>

		{#if step === 2}
			<div class="grid gap-x-[14px] gap-y-8 md:grid-cols-2">
				<div class="flex flex-col gap-3 md:mt-[-10px]">
					{@render heading('Additional Information')}
					<div class="flex flex-col gap-[5px]">
						<Field label="First name" name="first" required autocomplete="given-name" placeholder="Your first name..." value={v.first} />
						<Field label="Last name" name="last" required autocomplete="family-name" placeholder="Your last name..." value={v.last} />
						<Field label="Email" name="email" type="email" required autocomplete="email" placeholder="youremail@email.com" value={v.email} />
						<Field
							label="Birthday"
							name="birthday"
							type="date"
							required
							autocomplete="bday"
							value={v.birthday}
							inputClass="[&::-webkit-calendar-picker-indicator]:hidden"
						>
							{#snippet after()}
								<button
									type="button"
									aria-label="Open calendar"
									class="grid w-[57px] cursor-pointer place-items-center border-l border-neutral-1000 bg-neutral-100 dark:border-neutral-1000/50 dark:bg-neutral-200"
									onclick={(e) => e.currentTarget.parentElement?.querySelector('input')?.showPicker?.()}
								>
									<StitchIcon name="calendar" size={22} class="text-neutral-1000" />
								</button>
							{/snippet}
						</Field>
					</div>
				</div>

				<div class="flex flex-col gap-[21px]">
					<div class="flex flex-col gap-[7px] rounded-[20px] bg-neutral-100 p-[15px]">
						<p class="text-[22px] leading-none font-bold">Why do we ask for this information?</p>
						<p class="text-[16px] leading-tight font-light">
							Hack Club is a nonprofit, and every program like this one has to show that real teenagers built real projects.
							We use your name, email and birthday to check that, and your address to mail you anything you win. We never sell it
							or use it for anything else. Leave it out and you can still build, but we won't be able to send you prizes. Read
							Hack Club's privacy policy <a class="underline" href={HACK_CLUB_PRIVACY} target="_blank" rel="noreferrer">here</a>.
						</p>
					</div>
					<div class="relative">
						<div class="rounded-[15px] bg-neutral-200 p-[15px] pb-6">
							<p class="text-[22px] leading-none font-bold tracking-[-0.04em]">
								Shipping address (from <a class="underline" href={data.manageAddresses} target="_blank" rel="noreferrer">Hack Club Auth</a>)
							</p>
							{#if data.address}
								<p class="mt-1 text-[17px] leading-none font-light">Primary address:</p>
								<ul class="ms-6 list-disc text-[17px] leading-tight font-light">
									<li>{data.address.line_1}{data.address.line_2 ? `, ${data.address.line_2}` : ''}</li>
									<li>{data.address.city}{data.address.state ? `, ${data.address.state}` : ''} {data.address.postal_code ?? ''}</li>
									<li>{data.address.country}</li>
								</ul>
							{:else}
								<p class="mt-1 text-[17px] font-light">No address on file yet. Add one on Hack Club Auth, then <a class="underline" href="/auth/login?refresh" data-sveltekit-reload>refresh my details</a>.</p>
							{/if}
						</div>
						<a
							href={data.manageAddresses}
							target="_blank"
							rel="noreferrer"
							class="absolute right-[22px] -bottom-3 rounded-[11px] border-2 border-neutral-1000 bg-neutral-0 px-2.5 py-[5px] text-[13px] leading-none text-neutral-1000/70 italic hover:text-neutral-1000"
							>Manage addresses →</a
						>
					</div>
				</div>
			</div>

			{#if form?.message}<p class="text-right text-[17px] text-rust">{form.message}</p>{/if}

			<div class="flex items-center justify-end gap-5">
				<button type="button" class="cursor-pointer text-[18px] text-brown-400 underline" onclick={() => (step = 1)}>Back</button>
				<button
					disabled={sending}
					class="h-[52px] w-[115px] cursor-pointer rounded-[20px] border-2 border-neutral-200 bg-neutral-100 dark:bg-neutral-200 text-[23px] leading-[27.5px] text-neutral-1000 shadow-card active:translate-y-0.5 active:shadow-[0_2px_0_0_var(--color-ledge)] disabled:cursor-wait disabled:opacity-60"
					>SHIP</button
				>
			</div>
		{/if}
	</form>
</ModalCard>
