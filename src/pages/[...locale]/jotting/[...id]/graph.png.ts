import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import config from "$config";
import { entryLocale, entrySlug } from "$lib/locale";
import graph from "$graph/content";
import i18nit from "$i18n";

export async function getStaticPaths() {
	const jottings = await getCollection("jotting", jotting => !jotting.data.draft);

	return jottings.map(jotting => {
		// Express entries with the default locale without a prefix in the URL
		const language = entryLocale(jotting.id);
		const locale = language === undefined || language === config.i18n.defaultLocale ? undefined : language;
		const id = entrySlug(jotting.id);

		return {
			params: { locale, id },
			props: {
				type: i18nit(locale || config.i18n.defaultLocale)(`navigation.jotting`),
				title: jotting.data.title,
				time: jotting.data.timestamp.toISOString().split("T")[0].replace(/-/g, "/"),
				tags: jotting.data.tags
			}
		};
	});
}

/**
 * GET handler that generates and returns the Open Graph image for a jotting.
 */
export const GET: APIRoute = async ({ params, props }) => {
	const image = await graph({
		locale: params.locale || config.i18n.defaultLocale,
		type: props.type,
		site: config.title,
		author: config.author.name,
		title: props.title,
		time: props.time,
		tags: props.tags
	});

	return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/png" } });
};
