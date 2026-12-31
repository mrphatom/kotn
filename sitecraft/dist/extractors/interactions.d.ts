import type { Page } from 'playwright';
import type { InteractionAction, InteractionRunResult, InteractionStateDiff } from '../types.js';
/**
 * Probes real mouse hover states on top interactive controls (buttons, links, cards)
 * and records exact before -> after computed-style diffs + transitions.
 */
export declare function probeHoverStates(page: Page, maxTargets?: number): Promise<InteractionStateDiff[]>;
/**
 * Standalone live behavioral verification runner (`sitecraft_interact` tool):
 * Executes real mouse/keyboard/scroll actions on a live URL and saves real PNGs + computed style diffs.
 */
export declare function runLiveInteractions(params: {
    url: string;
    actions: InteractionAction[];
    outDir?: string;
    viewportWidth?: number;
    viewportHeight?: number;
}): Promise<InteractionRunResult>;
