"use client";

export function BackToTop() {
  return <button className="back-top" aria-label="Back to top" title="Back to top" onClick={() => {
    document.getElementById("site-top")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }}><span aria-hidden="true">↑</span></button>;
}
