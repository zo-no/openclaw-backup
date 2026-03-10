/**
 * Text Sanitization Utilities
 *
 * Converts HTML content from ProductBoard API responses to clean plain text
 * suitable for agent consumption.
 */
/**
 * Common HTML entity mappings
 */
const HTML_ENTITIES = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&#160;': ' ',
    '&mdash;': '\u2014', // —
    '&ndash;': '\u2013', // –
    '&hellip;': '\u2026', // …
    '&bull;': '\u2022', // •
    '&copy;': '\u00A9', // ©
    '&reg;': '\u00AE', // ®
    '&trade;': '\u2122', // ™
    '&lsquo;': '\u2018', // '
    '&rsquo;': '\u2019', // '
    '&ldquo;': '\u201C', // "
    '&rdquo;': '\u201D', // "
};
/**
 * Decode HTML entities to their character equivalents
 */
function decodeEntities(text) {
    // Replace named entities
    let result = text.replace(/&[a-zA-Z]+;/g, (match) => HTML_ENTITIES[match] || match);
    // Replace decimal numeric entities (&#123;)
    result = result.replace(/&#(\d+);/g, (_, num) => String.fromCharCode(parseInt(num, 10)));
    // Replace hex numeric entities (&#x1F;)
    result = result.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    return result;
}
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
export function stripHtml(html) {
    if (!html)
        return '';
    let text = html;
    // Convert block elements to appropriate spacing
    text = text.replace(/<br\s*\/?>/gi, '\n');
    text = text.replace(/<\/p>/gi, '\n\n');
    text = text.replace(/<\/div>/gi, '\n');
    text = text.replace(/<\/li>/gi, '\n');
    text = text.replace(/<li[^>]*>/gi, '• ');
    text = text.replace(/<\/h[1-6]>/gi, '\n\n');
    // Strip all remaining HTML tags
    text = text.replace(/<[^>]+>/g, '');
    // Decode HTML entities
    text = decodeEntities(text);
    // Normalize whitespace: collapse multiple spaces/tabs to single space
    text = text.replace(/[ \t]+/g, ' ');
    // Normalize newlines: collapse 3+ newlines to 2
    text = text.replace(/\n{3,}/g, '\n\n');
    // Trim whitespace from each line and overall
    text = text.split('\n').map(line => line.trim()).join('\n').trim();
    return text;
}
/**
 * Truncate text at word boundary with ellipsis
 *
 * - Returns original if within limit
 * - Finds last space within threshold (70% of max)
 * - Adds ellipsis character (…) instead of three dots
 */
export function truncate(text, maxLength) {
    if (!text)
        return '';
    if (text.length <= maxLength)
        return text;
    const truncated = text.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    // If we find a space in the last 30% of the string, break there
    // Otherwise just truncate at maxLength
    const breakPoint = lastSpace > maxLength * 0.7 ? lastSpace : maxLength;
    return truncated.substring(0, breakPoint).trimEnd() + '\u2026';
}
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
export function cleanText(html, maxLength = 200) {
    return truncate(stripHtml(html), maxLength);
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2FuaXRpemUuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvdXRpbHMvc2FuaXRpemUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6IkFBQUE7Ozs7O0dBS0c7QUFFSDs7R0FFRztBQUNILE1BQU0sYUFBYSxHQUEyQjtJQUM1QyxPQUFPLEVBQUUsR0FBRztJQUNaLE1BQU0sRUFBRSxHQUFHO0lBQ1gsTUFBTSxFQUFFLEdBQUc7SUFDWCxRQUFRLEVBQUUsR0FBRztJQUNiLE9BQU8sRUFBRSxHQUFHO0lBQ1osUUFBUSxFQUFFLEdBQUc7SUFDYixRQUFRLEVBQUUsR0FBRztJQUNiLFFBQVEsRUFBRSxHQUFHO0lBQ2IsU0FBUyxFQUFFLFFBQVEsRUFBRSxJQUFJO0lBQ3pCLFNBQVMsRUFBRSxRQUFRLEVBQUUsSUFBSTtJQUN6QixVQUFVLEVBQUUsUUFBUSxFQUFFLElBQUk7SUFDMUIsUUFBUSxFQUFFLFFBQVEsRUFBRSxJQUFJO0lBQ3hCLFFBQVEsRUFBRSxRQUFRLEVBQUUsSUFBSTtJQUN4QixPQUFPLEVBQUUsUUFBUSxFQUFFLElBQUk7SUFDdkIsU0FBUyxFQUFFLFFBQVEsRUFBRSxJQUFJO0lBQ3pCLFNBQVMsRUFBRSxRQUFRLEVBQUUsSUFBSTtJQUN6QixTQUFTLEVBQUUsUUFBUSxFQUFFLElBQUk7SUFDekIsU0FBUyxFQUFFLFFBQVEsRUFBRSxJQUFJO0lBQ3pCLFNBQVMsRUFBRSxRQUFRLEVBQUUsSUFBSTtDQUMxQixDQUFDO0FBRUY7O0dBRUc7QUFDSCxTQUFTLGNBQWMsQ0FBQyxJQUFZO0lBQ2xDLHlCQUF5QjtJQUN6QixJQUFJLE1BQU0sR0FBRyxJQUFJLENBQUMsT0FBTyxDQUFDLGNBQWMsRUFBRSxDQUFDLEtBQUssRUFBRSxFQUFFLENBQUMsYUFBYSxDQUFDLEtBQUssQ0FBQyxJQUFJLEtBQUssQ0FBQyxDQUFDO0lBRXBGLDRDQUE0QztJQUM1QyxNQUFNLEdBQUcsTUFBTSxDQUFDLE9BQU8sQ0FBQyxXQUFXLEVBQUUsQ0FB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RSxTQUFTLEdBQUcsR0FBRztJQUN4RSxPQUFPLFFBQVEsQ0FBQyxTQUFTLENBQUMsSUFBSSxDQUFDLEVBQUUsU0FBUyxDQUFDLENBQUM7QUFDOUMsQ0FBQyIsInNvdXJjZXNDb250ZW50IjpbIi8qKlxuICogVGV4dCBTYW5pdGl6YXRpb24gVXRpbGl0aWVzXG4gKlxuICogQ29udmVydHMgSFRNTCBjb250ZW50IGZyb20gUHJvZHVjdEJvYXJkIEFQSSByZXNwb25zZXMgdG8gY2xlYW4gcGxhaW4gdGV4dFxuICogc3VpdGFibGUgZm9yIGFnZW50IGNvbnN1bXB0aW9uLlxuICovXG5cbi8qKlxuICogQ29tbW9uIEhUTUwgZW50aXR5IG1hcHBpbmdzXG4gKi9cbmNvbnN0IEhUTUxfRU5USVRJRVM6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gICcmYW1wOyc6ICcmJyxcbiAgJyZsdDsnOiAnPCcsXG4gICcmZ3Q7JzogJz4nLFxuICAnJnF1b3Q7JzogJ1wiJyxcbiAgJyYjMzk7JzogXCInXCIsXG4gICcmYXBvczsnOiBcIidcIixcbiAgJyZuYnNwOyc6ICcgJyxcbiAgJyYjMTYwOyc6ICcgJyxcbiAgJyZtZGFzaDsnOiAnXFx1MjAxNCcsIC8vIOKAlFxuICAnJm5kYXNoOyc6ICdcXHUyMDEzJywgLy8g4oCTXG4gICcmaGVsbGlwOyc6ICdcXHUyMDI2JywgLy8g4oCmXG4gICcmYnVsbDsnOiAnXFx1MjAyMicsIC8vIOKAolxuICAnJmNvcHk7JzogJ1xcdTAwQTknLCAvLyDCqVxuICAnJnJlZzsnOiAnXFx1MDBBRScsIC8vIMKuXG4gICcmdHJhZGU7JzogJ1xcdTIxMjInLCAvLyDihKJcbiAgJyZsc3F1bzsnOiAnXFx1MjAxOCcsIC8vICdcbiAgJyZyc3F1bzsnOiAnXFx1MjAxOScsIC8vICdcbiAgJyZsZHF1bzsnOiAnXFx1MjAxQycsIC8vIFwiXG4gICcmcmRxdW87JzogJ1xcdTIwMUQnLCAvLyBcIlxufTtcblxuLyoqXG4gKiBEZWNvZGUgSFRNTCBlbnRpdGllcyB0byB0aGVpciBjaGFyYWN0ZXIgZXF1aXZhbGVudHNcbiAqL1xuZnVuY3Rpb24gZGVjb2RlRW50aXRpZXModGV4dDogc3RyaW5nKTogc3RyaW5nIHtcbiAgLy8gUmVwbGFjZSBuYW1lZCBlbnRpdGllc1xuICBsZXQgcmVzdWx0ID0gdGV4dC5yZXBsYWNlKC8mW2EtekEtWl0rOy9nLCAobWF0Y2gpID0+IEhUTUxfRU5USVRJRVNbbWF0Y2hdIHx8IG1hdGNoKTtcblxuICAvLyBSZXBsYWNlIGRlY2ltYWwgbnVtZXJpYyBlbnRpdGllcyAoJiMxMjM7KVxuICByZXN1bHQgPSByZXN1bHQucmVwbGFjZSgvJiMoXFxkKyk7L2csIChfLCBudW0pID0+XG4gICAgU3RyaW5nLmZyb21DaGFyQ29kZShwYXJzZUludChudW0sIDEwKSlcbiAgKTtcblxuICAvLyBSZXBsYWNlIGhleCBudW1lcmljIGVudGl0aWVzICgmI3gxRjspXG4gIHJlc3VsdCA9IHJlc3VsdC5yZXBsYWNlKC8mI3goWzAtOWEtZkEtRl0rKTsvZywgKF8sIGhleCkgPT5cbiAgICBTdHJpbmcuZnJvbUNoYXJDb2RlKHBhcnNlSW50KGhleCwgMTYpKVxuICApO1xuXG4gIHJldHVybiByZXN1bHQ7XG59XG5cbi8qKlxuICogU3RyaXAgSFRNTCB0YWdzIGFuZCBjb252ZXJ0IHRvIHBsYWluIHRleHRcbiAqXG4gKiBIYW5kbGVzOlxuICogLSBCbG9jayBlbGVtZW50cyAocCwgZGl2LCBicikg4oaSIG5ld2xpbmVzXG4gKiAtIExpc3QgaXRlbXMg4oaSIGJ1bGxldCBwb2ludHNcbiAqIC0gSW5saW5lIGVsZW1lbnRzIOKGkiBzdHJpcHBlZFxuICogLSBIVE1MIGVudGl0aWVzIOKGkiBkZWNvZGVkXG4gKiAtIFdoaXRlc3BhY2Ug4oaSIG5vcm1hbGl6ZWRcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHN0cmlwSHRtbChodG1sOiBzdHJpbmcgfCB1bmRlZmluZWQgfCBudWxsKTogc3RyaW5nIHtcbiAgaWYgKCFodG1sKSByZXR1cm4gJyc7XG5cbiAgbGV0IHRleHQgPSBodG1sO1xuXG4gIC8vIENvbnZlcnQgYmxvY2sgZWxlbWVudHMgdG8gYXBwcm9wcmlhdGUgc3BhY2luZ1xuICB0ZXh0ID0gdGV4dC5yZXBsYWNlKC88YnJcXHMqXFwvPz4vZ2ksICdcXG4nKTtcbiAgdGV4dCA9IHRleHQucmVwbGFjZSgvPFxcL3A+L2dpLCAnXFxuXFxuJyk7XG4gIHRleHQgPSB0ZXh0LnJlcGxhY2UoLzxcXC9kaXY+L2dpLCAnXFxuJyk7XG4gIHRleHQgPSB0ZXh0LnJlcGxhY2UoLzxcXC9saT4vZ2ksICdcXG4nKTtcbiAgdGV4dCA9IHRleHQucmVwbGFjZSgvPGxpW14+XSo+L2dpLCAn4oCiICcpO1xuICB0ZXh0ID0gdGV4dC5yZXBsYWNlKC88XFwvaFsxLTZdPi9naSwgJ1xcblxcbicpO1xuXG4gIC8vIFN0cmlwIGFsbCByZW1haW5pbmcgSFRNTCB0YWdzXG4gIHRleHQgPSB0ZXh0LnJlcGxhY2UoLzxbXj5dKz4vZywgJycpO1xuXG4gIC8vIERlY29kZSBIVE1MIGVudGl0aWVzXG4gIHRleHQgPSBkZWNvZGVFbnRpdGllcyh0ZXh0KTtcblxuICAvLyBOb3JtYWxpemUgd2hpdGVzcGFjZTogY29sbGFwc2UgbXVsdGlwbGUgc3BhY2VzL3RhYnMgdG8gc2luZ2xlIHNwYWNlXG4gIHRleHQgPSB0ZXh0LnJlcGxhY2UoL1sgXFx0XSsvZywgJyAnKTtcblxuICAvLyBOb3JtYWxpemUgbmV3bGluZXM6IGNvbGxhcHNlIDMrIG5ld2xpbmVzIHRvIDJcbiAgdGV4dCA9IHRleHQucmVwbGFjZSgvXFxuezMsfS9nLCAnXFxuXFxuJyk7XG5cbiAgLy8gVHJpbSB3aGl0ZXNwYWNlIGZyb20gZWFjaCBsaW5lIGFuZCBvdmVyYWxsXG4gIHRleHQgPSB0ZXh0LnNwbGl0KCdcXG4nKS5tYXAobGluZSA9PiBsaW5lLnRyaW0oKSkuam9pbignXFxuJykudHJpbSgpO1xuXG4gIHJldHVybiB0ZXh0O1xufVxuXG4vKipcbiAqIFRydW5jYXRlIHRleHQgYXQgd29yZCBib3VuZGFyeSB3aXRoIGVsbGlwc2lzXG4gKlxuICogLSBSZXR1cm5zIG9yaWdpbmFsIGlmIHdpdGhpbiBsaW1pdFxuICogLSBGaW5kcyBsYXN0IHNwYWNlIHdpdGhpbiB0aHJlc2hvbGQgKDcwJSBvZiBtYXgpXG4gKiAtIEFkZHMgZWxsaXBzaXMgY2hhcmFjdGVyICjigKYpIGluc3RlYWQgb2YgdGhyZWUgZG90c1xuICovXG5leHBvcnQgZnVuY3Rpb24gdHJ1bmNhdGUodGV4dDogc3RyaW5nIHwgdW5kZWZpbmVkIHwgbnVsbCwgbWF4TGVuZ3RoOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAoIXRleHQpIHJldHVybiAnJztcbiAgaWYgKHRleHQubGVuZ3RoIDw9IG1heExlbmd0aCkgcmV0dXJuIHRleHQ7XG5cbiAgY29uc3QgdHJ1bmNhdGVkID0gdGV4dC5zdWJzdHJpbmcoMCwgbWF4TGVuZ3RoKTtcbiAgY29uc3QgbGFzdFNwYWNlID0gdHJ1bmNhdGVkLmxhc3RJbmRleE9mKCcgJyk7XG5cbiAgLy8gSWYgd2UgZmluZCBhIHNwYWNlIGluIHRoZSBsYXN0IDMwJSBvZiB0aGUgc3RyaW5nLCBicmVhayB0aGVyZVxuICAvLyBPdGhlcndpc2UganVzdCB0cnVuY2F0ZSBhdCBtYXhMZW5ndGhcbiAgY29uc3QgYnJlYWtQb2ludCA9IGxhc3RTcGFjZSA+IG1heExlbmd0aCAqIDAuNyA/IGxhc3RTcGFjZSA6IG1heExlbmd0aDtcblxuICByZXR1cm4gdHJ1bmNhdGVkLnN1YnN0cmluZygwLCBicmVha1BvaW50KS50cmltRW5kKCkgKyAnXFx1MjAyNic7XG59XG5cbi8qKlxuICogQ2xlYW4gSFRNTCBjb250ZW50IGFuZCB0cnVuY2F0ZSBpbiBvbmUgc3RlcFxuICpcbiAqIFRoaXMgaXMgdGhlIG1haW4gZnVuY3Rpb24gdG8gdXNlIGZvciBzYW5pdGl6aW5nIFByb2R1Y3RCb2FyZCBBUEkgcmVzcG9uc2VzLlxuICogU3RyaXBzIEhUTUwsIGRlY29kZXMgZW50aXRpZXMsIG5vcm1hbGl6ZXMgd2hpdGVzcGFjZSwgYW5kIHRydW5jYXRlcyBhdCB3b3JkIGJvdW5kYXJ5LlxuICpcbiAqIEBwYXJhbSBodG1sIC0gUmF3IEhUTUwgY29udGVudCBmcm9tIEFQSVxuICogQHBhcmFtIG1heExlbmd0aCAtIE1heGltdW0gbGVuZ3RoIChkZWZhdWx0OiAyMDApXG4gKiBAcmV0dXJucyBDbGVhbiBwbGFpbiB0ZXh0LCB0cnVuY2F0ZWQgd2l0aCBlbGxpcHNpcyBpZiBuZWVkZWRcbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNsZWFuVGV4dChodG1sOiBzdHJpbmcgfCB1bmRlZmluZWQgfCBudWxsLCBtYXhMZW5ndGggPSAyMDApOiBzdHJpbmcge1xuICByZXR1cm4gdHJ1bmNhdGUoc3RyaXBIdG1sKGh0bWwpLCBtYXhMZW5ndGgpO1xufVxuIl19