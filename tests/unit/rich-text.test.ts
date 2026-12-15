/** Descriptions are rendered as HTML on public pages, so stored markup must be inert. */
import { describe, expect, it } from "vitest";
import { cleanRichText } from "../../lib/rich-text";

describe("studio rich text", () => {
  it("keeps the formatting the editor offers", () => {
    const html = "<h2>Title</h2><p>A <strong>bold</strong> <em>day</em></p><ul><li><p>One</p></li></ul>";
    expect(cleanRichText(html)).toBe(html);
  });
  it("removes scripts, handlers, styles and unsafe links", () => {
    const clean = cleanRichText(
      '<p onclick="x()" style="color:red">Hi<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">a</a><a href="//evil.example">b</a></p>',
    );
    expect(clean).not.toMatch(/script|onclick|onerror|style|img|evil/);
    expect(clean).toContain("Hi");
  });
  it("opens outside links safely and leaves site links alone", () => {
    expect(cleanRichText('<a href="https://example.com">x</a>')).toContain('rel="noopener noreferrer"');
    expect(cleanRichText('<a href="/booking">x</a>')).toBe('<a href="/booking">x</a>');
  });
  it("treats an emptied editor as no description", () => {
    expect(cleanRichText("<p></p>")).toBe("");
  });
});
