import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { afterEach } from 'vitest';

// Animations (Motion, Animate UI) finish instantly in tests, so menus and lists unmount at once.
MotionGlobalConfig.skipAnimations = true;

afterEach(() => {
  cleanup();
  // Navigation prefs (recent, starred, sidebar) live in localStorage; never leak between tests.
  localStorage.clear();
});

// jsdom lacks the pointer-capture and scroll APIs that Radix primitives call.
if (typeof Element !== 'undefined') {
  const proto = Element.prototype as unknown as Record<string, unknown>;
  proto.hasPointerCapture ??= () => false;
  proto.setPointerCapture ??= () => undefined;
  proto.releasePointerCapture ??= () => undefined;
  proto.scrollIntoView ??= () => undefined;
}

// cmdk measures its list with ResizeObserver, which jsdom lacks.
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() {
      /* no-op */
    }
    unobserve() {
      /* no-op */
    }
    disconnect() {
      /* no-op */
    }
  };
}

// Motion (animated backgrounds) reads prefers-reduced-motion through matchMedia, which jsdom
// lacks. Report "no match" for every query; tests that need a match stub it themselves.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}

// Motion's useInView (pauses animations off screen) needs IntersectionObserver, which jsdom lacks.
if (typeof globalThis.IntersectionObserver === 'undefined') {
  globalThis.IntersectionObserver = class {
    readonly root = null;
    readonly rootMargin = '0px';
    readonly thresholds = [0];
    observe() {
      /* no-op */
    }
    unobserve() {
      /* no-op */
    }
    disconnect() {
      /* no-op */
    }
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
}

// Animate UI draws check marks along SVG paths (SVGGeometryElement), which jsdom lacks.
if (typeof window !== 'undefined' && !('SVGGeometryElement' in window)) {
  class SVGGeometryElementStub extends SVGElement {
    getTotalLength() {
      return 0;
    }
  }
  Object.defineProperty(window, 'SVGGeometryElement', { value: SVGGeometryElementStub });
}

// Animate UI glides the list highlight and staggers rows with the Web Animations API, which
// jsdom lacks: animations finish at once.
if (typeof Element !== 'undefined' && typeof Element.prototype.animate !== 'function') {
  Element.prototype.animate = function animate() {
    const animation = {
      finished: Promise.resolve() as Promise<unknown>,
      ready: Promise.resolve(),
      playState: 'finished',
      currentTime: 0,
      onfinish: null,
      oncancel: null,
      cancel: () => undefined,
      finish: () => undefined,
      play: () => undefined,
      pause: () => undefined,
      reverse: () => undefined,
      commitStyles: () => undefined,
      persist: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    };
    animation.finished = Promise.resolve(animation);
    return animation as unknown as Animation;
  };
  Element.prototype.getAnimations = () => [];
}
if (typeof globalThis.KeyframeEffect === 'undefined') {
  globalThis.KeyframeEffect = class {
    target = null;
    getKeyframes() {
      return [];
    }
    setKeyframes() {
      /* no-op */
    }
    getTiming() {
      return {};
    }
    updateTiming() {
      /* no-op */
    }
  } as unknown as typeof KeyframeEffect;
}
if (typeof globalThis.Animation === 'undefined') {
  globalThis.Animation = class {
    finished = Promise.resolve(this);
    ready = Promise.resolve(this);
    playState = 'finished';
    currentTime = 0;
    effect = null;
    onfinish = null;
    oncancel = null;
    cancel() {
      /* no-op */
    }
    finish() {
      /* no-op */
    }
    play() {
      /* no-op */
    }
    pause() {
      /* no-op */
    }
    commitStyles() {
      /* no-op */
    }
  } as unknown as typeof Animation;
}

// jsdom does not implement scrollIntoView.
Element.prototype.scrollIntoView = () => undefined;
