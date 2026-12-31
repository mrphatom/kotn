import path from 'node:path';
import type { Page } from 'playwright';
import type {
  AnimationReport,
  ScrollCouplingClass,
  ScrollCouplingCurve,
  ScrollCouplingSample,
  WebGLReport,
} from '../types.js';

export function parseTransformMatrix(raw: string): { translateY: number; scaleX: number; scaleY: number } {
  if (!raw || raw === 'none') return { translateY: 0, scaleX: 1, scaleY: 1 };
  const m2d = raw.match(/^matrix\(([^)]+)\)$/);
  if (m2d) {
    const nums = m2d[1].split(',').map((s) => parseFloat(s.trim()));
    if (nums.length === 6 && nums.every((n) => Number.isFinite(n))) {
      return {
        scaleX: Math.hypot(nums[0], nums[1]),
        scaleY: Math.hypot(nums[2], nums[3]),
        translateY: nums[5],
      };
    }
  }
  const m3d = raw.match(/^matrix3d\(([^)]+)\)$/);
  if (m3d) {
    const nums = m3d[1].split(',').map((s) => parseFloat(s.trim()));
    if (nums.length === 16 && nums.every((n) => Number.isFinite(n))) {
      return {
        scaleX: Math.hypot(nums[0], nums[1], nums[2]),
        scaleY: Math.hypot(nums[4], nums[5], nums[6]),
        translateY: nums[13],
      };
    }
  }
  return { translateY: 0, scaleX: 1, scaleY: 1 };
}

export function classifyScrollCoupling(input: {
  selector: string;
  tag: string;
  ancestorOverflowHidden: boolean;
  hasStickyAncestor: boolean;
  isFixed?: boolean;
  samples: ScrollCouplingSample[];
}): ScrollCouplingCurve {
  const { selector, tag, ancestorOverflowHidden, hasStickyAncestor, isFixed, samples } = input;
  if (samples.length < 2) {
    return {
      selector,
      tag,
      classification: 'scroll-exit',
      velocityRatio: 1,
      plateauSteps: 0,
      ancestorOverflowHidden,
      hasStickyAncestor,
      opacityChanged: false,
      clipPathChanged: false,
      scaleChanged: false,
      filterChanged: false,
      scrollSpanPct: [samples[0]?.scrollPct ?? 0, samples[samples.length - 1]?.scrollPct ?? 0],
      samples,
    };
  }

  let totalScrollDelta = 0;
  let totalRectMove = 0;
  let plateauSteps = 0;
  let maxPlateau = 0;
  let opacityChanged = false;
  let clipPathChanged = false;
  let scaleChanged = false;
  let filterChanged = false;

  const first = samples[0];
  let activeStart = first.scrollPct;
  let activeEnd = samples[samples.length - 1].scrollPct;
  let sawActive = false;

  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1];
    const cur = samples[i];
    const dScroll = cur.scrollY - prev.scrollY;
    const dRect = prev.rectTop - cur.rectTop; // +dScroll means normal scroll-exit (velocityRatio = 1)
    if (dScroll > 5) {
      totalScrollDelta += dScroll;
      totalRectMove += dRect;
      if (Math.abs(cur.rectTop - prev.rectTop) <= 4) {
        plateauSteps++;
        if (plateauSteps > maxPlateau) maxPlateau = plateauSteps;
      } else {
        plateauSteps = 0;
      }
    }
    const opDiff = Math.abs(cur.opacity - prev.opacity) > 0.02;
    const clipDiff = cur.clipPath !== prev.clipPath;
    const scaleDiff = Math.abs(cur.scaleX - prev.scaleX) > 0.02 || Math.abs(cur.scaleY - prev.scaleY) > 0.02;
    const filterDiff = cur.filter !== prev.filter;
    const tyDiff = Math.abs(cur.translateY - prev.translateY) > 1.5;

    if (opDiff) opacityChanged = true;
    if (clipDiff) clipPathChanged = true;
    if (scaleDiff) scaleChanged = true;
    if (filterDiff) filterChanged = true;

    if (opDiff || clipDiff || scaleDiff || filterDiff || tyDiff) {
      if (!sawActive) {
        activeStart = prev.scrollPct;
        sawActive = true;
      }
      activeEnd = cur.scrollPct;
    }
  }

  const velocityRatio = totalScrollDelta > 0 ? Number((totalRectMove / totalScrollDelta).toFixed(3)) : 1;
  const visualScrub = opacityChanged || clipPathChanged || scaleChanged || filterChanged;
  const transformShifted = samples.some((s) => Math.abs(s.translateY - first.translateY) > 4);

  let classification: ScrollCouplingClass = 'scroll-exit';
  if (isFixed && !hasStickyAncestor) {
    classification = 'fixed-bg';
  } else if (maxPlateau >= 2 && (transformShifted || visualScrub || hasStickyAncestor)) {
    classification = 'pinned-track';
  } else if (Math.abs(velocityRatio) <= 0.15) {
    classification = 'fixed-bg';
  } else if (visualScrub && Math.abs(velocityRatio - 1) <= 0.15) {
    classification = 'viewport-scrub';
  } else if (velocityRatio > 0.15 && velocityRatio < 0.85) {
    classification = 'parallax-lag';
  } else if (velocityRatio > 1.15) {
    classification = 'parallax-lead';
  } else if (visualScrub) {
    classification = 'viewport-scrub';
  }

  return {
    selector,
    tag,
    classification,
    velocityRatio,
    plateauSteps: maxPlateau,
    ancestorOverflowHidden,
    hasStickyAncestor,
    opacityChanged,
    clipPathChanged,
    scaleChanged,
    filterChanged,
    scrollSpanPct: [activeStart, activeEnd],
    samples,
  };
}

