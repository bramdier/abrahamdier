import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SLIDE_COUNT } from "../data/slides.js";

export function initVerticalScroll({ onProgress, onSlideChange, reducedMotion, lenis }) {
  const sections = gsap.utils.toArray(".scroll-section");

  if (sections.length === 0) {
    return { scrollToSlide: () => {}, getActiveIndex: () => 0, pause: () => {}, resume: () => {} };
  }

  let activeIndex = 0;
  let isPaused = false;
  let lockedScrollY = 0;

  function preventScroll(e) {
    e.preventDefault();
  }

  function getScrollY() {
    return lenis?.scroll ?? window.scrollY;
  }

  function getMaxScroll() {
    return Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
  }

  function getProgress() {
    const maxScroll = getMaxScroll();
    if (maxScroll <= 0) return 0;
    return gsap.utils.clamp(0, 1, getScrollY() / maxScroll);
  }

  function getActiveIndexFromScroll() {
    const marker = getScrollY() + window.innerHeight * 0.4;
    let index = 0;

    sections.forEach((section, i) => {
      if (section.offsetTop <= marker) {
        index = i;
      }
    });

    return index;
  }

  function emitScrollState() {
    if (isPaused) return;

    onProgress?.(getProgress());

    const nextIndex = getActiveIndexFromScroll();
    if (nextIndex !== activeIndex) {
      activeIndex = nextIndex;
      onSlideChange?.(activeIndex);
    }
  }

  function scrollToSlide(index, immediate = false) {
    const targetIndex = gsap.utils.clamp(0, SLIDE_COUNT - 1, index);
    const section = sections[targetIndex];
    if (!section) return;

    const targetScroll = section.offsetTop;

    if (lenis) {
      lenis.scrollTo(targetScroll, { immediate });
      return;
    }

    if (immediate) {
      window.scrollTo(0, targetScroll);
      ScrollTrigger.update();
      return;
    }

    gsap.to(window, {
      scrollTo: { y: targetScroll, autoKill: true },
      duration: reducedMotion ? 0.4 : 1.2,
      ease: "power2.inOut",
      onUpdate: () => ScrollTrigger.update(),
    });
  }

  function pause() {
    if (isPaused) return;

    isPaused = true;
    lockedScrollY = getScrollY();

    window.addEventListener("wheel", preventScroll, { passive: false });
    window.addEventListener("touchmove", preventScroll, { passive: false });

    lenis?.stop();
  }

  function resume() {
    if (!isPaused) return;

    window.removeEventListener("wheel", preventScroll);
    window.removeEventListener("touchmove", preventScroll);

    if (lenis) {
      lenis.scrollTo(lockedScrollY, { immediate: true });
      lenis.start();
    } else {
      window.scrollTo(0, lockedScrollY);
    }

    ScrollTrigger.update();
    isPaused = false;
  }

  if (lenis) {
    lenis.on("scroll", emitScrollState);
  } else {
    window.addEventListener("scroll", emitScrollState, { passive: true });
  }

  window.addEventListener("resize", () => {
    ScrollTrigger.refresh();
    emitScrollState();
  });

  emitScrollState();

  return {
    scrollToSlide,
    getActiveIndex: () => activeIndex,
    pause,
    resume,
    isPaused: () => isPaused,
  };
}
