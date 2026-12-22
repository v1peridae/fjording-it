<script lang="ts">
	import StitchedCard from '#lib/components/StitchedCard.svelte';
	import {
		GOAL_HOURS,
		MIN_SHIP_HOURS,
		PROGRAM_START,
		SHIP_CHECKLIST,
		SHOP_OPEN,
		THREADS_PER_HOUR
	} from '#lib/config.js';

	const start = new Date(`${PROGRAM_START}T00:00:00Z`).toLocaleDateString('en-US', {
		month: 'long',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	});
	const hours = (n: number) => `${n} hour${n === 1 ? '' : 's'}`;

	const steps = [
		{ title: 'Build', body: 'Make something real: an app, a game, a tool, a board. It has to be open source.' },
		{ title: 'Log time', body: `Code time comes from Hackatime. Art time comes from Lapse timelapses.` },
		{ title: 'Stitch', body: 'Write journal entries ("stitches") as you go, with screenshots.' },
		{ title: 'Ship', body: 'Submit the project with its repo and a demo anyone can try.' },
		{ title: 'Get reviewed', body: `A person checks it and approves your hours. ${GOAL_HOURS} approved hours earns your place.` }
	];

	const sections = [
		{ id: 'how', label: 'How it works' },
		{ id: 'time', label: 'Logging time' },
		{ id: 'journals', label: 'Journals' },
		{ id: 'shipping', label: 'Shipping' },
		{ id: 'review', label: 'Review' },
		{ id: 'threads', label: 'Threads and swans' },
		{ id: 'faq', label: 'FAQ' },
		{ id: 'credits', label: 'Credits' }
	];

	const faq = [
		{
			q: `Why don't my Hackatime hours from before ${start} count?`,
			a: `Fjording counts time from ${start}, when the program started. Anything Hackatime logged before then stays on Hackatime but doesn't count here.`
		},
		{
			q: 'Can I keep working on a project I started before Fjording?',
			a: `Yes. Link its Hackatime project and keep going. Only the time logged since ${start} counts toward Norway.`
		},
		{
			q: 'Do I have to write journal entries?',
			a: "You can ship without them, but reviewers read your journal next to the repo and demo to understand where your hours went. A few honest entries with screenshots make that much easier."
		},
		{
			q: 'Can one Hackatime project count toward two Fjording projects?',
			a: 'No. Each Hackatime project can be linked to one of your Fjording projects, so the same hours are never counted twice.'
		},
		{
			q: 'What counts as art time?',
			a: 'Drawing, modelling and animating for your project, recorded with Lapse. Add the timelapse as an art log on the project page. Each timelapse can be logged once.'
		},
		{
			q: 'What are threads and swans for?',
			a: `Every approved hour pays out ${THREADS_PER_HOUR} threads. You can spend them on prizes in the shop, or on swans for the pond at the bottom of every page.`
		},
		{
			q: 'Where do I ask for help?',
			a: 'Ask in the Hack Club Slack, where fjorders and organisers hang out.'
		}
	];
</script>

<svelte:head>
	<title>Guides · Fjording</title>
</svelte:head>

<div class="font-display">
	<h1 class="text-[40px] leading-tight font-medium italic md:text-[56px]">Guides</h1>
	<p class="max-w-[720px] text-[20px] leading-snug font-light">
		Everything you need to go from an idea to a seat on the trip to a fjord in Norway in April 2027.
	</p>
</div>

