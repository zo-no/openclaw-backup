/**
 * Text Sanitization Utilities
 *
 * Converts HTML content from ProductBoard API responses to clean plain text
 * suitable for agent consumption.
 */
/**
 * Strip HTML tags and convert to plain text
 *
 * Handles:
 * - Block elements (p, div, br) → newlines
 * - List items → bullet points
 * - Inline elements → stripped
 * - HTML entities → decoded
 * - Whitespace → normalized
 */
export declare function stripHtml(html: string | undefined | null): string;
/**
 * Truncate text at word boundary with ellipsis
 *
 * - Returns original if within limit
 * - Finds last space within threshold (70% of max)
 * - Adds ellipsis character (…) instead of three dots
 */
export declare function truncate(text: string | undefined | null, maxLength: number): string;
/**
 * Clean HTML content and truncate in one step
 *
 * This is the main function to use for sanitizing ProductBoard API responses.
 * Strips HTML, decodes entities, normalizes whitespace, and truncates at word boundary.
 *
 * @param html - Raw HTML content from API
 * @param maxLength - Maximum length (default: 200)
 * @returns Clean plain text, truncated with ellipsis if needed
 */
export declare function cleanText(html: string | undefined | null, maxLength?: number): string;
