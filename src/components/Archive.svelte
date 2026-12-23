<script lang="ts">
import Time from "$lib/time";
import Icon from "$components/Icon.svelte";
import i18nit from "$i18n";

let { locale, items, series: seriesList, tags: tagList }: { locale: string; items: any[]; series: string[]; tags: string[] } = $props();

const t = i18nit(locale);

/** Track initial load to parse URL parameters */
let initial = $state(true);

let series: string | null = $state(null);
let tags: string[] = $state([]);

/**
 * Toggle tag inclusion/exclusion in the filter list
 * @param tag Tag to toggle
 * @param turn whether to include or exclude the tag
 */
function switchTag(tag: string, turn?: boolean) {
	let included = tags.includes(tag);
	if (turn === undefined) turn = !included;

	// Add tag if turning on and not included, or remove if turning off
	tags = turn ? (included ? tags : [...tags, tag]) : tags.filter(item => item !== tag);
}

/**
 * Select or deselect a series filter (only one series can be active at a time)
 * @param seriesChoice the series to select or deselect
 * @param turn whether to include or exclude the series
 */
function chooseSeries(seriesChoice: string, turn?: boolean) {
	if (turn === undefined) turn = series !== seriesChoice;
	// Set series if turning on, or clear if turning off
	series = turn ? seriesChoice : null;
}

/** Filtered archive entries, sorted by timestamp (newest first) */
let filtered: any[] = $derived(
	items
		.filter(item => {
			// Check if entry matches the specified series
			let matchSeries = !series || item.data.series === series;

			// Check if entry contains all specified tags
			let matchTags = tags.every(tag => item.data.tags?.includes(tag));

			return matchSeries && matchTags;
		})
		.sort((a, b) => b.data.timestamp.getTime() - a.data.timestamp.getTime())
);

/** Filtered entries grouped by year */
let list: [string, any[]][] = $derived.by(() => {
	const groups = new Map<string, any[]>();

	for (const item of filtered) {
		const year = Time.toDateString(item.data.timestamp).slice(0, 4);
		const entries = groups.get(year) ?? [];

		entries.push(item);
		groups.set(year, entries);
	}

	return Array.from(groups.entries()).sort((a, b) => Number(b[0]) - Number(a[0]));
});

$effect(() => {
	if (initial) {
		// Parse URL parameters when component is first mounted
		const params = new URLSearchParams(window.location.search);

		series = params.get("series");
		tags = params.getAll("tag");

		initial = false;
	} else {
		// Build URL with current series and tag filters using URLSearchParams
		const url = new URL(window.location.href);
		url.searchParams.delete("series");
		url.searchParams.delete("tag");

		if (series) url.searchParams.set("series", series);
		for (const tag of tags) url.searchParams.append("tag", tag);

		// Match https://github.com/swup/swup/blob/main/src/helpers/history.ts#L22
		window.history.replaceState({ url: url.toString(), random: Math.random(), source: "swup" }, "", url);
	}
});
</script>

<main class="flex flex-col-reverse sm:flex-row gap-10 grow">
	<article class="flex flex-col gap-8 grow">
		{#each list as [year, entries] (year)}
			<section class="flex flex-col gap-2">
				<h2 class="font-mono text-xl text-secondary">{year}</h2>
				<ol class="flex flex-col gap-1">
					{#each entries as item (item.id)}
						<li class="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-dashed border-b-weak pb-1">
							<time datetime={item.data.timestamp.toISOString()} class="w-11 shrink-0 font-mono text-xs text-weak">{Time.toDateString(item.data.timestamp).slice(5)}</time>
							<span class="inline-flex items-center gap-1 shrink-0 text-xs text-secondary">
								<Icon name={item.type === "note" ? "lucide--list" : "lucide--feather"} />
								{item.type === "note" ? t("navigation.note") : t("navigation.jotting")}
							</span>
							<span class="*:inline *:align-middle">
								{#if item.data.sensitive}<Icon name="lucide--siren" title={t("sensitive.icon")} />{/if}
								{#if item.data.series}
									<button onclick={() => chooseSeries(item.data.series, true)} class="text-secondary">{item.data.series}</button>
									<span aria-hidden="true">|</span>
								{/if}
								<a href={item.url} class="link font-semibold">{item.data.title}</a>
							</span>
						</li>
					{/each}
				</ol>
			</section>
		{:else}
			<div class="pt-[10vh] text-center text-secondary font-bold text-xl">{t("archive.empty")}</div>
		{/each}
	</article>

	<aside class="sm:basis-50 shrink-0 flex flex-col gap-5">
		<section>
			<h4>{t("note.series")}</h4>
			<p>
				{#each seriesList as seriesItem (seriesItem)}
					<button class:selected={seriesItem == series} onclick={() => chooseSeries(seriesItem)}>{seriesItem}</button>
				{/each}
			</p>
		</section>

		<section>
			<h4>{t("note.tag")}</h4>
			<p>
				{#each tagList as tag (tag)}
					<button class:selected={tags.includes(tag)} onclick={() => switchTag(tag)}>{tag}</button>
				{/each}
			</p>
		</section>
	</aside>
</main>

<style>
aside {
	section {
		display: flex;
		flex-direction: column;
		gap: 5px;

		p {
			display: flex;
			flex-direction: row;
			flex-wrap: wrap;
			gap: 5px;

			button {
				border-bottom: 1px solid var(--primary-color);
				padding: 0rem 0.35rem;
				font-size: 0.9rem;
				transition:
					color 0.1s ease-in-out,
					background-color 0.1s ease-in-out;

				&.selected {
					color: var(--background-color);
					background-color: var(--primary-color);
				}

				@media (min-width: 640px) {
					&:hover {
						color: var(--background-color);
						background-color: var(--primary-color);
					}
				}
			}
		}
	}
}
</style>