export async function extractWebGL(page: Page): Promise<WebGLReport> {
  return page.evaluate(() => {
    const winAny = window as unknown as {
      __SITECRAFT__?: {
        webgl?: {
          contexts: Array<{
            type: string;
            canvas: HTMLCanvasElement;
            drawCalls: number;
            programsLinked: number;
            activeProgramIds: Set<number>;
          }>;
          shaders: Map<number, WebGLReport['shaders'][number]>;
          uniforms: Map<string, WebGLReport['uniforms'][number]>;
        };
      };
      __SITECRAFT_INSPECT_SCENES__?: () => WebGLReport['sceneGraphs'];
    };

    const webgl = winAny.__SITECRAFT__?.webgl;
    const sceneGraphs = winAny.__SITECRAFT_INSPECT_SCENES__ ? winAny.__SITECRAFT_INSPECT_SCENES__() : [];

    if (!webgl) {
      return { contexts: [], shaders: [], uniforms: [], sceneGraphs };
    }

    return {
      contexts: webgl.contexts.map((c) => ({
        type: c.type,
        width: c.canvas?.width || 0,
        height: c.canvas?.height || 0,
        drawCalls: c.drawCalls,
        programsLinked: c.programsLinked,
        activePrograms: c.activeProgramIds?.size || 0,
      })),
      shaders: Array.from(webgl.shaders.values()),
      uniforms: Array.from(webgl.uniforms.values()),
      sceneGraphs,
    };
  });
}

