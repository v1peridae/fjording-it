<script lang="ts">
	/** The painted fjord at the foot of every challenge page, water moving behind the cliffs. */
	const WAVES = [
		{ name: 'mist', top: 18, period: 720, seconds: 40 },
		{ name: 'swell', top: 34, period: 576, seconds: 28 },
		{ name: 'current', top: 49, period: 480, seconds: 19 },
		{ name: 'deep', top: 75, period: 360, seconds: 12 }
	];
</script>

<div class="shore" aria-hidden="true">
	<div class="stage">
		<div class="water"></div>
		<div class="waves">
			{#each WAVES as wave (wave.name)}
				<i
					style:--top={wave.top}
					style:--period={wave.period}
					style:--loop="{wave.seconds}s"
					style:--art="url(/pond/waves/{wave.name}.svg)"
				></i>
			{/each}
		</div>
		<img src="/pond/fjord-cliffs.webp" width="2880" height="1275" alt="" loading="lazy" />
	</div>
</div>
