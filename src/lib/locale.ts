import config from "$config";

/**
 * Check whether a path segment is one of the configured locales.
 * @param segment - First segment of a content entry ID
 */
const isLocale = (segment: string): boolean => (config.i18n.locales as readonly string[]).includes(segment);

/**
 * Extract the locale prefix from a content entry ID, if present.
 *
 * Content entries may be stored inside a locale folder (e.g. `zh-cn/foo.md`)
 * or directly at the collection root (e.g. `foo.md`, only meaningful when a
 * single locale is configured).
 * @param id - Content entry ID
 * @returns The locale prefix, or `undefined` when the ID has none
 */
export function entryLocale(id: string): string | undefined {
	const [segment] = id.split("/");
	return isLocale(segment) ? segment : undefined;
}

/**
 * Strip the locale prefix from a content entry ID.
 * @param id - Content entry ID
 * @returns The ID without its locale prefix
 */
export function entrySlug(id: string): string {
	return entryLocale(id) ? id.split("/").slice(1).join("/") : id;
}

/**
 * Check whether a content entry belongs to the given locale.
 *
 * Entries without a locale prefix are treated as belonging to the default
 * locale, which keeps monolingual sites (content at the collection root)
 * working after a locale has been disabled.
 * @param id - Content entry ID
 * @param locale - Locale of the page being rendered
 */
export function inLocale(id: string, locale: string): boolean {
	const language = entryLocale(id);
	return language === undefined ? locale === config.i18n.defaultLocale : language === locale;
}