export async function extractAnimationsAndProbeScroll(
  page: Page,
  motionFramesDir: string,
  scrollSteps = 6,
  doScrollProbe = true
): Promise<{ animations: AnimationReport; motionFrames: string[] }> {
  const base = await page.evaluate(() => {
    const winAny = window as unknown as Record<string, unknown>;
    const sc = winAny.__SITECRAFT__ as {
      gsapCalls?: AnimationReport['gsapCalls'];
      listeners?: Map<string, { type: string; target: string; count: number }>;
    } | undefined;

    const htmlClasses = document.documentElement.className || '';
    const hasLenisClass = /lenis/i.test(htmlClasses);
    const lenisInst = winAny.__lenis as { options?: Record<string, unknown> } | undefined;
    const pinSpacerCount = document.querySelectorAll('.pin-spacer').length;

    const libraries: string[] = [];
    if (winAny.gsap || (sc?.gsapCalls?.length ?? 0) > 0 || pinSpacerCount > 0) libraries.push('GSAP');
    if (winAny.ScrollTrigger || pinSpacerCount > 0) libraries.push('ScrollTrigger');
    if (hasLenisClass || lenisInst || winAny.Lenis) libraries.push('Lenis');
    if (winAny.THREE || document.querySelector('canvas')) libraries.push('WebGL / Three.js');
    if (document.querySelector('[data-framer-appear-id], [data-framer-name]')) libraries.push('Framer Motion');
    if (document.querySelector('lottie-player, [data-bm-renderer]')) libraries.push('Lottie');
    if (document.querySelector('[style*="transform"]')) libraries.push('CSS / Motion Transforms');

    const keyframes: Array<{ name: string; body: string }> = [];
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules)) {
          if (rule instanceof CSSKeyframesRule) {
            keyframes.push({ name: rule.name, body: rule.cssText.slice(0, 1400) });
          }
        }
      } catch {
        // cross-origin stylesheet
      }
    }

    const cssAnimations = document.getAnimations().slice(0, 80).map((anim) => {
      const timing = anim.effect?.getTiming();
      const targetEl = (anim.effect as KeyframeEffect | null)?.target as Element | null;
      const id = targetEl?.id ? `#${targetEl.id}` : '';
      const cls =
        targetEl && typeof targetEl.className === 'string' && targetEl.className.trim()
          ? '.' + targetEl.className.trim().split(/\s+/).slice(0, 2).join('.')
          : '';
      return {
        name: (anim as CSSAnimation).animationName || anim.id || 'waapi',
        target: targetEl ? `${targetEl.tagName.toLowerCase()}${id}${cls}` : 'unknown',
        duration:
          typeof timing?.duration === 'number' || typeof timing?.duration === 'string'
            ? timing.duration
            : String(timing?.duration ?? 'auto'),
        easing: timing?.easing ?? 'linear',
        iterations: timing?.iterations ?? 1,
        playState: anim.playState,
      };
    });

    const scrollTriggers: Array<Record<string, unknown>> = [];
    const stGlobal = winAny.ScrollTrigger as { getAll?: () => Array<Record<string, unknown>> } | undefined;
    if (stGlobal?.getAll) {
      for (const st of stGlobal.getAll().slice(0, 50)) {
        const trig = st.trigger as Element | undefined;
        scrollTriggers.push({
          trigger: trig ? `${trig.tagName.toLowerCase()}${trig.id ? '#' + trig.id : ''}` : 'none',
          start: st.start,
          end: st.end,
          pin: Boolean(st.pin),
          scrub: (st.vars as Record<string, unknown> | undefined)?.scrub ?? false,
        });
      }
    }

    const eventListeners = sc?.listeners ? Array.from(sc.listeners.values()).slice(0, 60) : [];

    return {
      libraries,
      gsapCalls: sc?.gsapCalls || [],
      scrollTriggers,
      pinSpacerCount,
      lenis: {
        detected: Boolean(hasLenisClass || lenisInst || winAny.Lenis),
        classOnHtml: hasLenisClass,
        options: lenisInst?.options ? { ...lenisInst.options } : null,
      },
      cssAnimations,
      keyframes: keyframes.slice(0, 35),
      eventListeners,
    };
  });

  if (!doScrollProbe) {
    return {
      animations: { ...base, scrollMotionDiffs: [] },
      motionFrames: [],
    };
  }

  // Tag up to 240 visually relevant elements with persistent data-sc-track IDs so DOM mutations never shift indices
  const scrollHeight = await page.evaluate(() => document.body.scrollHeight);
  const vh = await page.evaluate(() => window.innerHeight);
  const maxScroll = Math.max(0, scrollHeight - vh);

  await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll(
        'section, header, footer, h1, h2, h3, canvas, img, picture, figure, video, [data-scroll], [data-speed], [data-parallax], [style*="transform"], [style*="opacity"], [class*="card"], [class*="sticky"], [class*="hero"]'
      )
    ).slice(0, 260);
    nodes.forEach((el, idx) => el.setAttribute('data-sc-track', String(idx)));
  });

  type RawSnapshotEntry = {
    selector: string;
    tag: string;
    transform: string;
    opacity: string;
    clipPath: string;
    filter: string;
    rectTop: number;
    rectHeight: number;
    ancestorOverflowHidden: boolean;
    hasStickyAncestor: boolean;
    isFixed: boolean;
    actualScrollY: number;
  };

  const snapshotTracked = async (): Promise<Record<string, RawSnapshotEntry>> =>
    page.evaluate(() => {
      const actualScrollY = Math.round(window.scrollY || window.pageYOffset || 0);
      const map: Record<string, RawSnapshotEntry> = {};
      for (const el of Array.from(document.querySelectorAll('[data-sc-track]'))) {
        const trackId = el.getAttribute('data-sc-track');
        if (!trackId) continue;
        const cs = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        const isFixed = cs.position === 'fixed';
        let ancestorOverflowHidden = false;
        let hasStickyAncestor = cs.position === 'sticky';
        let parent = el.parentElement;
        let depth = 0;
        while (parent && depth < 6) {
          const pcs = getComputedStyle(parent);
          if (pcs.overflow === 'hidden' || pcs.overflowY === 'hidden' || pcs.overflowX === 'hidden') {
            ancestorOverflowHidden = true;
          }
          if (pcs.position === 'sticky') {
            hasStickyAncestor = true;
          }
          parent = parent.parentElement;
          depth++;
        }
        const id = el.id ? `#${el.id}` : '';
        const cls =
          typeof el.className === 'string' && el.className.trim()
            ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
            : '';
        map[trackId] = {
          selector: `${el.tagName.toLowerCase()}${id}${cls}`,
          tag: el.tagName.toLowerCase(),
          transform: cs.transform,
          opacity: cs.opacity,
          clipPath: cs.clipPath,
          filter: cs.filter,
          rectTop: Math.round(rect.top * 10) / 10,
          rectHeight: Math.round(rect.height * 10) / 10,
          ancestorOverflowHidden,
          hasStickyAncestor,
          isFixed,
          actualScrollY,
        };
      }
      return map;
    });

  let prevSnap = await snapshotTracked();
  const scrollMotionDiffs: AnimationReport['scrollMotionDiffs'] = [];
  const motionFrames: string[] = [];
  const couplingAccumulator = new Map<
    string,
    {
      selector: string;
      tag: string;
      ancestorOverflowHidden: boolean;
      hasStickyAncestor: boolean;
      isFixed: boolean;
      samples: ScrollCouplingSample[];
    }
  >();

  const recordCoupling = (snap: Record<string, RawSnapshotEntry>, fallbackScrollY: number, scrollPct: number) => {
    for (const [trackId, entry] of Object.entries(snap)) {
      const m = parseTransformMatrix(entry.transform);
      let acc = couplingAccumulator.get(trackId);
      if (!acc) {
        acc = {
          selector: entry.selector,
          tag: entry.tag,
          ancestorOverflowHidden: entry.ancestorOverflowHidden,
          hasStickyAncestor: entry.hasStickyAncestor,
          isFixed: entry.isFixed,
          samples: [],
        };
        couplingAccumulator.set(trackId, acc);
      }
      acc.samples.push({
        scrollY: Number.isFinite(entry.actualScrollY) ? entry.actualScrollY : fallbackScrollY,
        scrollPct,
        rectTop: entry.rectTop,
        rectHeight: entry.rectHeight,
        translateY: Math.round(m.translateY * 10) / 10,
        scaleX: Math.round(m.scaleX * 1000) / 1000,
        scaleY: Math.round(m.scaleY * 1000) / 1000,
        opacity: Math.round((parseFloat(entry.opacity) || 0) * 1000) / 1000,
        clipPath: entry.clipPath,
        filter: entry.filter,
      });
    }
  };

  recordCoupling(prevSnap, 0, 0);

  for (let step = 1; step <= scrollSteps; step++) {
    const pct = Math.round((step / scrollSteps) * 100);
    const y = Math.round((maxScroll * step) / scrollSteps);
    await page.evaluate((targetY) => {
      window.scrollTo({ top: targetY, behavior: 'instant' });
      window.dispatchEvent(new Event('scroll'));
    }, y);
    await page.waitForTimeout(550);

    const framePath = path.join(motionFramesDir, `frame-${String(step).padStart(2, '0')}-${pct}pct.png`);
    await page.screenshot({ path: framePath, fullPage: false });
    motionFrames.push(framePath);

    const curSnap = await snapshotTracked();
    recordCoupling(curSnap, y, pct);
    const samples: AnimationReport['scrollMotionDiffs'][number]['samples'] = [];
    let changedCount = 0;

    for (const [trackId, b] of Object.entries(curSnap)) {
      const a = prevSnap[trackId];
      if (!a) continue;
      if (a.transform !== b.transform || a.opacity !== b.opacity || a.clipPath !== b.clipPath) {
        changedCount++;
        if (samples.length < 10) {
          samples.push({
            selector: b.selector,
            transformBefore: a.transform,
            transformAfter: b.transform,
            opacityBefore: a.opacity,
            opacityAfter: b.opacity,
            ...(a.clipPath !== b.clipPath
              ? { clipPathBefore: a.clipPath, clipPathAfter: b.clipPath }
              : {}),
          });
        }
      }
    }

    scrollMotionDiffs.push({
      scrollY: y,
      scrollPct: pct,
      changedCount,
      samples,
    });
    prevSnap = curSnap;
  }

  const scrollCouplingCurves: ScrollCouplingCurve[] = [];
  for (const acc of couplingAccumulator.values()) {
    const curve = classifyScrollCoupling(acc);
    // Keep non-trivial scroll behaviors (skip pure static normal-flow scroll-exit unless media/canvas)
    if (
      curve.classification !== 'scroll-exit' ||
      curve.tag === 'img' ||
      curve.tag === 'video' ||
      curve.tag === 'canvas'
    ) {
      scrollCouplingCurves.push(curve);
    }
  }

  await page.evaluate(() => {
    document.querySelectorAll('[data-sc-track]').forEach((el) => el.removeAttribute('data-sc-track'));
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
  });
  await page.waitForTimeout(300);

  return {
    animations: {
      ...base,
      scrollMotionDiffs,
      scrollCouplingCurves: scrollCouplingCurves.slice(0, 60),
    },
    motionFrames,
  };
}