<div class="mt-8 grid gap-8 md:grid-cols-[200px_1fr]">
	<nav aria-label="On this page" class="hidden md:block">
		<ul class="sticky top-6 flex flex-col gap-2 font-display text-[18px]">
			{#each sections as s (s.id)}
				<li><a href="#{s.id}" class="hover:underline">{s.label}</a></li>
			{/each}
		</ul>
	</nav>

	<div class="flex min-w-0 flex-col gap-10 text-[17px] leading-relaxed font-light">
		<section id="how" class="scroll-mt-6">
			<h2 class="font-display text-[30px] font-medium">How it works</h2>
			<ol class="mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-2">
				{#each steps as step, i (step.title)}
					<li>
						<StitchedCard stitch={i % 2 ? 'v' : 'x'} class="h-full" inner="flex h-full flex-col gap-1 p-6!">
							<p class="font-display text-[22px] font-medium italic">{i + 1}. {step.title}</p>
							<p class="text-[15px] leading-snug">{step.body}</p>
						</StitchedCard>
					</li>
				{/each}
			</ol>
			<p class="mt-4 max-w-[70ch]">
				Reach {GOAL_HOURS} approved hours to earn your place on the trip. Your stay in Norway is covered. Getting there is
				partly funded through travel help such as stipends, so it isn't a fully paid flight. Program details can still
				change, and this page will follow them.
			</p>
		</section>

		<section id="time" class="max-w-[70ch] scroll-mt-6">
			<h2 class="font-display text-[30px] font-medium">Logging time</h2>
			<h3 class="mt-3 font-bold">Code: Hackatime</h3>
			<p>
				Install <a class="underline" href="https://hackatime.hackclub.com" target="_blank" rel="noreferrer">Hackatime</a> in your editor.
				On your project page, pick the Hackatime projects that belong to it from the dropdown under the Ship button. Their hours
				add up. Only time logged since {start} counts.
			</p>
			<h3 class="mt-4 font-bold">Art: Lapse</h3>
			<p>
				Record drawing, modelling or animating with <a class="underline" href="https://lapse.hackclub.com" target="_blank" rel="noreferrer">Lapse</a>,
				then use <b class="font-bold">+ Add art log</b> on your project page and paste the link to the timelapse. Logs have to link to
				lapse.hackclub.com, and each timelapse can be logged once. A reviewer watches it before the hours are approved, so log the time
				the video shows.
			</p>
		</section>

		<section id="journals" class="max-w-[70ch] scroll-mt-6">
			<h2 class="font-display text-[30px] font-medium">Journals</h2>
			<p>
				Journal entries ("stitches") tell the story of your project. Write them in markdown, paste or drop screenshots straight in, and
				use the toolbar for headings, lists and links. Lists keep going when you press Enter, and Tab nests a bullet. Any Hackatime hours
				that aren't in an entry yet get attached to the next one you post.
			</p>
			<p class="mt-2">A good entry answers: what did you make since last time, what got in your way, and how did you get past it?</p>
		</section>

		<section id="shipping" class="max-w-[70ch] scroll-mt-6">
			<h2 class="font-display text-[30px] font-medium">Shipping</h2>
			<p>
				Shipping sends your project to a reviewer. Before you can ship, you need a verified Hack Club Auth account, a banner image and a
				short description on the project, and at least {hours(MIN_SHIP_HOURS)} of new time since the project's last ship. Shipping is
				open to teens aged 13 to 18.
			</p>
			<p class="mt-3 font-bold">The checklist for software projects:</p>
			<ul class="ms-6 list-disc">
				{#each SHIP_CHECKLIST.software as item (item.value)}
					<li>{item.label} {#if item.description}<span class="text-brown-400">{item.description}</span>{/if}</li>
				{/each}
			</ul>
			<p class="mt-3 font-bold">Hardware projects also need:</p>
			<ul class="ms-6 list-disc">
				{#each SHIP_CHECKLIST.hardware.filter((h) => !SHIP_CHECKLIST.software.some((s) => s.value === h.value)) as item (item.value)}
					<li>{item.label} {#if item.description}<span class="text-brown-400">{item.description}</span>{/if}</li>
				{/each}
			</ul>
		</section>

		<section id="review" class="max-w-[70ch] scroll-mt-6">
			<h2 class="font-display text-[30px] font-medium">Review</h2>
			<p>
				A person reviews every ship. They look at the repo, the demo, your journal and your hours, then approve them, approve fewer hours,
				ask for changes, or reject the ship. Whatever they decide, their note shows up on your project's timeline under Past Stitches. If
				they ask for changes, fix things up and ship again.
			</p>
		</section>

		<section id="threads" class="max-w-[70ch] scroll-mt-6">
			<h2 class="font-display text-[30px] font-medium">Threads and swans</h2>
			<p>
				Every approved hour pays out {THREADS_PER_HOUR} threads.
				{SHOP_OPEN ? 'Spend them on prizes in the Shop' : "The Shop is still being stocked, so they'll wait for you"}, or on swans in the
				pond at the bottom of every page. Use the bag to buy and wear swan skins, the arrows to send your swan to a friend's pond, and the
				gear to choose who can visit yours.
			</p>
		</section>

		<section id="faq" class="max-w-[70ch] scroll-mt-6">
			<h2 class="font-display text-[30px] font-medium">FAQ</h2>
			<div class="mt-3 flex flex-col gap-2">
				{#each faq as item (item.q)}
					<details class="group rounded-[15px] border-2 border-neutral-200 bg-neutral-0 px-5 py-3 shadow-card">
						<summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-normal [&::-webkit-details-marker]:hidden">
							{item.q}
							<img src="/icons/chevron-down.svg" alt="" width="24" height="24" class="icon-ink shrink-0 transition-transform group-open:rotate-180" />
						</summary>
						<p class="mt-2">{item.a}</p>
					</details>
				{/each}
			</div>
		</section>

		<section id="credits" class="max-w-[70ch] scroll-mt-6 text-[15px]">
			<h2 class="font-display text-[30px] font-medium">Credits</h2>
			<p>Fjording is a Hack Club program, made by @guac, @johnny and @lou.</p>
			<p class="mt-2">
				Swan photo by <a class="underline" href="https://commons.wikimedia.org/wiki/User:Sanchezn" target="_blank" rel="noreferrer">Sanchezn</a>,
				cut out from <a class="underline" href="https://commons.wikimedia.org/wiki/File:CygneVaires.jpg" target="_blank" rel="noreferrer">the original on Wikimedia Commons</a>,
				<a class="underline" href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>.
			</p>
			<p class="mt-2">Type is set in Averia Serif Libre and Fraunces, both under the SIL Open Font License.</p>
		</section>
	</div>
</div>
