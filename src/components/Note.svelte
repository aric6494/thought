<script lang="ts">
import { untrack } from "svelte";
import { flip } from "svelte/animate";
import config from "$config";
import Time from "$lib/time";
import Icon from "$components/Icon.svelte";
import Pagination from "$components/Pagination.svelte";
import i18nit from "$i18n";

let { locale, notes }: { locale: string; notes: any[] } = $props();

const t = i18nit(locale);

/** Track initial load to parse URL parameters */
let initial = $state(true);

/** Pagination size */
const size: number = config.pagination?.note || 15;

let pages: number = $state(1);
let page: number = $state(1);
let pageParam: boolean = $state(false);
let series: string | null = $state(null);
let tags: string[] = $state([]);

/** Filtered and paginated list of notes */
let list: any[] = $derived.by(() => {
	let filtered: any[] = notes
		.filter(note => {
			// Check if note matches the specified series
			let matchSeries = !series || note.data.series === series;

			// Check if note contains all specified tags
			let matchTags = tags.every(tag => note.data.tags?.includes(tag));

			return matchSeries && matchTags;
		})
		// Sort by timestamp (newest first)
		.sort((a, b) => b.data.top - a.data.top || b.data.timestamp.getTime() - a.data.timestamp.getTime());

	untrack(() => {
		// Ensure page is within valid range
		pages = Math.ceil(filtered.length / size);
		page = Math.max(1, Math.min(Math.floor(page), pages));
	});

	// Apply pagination by slicing the array
	filtered = filtered.slice((page - 1) * size, page * size);

	return filtered;
});

$effect(() => {
	if (initial) {
		// Parse URL parameters when component is first mounted
		const params = new URLSearchParams(window.location.search);

		if (params.get("page") !== null) {
			pageParam = true;
			const value = Number(params.get("page"));
			page = Number.isNaN(value) ? 1 : value;
		}

		series = params.get("series");
		tags = params.getAll("tag");

		initial = false;
	} else {
		// Build URL with current page, series, and tag filters using URLSearchParams
		const url = new URL(window.location.href);
		url.searchParams.delete("series");
		url.searchParams.delete("tag");
		url.searchParams.delete("page");

		if (series) url.searchParams.set("series", series);
		for (const tag of tags) url.searchParams.append("tag", tag);

		if (page > 1) pageParam = true;
		if (pageParam) url.searchParams.set("page", String(page));

		// Match https://github.com/swup/swup/blob/main/src/helpers/history.ts#L22
		window.history.replaceState({ url: url.toString(), random: Math.random(), source: "swup" }, "", url);
	}
});
</script>

<main class="mx-auto flex w-full max-w-[46rem] flex-col grow">
	<article class="flex flex-col gap-8 grow">
		{#each list as note (note.id)}
			<section animate:flip={{ duration: 150 }} class="flex items-baseline justify-between gap-6">
				<h2 class="*:inline *:align-middle min-w-0 text-lg font-bold">
					{#if note.data.top > 0}<Icon name="lucide--flag-triangle-right" class="rtl:-scale-x-100" />{/if}
					{#if note.data.sensitive}<Icon name="lucide--siren" title={t("sensitive.icon")} />{/if}
					<a href={note.url} class="link">{note.data.title}</a>
				</h2>
				<time
					class="flex shrink-0 items-baseline gap-2 font-mono text-xs text-secondary"
					datetime={note.data.timestamp.toISOString()}
				>
					{Time.toDateString(note.data.timestamp)}
				</time>
			</section>
		{:else}
			<div class="pt-[10vh] text-center text-secondary font-bold text-xl">{t("note.empty")}</div>
		{/each}

		<Pagination bind:pages bind:page />
	</article>
</main>
