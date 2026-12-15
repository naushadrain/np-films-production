/** Clean HTML from the studio text editor. Only the formatting its toolbar offers survives. */
import "server-only";
import sanitizeHtml from "sanitize-html";

export function cleanRichText(html: string) {
  const clean = sanitizeHtml(html, {
    allowedTags: ["p", "br", "h2", "h3", "strong", "em", "u", "s", "ul", "ol", "li", "blockquote", "a"],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["https", "http", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, { href = "" }) => ({
        tagName,
        attribs: (/^https?:/i.test(href)
          ? { href, target: "_blank", rel: "noopener noreferrer" }
          : { href }) as Record<string, string>,
      }),
    },
  }).trim();
  // An emptied editor still submits "<p></p>".
  return sanitizeHtml(clean, { allowedTags: [], allowedAttributes: {} }).trim() ? clean : "";
}
