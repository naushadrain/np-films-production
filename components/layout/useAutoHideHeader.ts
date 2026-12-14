import { useEffect } from "react";

const HIDE_DISTANCE = 24;

/** Reveal on the first upward movement. Require sustained downward travel before hiding again. */
export function useAutoHideHeader(headerId: string, pathname: string) {
  useEffect(() => {
    const header = document.getElementById(headerId);
    if (!header) return;
    const root = document.scrollingElement ?? document.documentElement;
    // Clamp elastic overscroll so a bounce at the bottom doesn't count as scrolling up.
    const readOffset = () => Math.max(0, Math.min(window.scrollY, root.scrollHeight - root.clientHeight));
    let previous = readOffset();
    let downFrom = previous;
    let frame = 0;
    header.removeAttribute("data-scroll-hidden");
    header.toggleAttribute("data-scrolled", previous > 8);

    function onScroll() {
      if (frame || !header) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const current = readOffset();
        const nearTop = current <= header.offsetHeight;
        const movingUp = current < previous;
        if (nearTop || movingUp || header.matches(":has(dialog[open], [aria-expanded=true], :focus-visible), :focus-visible")) {
          downFrom = current;
          header.removeAttribute("data-scroll-hidden");
        } else if (current - downFrom >= HIDE_DISTANCE) {
          header.toggleAttribute("data-scroll-hidden", true);
        }
        header.toggleAttribute("data-scrolled", current > 8);
        previous = current;
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      header.removeAttribute("data-scroll-hidden");
    };
  }, [headerId, pathname]);
}
