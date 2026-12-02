import Lenis from "lenis";

let lenis: Lenis | null = null;

/** Inertial smooth scrolling. Skipped entirely for users who prefer reduced motion. */
export function startSmoothScroll() {
  if (lenis || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  lenis = new Lenis({
    lerp: 0.09, // lower = glidier
    wheelMultiplier: 0.9,
    touchMultiplier: 1.4,
    anchors: { offset: -72 },
    autoRaf: true,
  });
  return () => {
    lenis?.destroy();
    lenis = null;
  };
}

export const getLenis = () => lenis;
