<script lang="ts">
	import { hackatimeLinkMessage } from '#lib/hackatime-link.ts';
	import SubmitterStatus from '#lib/SubmitterStatus.svelte';
	import PublicNav from '../PublicNav.svelte';
	import Shore from '../Shore.svelte';
	import type { PageProps } from './$types';
	import '../hackathon.css';

	let { data, form }: PageProps = $props();
	let picked = $state<string | undefined>(undefined);
	let query = $state('');
	let needle = $derived(query.trim().toLowerCase());
	let posted = $derived(
		(form ?? null) as {
			name?: string;
			nameError?: string;
			project?: string;
			description?: string;
			repo?: string;
			demo?: string;
			hackatime?: string;
			entryError?: string;
		} | null
	);
	let current = $derived(data.submission?.hackatimeProject || data.project?.hackatimeProject || '');
	let projects = $derived.by(() => {
		const list = data.projects.filter((project) => project.name.toLowerCase().includes(needle));
		if (current && !data.projects.some((project) => project.name === current)) {
			return [{ name: current, hours: 'your project' }, ...list];
		}
		return list;
	});
	let choice = $derived(picked || posted?.hackatime || current);
	let projectName = $derived(posted?.project ?? data.submission?.projectName ?? data.project?.name ?? '');
	let story = $derived(posted?.description ?? data.submission?.description ?? data.project?.description ?? '');
	let locked = $derived(Boolean(data.submission?.locked));
	let linkProblem = $derived(
		hackatimeLinkMessage({
			configured: true,
			linked: data.connected || data.projectsFailed,
			failed: data.projectsFailed,
			projects: data.projects.length
		})
	);
</script>

<svelte:head>
	<title>your details · fjording it</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="hackathon submit-page">
	<div class="clouds" aria-hidden="true">
		<img class="left" src="/clouds/cloud-left.webp" width="1040" height="156" alt="" />
		<img class="right" src="/clouds/cloud-right.webp" width="809" height="147" alt="" />
	</div>
	<div class="topbar wrap">
		<PublicNav home="/hackathon" links={[{ href: '/hackathon#rules', label: 'rules' }, { href: '/hackathon/you', label: 'your challenge' }]} label={data.label} />
	</div>
	<header class="submit-hero">
		<div class="wrap">
			<h1 class="ask">your details</h1>
			<p class="sub">change your name, your project, or what you shipped. only yours.</p>
		</div>
	</header>
	<main class="wrap formwrap">
		{#if data.review}
			<SubmitterStatus view={data.review} onDetails={true} />
		{/if}
		{#if data.notice}<p class="banner">{data.notice}</p>{/if}

		<form class="formcard" method="POST" action="?/name">
			{#if posted?.nameError}<p class="banner ask" role="alert">{posted.nameError}</p>{/if}
			<div class="fields">
				<div class="f">
					<label for="nm">your name</label>
					<input id="nm" name="name" value={posted?.name ?? data.name} placeholder="what should we call you?" />
				</div>
				<div class="f full">
					<p class="lab">email</p>
					<p class="fixed">{data.email}</p>
					<p class="hint">from your Hack Club account. address, birthday, and slack stay optional and aren't asked for here.</p>
				</div>
			</div>
			<div class="ship">
				<button class="btn" type="submit">save name</button>
			</div>
		</form>

		{#if !data.project}
			<section class="formcard">
				<p>you haven't set up a project yet. <a href="/hackathon/start">name one and link Hackatime</a>.</p>
			</section>
		{:else}
			<form class="formcard" method="POST" action="?/entry" enctype="multipart/form-data">
				<p class="hint">
					{#if data.hoursUnknown}
						couldn't check your hackatime hours yet.
					{:else if data.challengeHours}
						{data.challengeHours} so far. {data.hoursHint}.
					{/if}
				</p>
				{#if linkProblem}
					<p class="banner">
						{linkProblem}
						{#if data.ticket}
							<a href="/auth/hackatime?ticket={data.ticket}&from=details"> try again</a>
						{/if}
					</p>
				{/if}
				{#if posted?.entryError}<p class="banner ask" role="alert">{posted.entryError}</p>{/if}
				{#if locked}<p class="banner">{data.submission?.lockReason}</p>{/if}
				<fieldset disabled={locked}>
					<div class="fields">
						<div class="f">
							<label for="pn">project name</label>
							<input id="pn" name="project" value={projectName} required />
						</div>
						<div class="f full">
							<label for="bl">description</label>
							<textarea id="bl" name="description" required>{story}</textarea>
						</div>
						<div class="f full">
							<p class="lab" id="hk-l">
								hackatime project
								{#if data.connected}
									<em class="ok">hackatime connected ✓</em>
								{:else if data.ticket}
									<em class="ok"><a href="/auth/hackatime?ticket={data.ticket}&from=details">connect hackatime</a></em>
								{/if}
							</p>
							{#if data.connected && data.projects.length > 0}
								<input id="hk-q" class="hk-q" type="search" placeholder="filter projects" bind:value={query} />
							{/if}
							<div class="pick all" role="listbox" aria-labelledby="hk-l">
								<div class="cur"><span>{choice || 'your linked project'}</span><i>▾</i></div>
								{#each projects as project (project.name)}
									<label class="opt" class:sel={choice === project.name}>
										<input type="radio" name="hackatime" value={project.name} checked={choice === project.name} onclick={() => (picked = project.name)} />
										{project.name}{project.hours !== 'your project' ? ` · ${project.hours} all time` : ''}
									</label>
								{/each}
								{#if projects.length === 0}
									<input type="hidden" name="hackatime" value={current} />
									<p class="hint">{current}</p>
								{/if}
							</div>
						</div>
						{#if data.submission}
							<div class="f">
								<label for="gh">github repo</label>
								<input id="gh" name="repo" value={posted?.repo ?? data.submission.repoUrl} required />
							</div>
							<div class="f">
								<label for="dm">playable url</label>
								<input id="dm" name="demo" value={posted?.demo ?? data.submission.demoUrl} required />
							</div>
							<div class="f full">
								<p class="lab" id="shot-l">screenshot</p>
								{#if data.submission.hasScreenshot}
									<img class="shot" src="/hackathon/details/screenshot" alt="the screenshot you shipped" />
								{/if}
								<label class="drop" for="shot">
									<input id="shot" name="screenshot" type="file" accept="image/png,image/jpeg,image/webp" />
									<b>{data.submission.hasScreenshot ? 'keep this screenshot' : 'add a screenshot'}</b>
									{data.submission.hasScreenshot ? 'leave it empty to keep the one you already sent.' : 'png or jpg.'}
								</label>
							</div>
						{:else}
							<div class="f full">
								<p class="hint">repo, demo, and screenshot show up here after you <a href="/hackathon/submit">ship</a>.</p>
							</div>
						{/if}
					</div>
					<div class="ship">
						<button class="btn" type="submit">save details</button>
						<p><a href="/hackathon/you">back to your challenge</a></p>
					</div>
				</fieldset>
			</form>
		{/if}
	</main>
	<Shore />
</div>
