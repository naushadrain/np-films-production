"use client";
/** Renew active sessions through an HttpOnly cookie response, with no periodic requests from idle tabs. */
import { useEffect } from "react";
export function SessionRenewal() {
  useEffect(() => {
    let last = 0;
    function renew() {
      if (document.hidden || Date.now() - last < 15 * 60_000) return;
      last = Date.now();
      void fetch("/api/auth/refresh-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
      }).catch(() => {
        last = 0;
      });
    }
    renew();
    window.addEventListener("focus", renew);
    window.addEventListener("keydown", renew);
    window.addEventListener("pointerdown", renew);
    return () => {
      window.removeEventListener("focus", renew);
      window.removeEventListener("keydown", renew);
      window.removeEventListener("pointerdown", renew);
    };
  }, []);
  return null;
}
