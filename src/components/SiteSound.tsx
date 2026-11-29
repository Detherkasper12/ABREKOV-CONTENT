"use client";

import { useEffect, useState } from "react";
import { siteSound, type Sound } from "./home/sound";

// The interface sounds on every page, and the mute switch in the header. One logic for the whole site:
// a breath on hover, a trackpad press on click, a deep sweep when a link opens another page, air when the
// menu opens and closes, a key when typing, one low bell when a form is sent.
// Renders nothing while sound is in preview and not turned on in this browser.
const HOVERABLE = "a[href],button,[role=button],summary,label[for],.tile,.card";

export function SiteSound() {
  const [snd, setSnd] = useState<Sound | null>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const s = siteSound();
    if (!s) return;
    /* eslint-disable react-hooks/set-state-in-effect -- the player exists only in the browser */
    setSnd(s);
    setMuted(s.muted);
    /* eslint-enable react-hooks/set-state-in-effect */
    const off = s.onChange(setMuted);
    let lastHover: Element | null = null;
    // Hover sounds only when the hand moves the mouse, not when the page scrolls under a still cursor.
    let scrolled = 0;
    const onScroll = () => { scrolled = performance.now(); };
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as Element).closest?.(HOVERABLE);
      if (el && el !== lastHover && performance.now() - scrolled > 250) s.play("hover", 0, 60);
      lastHover = el ?? null;
    };
    const click = (e: MouseEvent) => {
      const t = e.target as Element;
      if (t.closest?.(".s-hero .pill")) return; // the slider has its own sounds
      const menu = t.closest?.(".mbtn,.dk-menu,.sh-x");
      if (menu) {
        // The button's state flips after this click, so "not expanded yet" means it is opening.
        const opening = menu.classList.contains("sh-x") ? false : menu.getAttribute("aria-expanded") !== "true";
        return s.play(opening ? "menuOpen" : "menuClose", 0, 120);
      }
      const a = t.closest?.("a[href]") as HTMLAnchorElement | null;
      if (a && a.origin === location.origin && a.pathname !== location.pathname && !a.target) return s.play("page", 0, 200);
      if (t.closest?.(HOVERABLE) && !t.closest?.("input,textarea,select")) s.play("press", 0, 60);
    };
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.key.length > 1 && e.key !== "Backspace") return;
      if ((e.target as Element).closest?.("input,textarea")) s.play("type", 0, 35);
    };
    const submit = () => s.play("success", 0, 400);
    addEventListener("pointerover", over, { passive: true });
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("click", click, true);
    addEventListener("keydown", key, true);
    addEventListener("submit", submit, true);
    return () => {
      off();
      removeEventListener("pointerover", over);
      removeEventListener("scroll", onScroll);
      removeEventListener("click", click, true);
      removeEventListener("keydown", key, true);
      removeEventListener("submit", submit, true);
    };
  }, []);

  if (!snd) return null;
  return (
    <button
      type="button"
      className="sndb"
      aria-pressed={!muted}
      aria-label={muted ? "להפעיל צליל" : "להשתיק צליל"}
      title={muted ? "להפעיל צליל" : "להשתיק צליל"}
      onClick={() => snd.setMuted(!muted)}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12" />}
      </svg>
    </button>
  );
}
