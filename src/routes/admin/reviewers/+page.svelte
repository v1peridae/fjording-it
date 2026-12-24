<script lang="ts">
	import { ago, formatEt } from '#lib/admin-charts.ts';
	import AdminNav from '#lib/AdminNav.svelte';
	import { formatUsd } from '#lib/reviewer-pay.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let confirming = $state<string | null>(null);
	let paying = $state<string | null>(null);

	const stages = [
		{ id: 'first_pass', label: 'First pass' },
		{ id: 'fraud', label: 'Fraud check' },
		{ id: 'hq', label: 'HQ confirmation' }
	];

	const filtered = $derived(Boolean(data.from || data.to));

	function statsFor(email: string) {
		return data.stats.find((row) => row.email === email.toLowerCase());
	}
	function totalFor(email: string) {
		return statsFor(email)?.total ?? 0;
	}
	function lastFor(email: string) {
		const at = statsFor(email)?.lastActive;
		return at ? ago(at) : '—';
	}
</script>

<svelte:head>
	<title>reviewers · fjording it</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="review-ui">
	<div class="topbar torn-bottom">
		<div class="wrap">
			{#if data.view === 'ready' || data.view === 'unconfigured'}
				<AdminNav active="reviewers" route="/admin/reviewers" email={data.email} handle={data.handle} />
			{/if}
		</div>
	</div>
	<header class="header-band">
		<picture class="bg">
			<source media="(max-width:760px)" srcset="/hackathon/lauklines-2400.jpg" />
			<img src="/hackathon/lauklines-3600.jpg" alt="northern lights over a fjord at lauklines, norway" />
		</picture>
		<div class="wrap">
			<div class="band-row">
				<div class="band-title-wrap">
					<div class="geese-mini torn" aria-hidden="true">
						<img class="g1" src="/hackathon/goose-1.png" alt="" />
						<img class="g2" src="/hackathon/goose-2.png" alt="" />
						<img class="g3" src="/hackathon/goose-3.png" alt="" />
					</div>
					<div class="strip torn">
						<span class="kicker">fjording it · /admin/reviewers</span>
						<h1>reviewers &amp; stage access</h1>
					</div>
				</div>
				<div class="band-meta torn">
					{#if data.view === 'ready'}
						<strong>{data.reviewers.length}</strong> active reviewers
						· <strong>{formatUsd(data.pay.owedCents)}</strong> owed
					{:else}
						database is not configured
					{/if}
				</div>
			</div>
		</div>
	</header>
	<main class="main-area">
		<div class="wrap">
			{#if data.view !== 'ready'}
				<p class="card-cream">database is not configured</p>
			{:else}
				<section class="two-col reviewers-layout">
					<form class="paper review-panel" method="POST" action="?/save">
						<div class="sec-head">
							<h2>add reviewer</h2>
							<span class="sub">invite by email</span>
						</div>
						<div class="field">
							<label for="rev-email">Reviewer email</label>
							<input id="rev-email" name="email" type="email" required placeholder="name@example.com" value={form?.email ?? ''} />
						</div>
						<div class="field">
							<p style="margin:0 0 5px">Allowed review stages</p>
							<div class="flag-list" style="margin-top:6px">
								<label class="check-box"><input type="checkbox" name="first_pass" checked /> First pass</label>
								<label class="check-box"><input type="checkbox" name="fraud" /> Fraud check</label>
								<label class="check-box"><input type="checkbox" name="hq" /> HQ confirmation</label>
							</div>
						</div>
						{#if form?.error && !form?.payoutEmail}<p>{form.error}</p>{/if}
						<div class="form-actions"><button class="stampbtn stamp" type="submit">add reviewer</button></div>
					</form>

					<div class="card-cream">
						<div class="sec-head">
							<h2>active reviewers ({data.reviewers.length})</h2>
							<span class="sub">toggle stages per reviewer · <a href="/admin#reviewer-stats">view reviewer stats →</a></span>
						</div>
						{#if data.reviewers.length === 0}
							<p>no reviewers yet</p>
						{:else}
							<div class="table-wrap">
								<table class="adm mobile-cards">
									<thead>
										<tr><th>Reviewer</th><th>Stages they can review</th><th>Total</th><th>Last active</th><th>Action</th></tr>
									</thead>
									<tbody>
										{#each data.reviewers as reviewer (reviewer.email)}
											<tr>
												<td data-label="Reviewer"><span class="mono">{reviewer.email}</span></td>
												<td data-label="Stages">
													<form class="flag-list" method="POST" action="?/save">
														<input type="hidden" name="email" value={reviewer.email} />
														{#each stages as stage (stage.id)}
															<label class="check-box">
																<input
																	type="checkbox"
																	name={stage.id}
																	checked={reviewer.stages.includes(stage.id)}
																	onchange={(event) => event.currentTarget.form?.requestSubmit()}
																/>
																{stage.label}
															</label>
														{/each}
													</form>
												</td>
												<td data-label="Total" class="mono nowrap">{totalFor(reviewer.email)} {totalFor(reviewer.email) === 1 ? 'review' : 'reviews'}</td>
												<td data-label="Last active">{lastFor(reviewer.email)}</td>
												<td data-label="Action">
													{#if confirming === reviewer.email}
														<form class="confirm-strip" method="POST" action="?/remove">
															<input type="hidden" name="email" value={reviewer.email} />
															<span>confirm remove {reviewer.email}?</span>
															<button class="btn btn-sm" type="submit">Yes, remove</button>
															<button class="btn btn-ink btn-sm" type="button" onclick={() => (confirming = null)}>Cancel</button>
														</form>
													{:else}
														<button class="btn btn-red btn-sm" type="button" onclick={() => (confirming = reviewer.email)}>Remove</button>
													{/if}
												</td>
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/if}
					</div>
				</section>

				<section class="kpi-grid" aria-label="Reviewer pay totals">
					<div class="kpi">
						<span class="k-lbl">all-time earned</span>
						<span class="k-val">{formatUsd(data.pay.earnedCents)}</span>
						<span class="k-sub">$0.50 per recorded review</span>
					</div>
					<div class="kpi kiwi">
						<span class="k-lbl">paid so far</span>
						<span class="k-val">{formatUsd(data.pay.paidCents)}</span>
						<span class="k-sub">owner-recorded payouts</span>
					</div>
					<div class="kpi dark">
						<span class="k-lbl">still owed</span>
						<span class="k-val">{formatUsd(data.pay.owedCents)}</span>
						<span class="k-sub">all-time earned minus paid</span>
					</div>
					<div class="kpi">
						<span class="k-lbl">pay rate</span>
						<span class="k-val">$0.50</span>
						<span class="k-sub">every first pass, fraud, and HQ review</span>
					</div>
				</section>

				<section class="card-cream" id="reviewer-pay" style="margin-bottom:22px">
					<div class="sec-head">
						<h2>reviewer pay</h2>
						<span class="sub">owed is always all-time · date filter only changes review counts and earned in range</span>
					</div>
					<form class="controls-inline" method="GET" style="margin-bottom:12px">
						<label>from <input type="date" name="from" value={data.from} /></label>
						<label>to <input type="date" name="to" value={data.to} /></label>
						<button class="btn btn-sm" type="submit">filter</button>
					</form>
					{#if form?.error && form?.payoutEmail}<p>{form.error}</p>{/if}
					{#if data.stats.length === 0}
						<p>no reviewers yet</p>
					{:else}
						<div class="table-wrap" style="margin-bottom:16px">
							<table class="adm mobile-cards">
								<thead>
									<tr>
										<th>Reviewer</th>
										<th>First pass</th>
										<th>Fraud</th>
										<th>HQ</th>
										<th>Approve / Reject / Changes</th>
										<th>Last active</th>
										<th>{filtered ? 'Reviews in range' : 'Reviews'}</th>
									</tr>
								</thead>
								<tbody>
									{#each data.stats as person (person.email)}
										<tr>
											<td data-label="Reviewer"><span class="mono">{person.email}</span></td>
											<td data-label="First pass" class="mono">{person.firstPass}</td>
											<td data-label="Fraud" class="mono">{person.fraud}</td>
											<td data-label="HQ" class="mono">{person.hq}</td>
											<td data-label="Split">
												<div class="flag-list">
													<span class="chip chip-approved">{person.approved} app</span>
													<span class="chip chip-rejected">{person.rejected} rej</span>
													<span class="chip chip-needs-changes">{person.needsChanges} chg</span>
												</div>
											</td>
											<td data-label="Last active">{person.lastActive ? ago(person.lastActive) : '—'}</td>
											<td data-label={filtered ? 'Reviews in range' : 'Reviews'} class="mono">{person.total}</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
						<div class="table-wrap">
							<table class="adm mobile-cards">
								<thead>
									<tr>
										<th>Reviewer</th>
										<th>{filtered ? 'Reviews in range' : 'Reviews'}</th>
										<th>Earned in range</th>
										<th>All-time earned</th>
										<th>Paid</th>
										<th>Owed (all-time)</th>
										<th>Payout</th>
									</tr>
								</thead>
								<tbody>
									{#each data.stats as person (person.email)}
										<tr>
											<td data-label="Reviewer"><span class="mono">{person.email}</span></td>
											<td data-label={filtered ? 'Reviews in range' : 'Reviews'} class="mono">{person.total}</td>
											<td data-label="Earned in range" class="money">{formatUsd(person.rangeEarnedCents)}</td>
											<td data-label="All-time earned" class="money">{formatUsd(person.allTimeEarnedCents)}</td>
											<td data-label="Paid" class="money">{formatUsd(person.paidCents)}</td>
											<td data-label="Owed (all-time)" class="money">{formatUsd(person.owedCents)}</td>
											<td data-label="Payout">
												{#if person.owedCents <= 0}
													<span class="chip chip-approved">paid up</span>
												{:else if paying === person.email}
													<form class="payout-form" method="POST" action="?/payout">
														<input type="hidden" name="email" value={person.email} />
														<label>
															amount
															<input
																name="amount"
																type="text"
																inputmode="decimal"
																value={(person.owedCents / 100).toFixed(2)}
																aria-label="payout amount for {person.email}"
															/>
														</label>
														<label>
															note
															<input name="note" type="text" maxlength="500" placeholder="optional note" />
														</label>
														<div class="flag-list">
															<button class="btn btn-kiwi btn-sm" type="submit">record payout</button>
															<button class="btn btn-ink btn-sm" type="button" onclick={() => (paying = null)}>Cancel</button>
														</div>
													</form>
												{:else}
													<button class="btn btn-sm" type="button" onclick={() => (paying = person.email)}>
														pay {formatUsd(person.owedCents)}
													</button>
												{/if}
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>
					{/if}
				</section>

				<section class="card-cream" style="margin-bottom:22px">
					<div class="sec-head">
						<h2>payout history</h2>
						<span class="sub">amount, date, note, and who recorded it</span>
					</div>
					{#if data.payouts.length === 0}
						<p>no payouts recorded yet</p>
					{:else}
						<ol class="timeline">
							{#each data.payouts as row (row.id)}
								<li>
									<div class="tl-top">
										<span class="tl-stage">{formatUsd(row.amountCents)} · {row.reviewerEmail}</span>
										<span class="tl-meta">{formatEt(row.createdAt)} · {row.recordedBy}</span>
									</div>
									<p class="tl-note">{row.note || 'no note'}</p>
								</li>
							{/each}
						</ol>
					{/if}
				</section>

				<section class="card-cream" style="margin-top:22px">
					<div class="sec-head">
						<h2>audit</h2>
						<span class="sub">who added or removed a reviewer</span>
					</div>
					{#if data.audit.length === 0}
						<p>no reviewer changes yet</p>
					{:else}
						<ol class="timeline">
							{#each data.audit as row, index (`${row.createdAt}-${index}`)}
								<li>
									<div class="tl-top">
										<span class="tl-stage">{row.action}</span>
										<span class="tl-meta">{formatEt(row.createdAt)} · {row.actorEmail}</span>
									</div>
									<p class="tl-note">{row.reviewerEmail} · {row.stages.join(', ') || 'no stages'}</p>
								</li>
							{/each}
						</ol>
					{/if}
				</section>
			{/if}
		</div>
	</main>
</div>
