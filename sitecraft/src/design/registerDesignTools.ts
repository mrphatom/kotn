import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  PLATFORM_GUIDES,
  REVIEW_RULES,
  UI_PRINCIPLES,
  UX_PRINCIPLES,
  queryPrinciples,
} from './principlesAndGuides.js';
import {
  createCustomDesignProject,
  extractOklchTokensFromUrlOrCss,
  findDesignSystems,
  getDesignSystemKit,
  getOrUpdateDesignConfig,
  previewDesignSystem,
} from './designSystems.js';
import {
  checkComprehension,
  checkFirstVisit,
  inspectSpacingLive,
  reviewDashboardStructure,
  reviewSvg,
} from './auditors.js';
import {
  makeStudioAsset,
  manageFeatureMap,
  manageIcons,
  manageTeamRules,
  searchSitecraftTools,
} from './studioTools.js';

const jsonOut = (data: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
});

export function registerDesignTools(server: McpServer): void {
  // ==================== 38–41: PRINCIPLES, GUIDES & REVIEW RULES ====================

  server.tool(
    'sitecraft_design_ui_principle',
    'Load visual UI craft principles on demand (hierarchy, typography, color, dark-mode, spacing, cards-and-tables, forms-and-inputs, icon-drawing, motion, dashboards, marketing).',
    {
      topic: z.string().optional().describe('Topic keyword, e.g. hierarchy, typography, color, dark-mode, spacing, cards-and-tables, forms-and-inputs, icon-drawing, motion, dashboards, marketing'),
      query: z.string().optional(),
    },
    async ({ topic, query }) => jsonOut(queryPrinciples(UI_PRINCIPLES, topic, query))
  );

  server.tool(
    'sitecraft_design_ux_principle',
    'Load UX behavior & product-flow principles on demand (clarity, forms, flows, navigation, onboarding, empty-and-error-states, pricing-and-conversion, mobile).',
    {
      topic: z.string().optional().describe('Topic keyword, e.g. clarity, forms, flows, navigation, onboarding, empty-and-error-states, pricing-and-conversion, mobile'),
      query: z.string().optional(),
    },
    async ({ topic, query }) => jsonOut(queryPrinciples(UX_PRINCIPLES, topic, query))
  );

  server.tool(
    'sitecraft_design_get_guide',
    'Load concrete platform or task engineering guide: three-js, react-native, swiftui, dashboard, landing-page, shopify, widget, sales, remotion-video.',
    {
      guide: z.enum([
        'three-js',
        'react-native',
        'swiftui',
        'dashboard',
        'landing-page',
        'shopify',
        'widget',
        'sales',
        'remotion-video',
      ]),
    },
    async ({ guide }) => ({
      content: [{ type: 'text' as const, text: PLATFORM_GUIDES[guide] || 'Guide not found.' }],
    })
  );

  server.tool(
    'sitecraft_design_review_rules',
    'Return deterministic UI review rules for accessibility (WCAG 2.2 AA), visual design, animation, content, comprehension, and ai-features.',
    {
      category: z
        .enum(['all', 'accessibility', 'visual', 'animation', 'content', 'comprehension', 'ai-features'])
        .optional()
        .default('all'),
    },
    async ({ category }) => {
      if (category === 'all') return jsonOut(REVIEW_RULES);
      return jsonOut({ [category]: REVIEW_RULES[category] });
    }
  );

  // ==================== 42–46: DETERMINISTIC AUDITORS (PLAYWRIGHT + STATIC) ====================

  server.tool(
    'sitecraft_design_inspect_spacing',
    'Measure real rendered spacing, alignment, touch targets, interactive overlaps, text clipping, line-length measure, horizontal overflow, and WCAG 2.2 AA contrast (including Tailwind v4 OKLCH/OKLAB) from live Playwright DOM geometry — accepts a live `url` OR raw `html`.',
    {
      url: z.string().url().optional(),
      html: z.string().optional().describe('Optional raw HTML string to render and inspect locally without a dev server'),
      spacing_scale: z.number().int().optional().default(4),
      tolerance: z.number().optional().default(1),
      viewports: z
        .array(z.object({ width: z.number().int(), height: z.number().int() }))
        .optional()
        .default([
          { width: 1440, height: 900 },
          { width: 390, height: 844 },
        ]),
    },
    async (p) =>
      jsonOut(
        await inspectSpacingLive({
          url: p.url,
          html: p.html,
          spacingScale: p.spacing_scale,
          tolerance: p.tolerance,
          viewports: p.viewports,
        })
      )
  );

  server.tool(
    'sitecraft_design_check_comprehension',
    'Run the 5-test comprehension audit (Mom test, 15-second test, Screenshot test, Focus test, Phone/Slide test) on UI copy or JSX/HTML code.',
    {
      screen: z.string().describe('Screen name, e.g. "Hero", "Checkout Form", "Billing Dashboard"'),
      surface: z.enum(['screen', 'slide', 'document', 'workspace', 'phone']).optional(),
      headline: z.string().optional(),
      subtitle: z.string().optional(),
      body: z.array(z.string()).optional(),
      actions: z.array(z.string()).optional(),
      fields: z.array(z.string()).optional(),
      navigation: z.array(z.string()).optional(),
      rows: z.array(z.object({ title: z.string(), detail: z.string().optional() })).optional(),
      code: z.string().optional(),
      known_terms: z.array(z.string()).optional(),
      previous_findings: z
        .array(z.object({ test: z.string(), severity: z.string(), evidence: z.string() }))
        .optional(),
    },
    async (p) =>
      jsonOut(
        await checkComprehension({
          screen: p.screen,
          surface: p.surface,
          headline: p.headline,
          subtitle: p.subtitle,
          body: p.body,
          actions: p.actions,
          fields: p.fields,
          navigation: p.navigation,
          rows: p.rows,
          code: p.code,
          knownTerms: p.known_terms,
          previousFindings: p.previous_findings,
        })
      )
  );

  server.tool(
    'sitecraft_design_review_dashboard',
    'Deterministically review dashboard JSX/TSX source for placeholder text, app shell, tabular-nums on KPIs, loading/empty states, and icon-button ARIA labels.',
    {
      screen: z.string(),
      source: z.string(),
    },
    async (p) => jsonOut(reviewDashboardStructure(p))
  );

  server.tool(
    'sitecraft_design_review_svg',
    'Audit a single custom SVG or a batch `icons` set (viewBox, stroke consistency, geometry, ARIA, Chromium getBBox optical fill & centering) and render live at ship sizes (16px, 24px, 48px) onto light & dark PNG sheets.',
    {
      svg: z.string().optional(),
      icons: z
        .array(z.object({ name: z.string().min(1), svg: z.string().min(1) }))
        .max(24)
        .optional(),
      intent: z.string().optional(),
      sizes: z.array(z.number().int()).optional().default([16, 24, 48]),
    },
    async (p) => jsonOut(await reviewSvg(p))
  );

  server.tool(
    'sitecraft_design_check_first_visit',
    'Walk a live URL through 5 Playwright first-time visitor personas (desktop scanner, mobile thumb, keyboard-only Tab, prefers-reduced-motion, prefers-dark-scheme) and rank friction blockers.',
    {
      url: z.string().url(),
      task: z.string().optional(),
    },
    async (p) => jsonOut(await checkFirstVisit(p))
  );

  // ==================== 47–52: OKLCH EXTRACTION, CATALOG & DESIGN SYSTEM KITS ====================

  server.tool(
    'sitecraft_design_extract_oklch',
    'Extract a live URL or raw CSS into a complete OKLCH brand token sheet with WCAG contrast checks and flat-brand detection.',
    {
      url: z.string().url().optional(),
      css: z.string().optional(),
      name: z.string().optional(),
    },
    async (p) => jsonOut(await extractOklchTokensFromUrlOrCss(p))
  );

  server.tool(
    'sitecraft_design_find_system',
    'Search 12 curated WCAG-AA production design systems (kinetic-obsidian-lime, warm-craft-forest, clinical-alabaster, editorial-swiss-paper, terminal-phosphor, luxury-warm-ivory, consumer-coral-pop, studio-midnight-amber, editorial-ink-cream, fintech-slate-indigo, healthcare-sage-clean, brutalist-mono-volt) matching a product brief.',
    {
      query: z.string(),
      brief: z.string().optional(),
    },
    async ({ query, brief }) => jsonOut({ query, matches: findDesignSystems(query, brief) })
  );

  server.tool(
    'sitecraft_design_create_system',
    'Generate and persist a custom project design system (OKLCH tokens, fonts, radii, AA-checked accent ink, contrast audit) from a prompt and optional live URL, raw brand CSS, or accent hex.',
    {
      prompt: z.string(),
      url: z.string().url().optional(),
      brand_css: z.string().optional().describe('Optional raw CSS tokens to preserve brand palette/fonts'),
      accent_hex: z.string().optional().describe('Optional brand accent color (#hex, rgb, hsl, oklch)'),
      base_design_system_id: z.string().optional(),
      corners: z.enum(['sharp', 'balanced', 'rounded']).optional(),
      platform: z.string().optional(),
    },
    async (p) =>
      jsonOut(
        await createCustomDesignProject({
          prompt: p.prompt,
          url: p.url,
          brandCss: p.brand_css,
          accentHex: p.accent_hex,
          baseDesignSystemId: p.base_design_system_id,
          corners: p.corners,
          platform: p.platform,
        })
      )
  );

  server.tool(
    'sitecraft_design_get_kit',
    'Return a ready-to-drop build kit (CSS OKLCH tokens, Tailwind v4 @theme, and accessible React starter primitives) for any catalog system ID or custom projectId.',
    {
      id: z.string().describe('Catalog designSystemId or custom projectId'),
      target: z.enum(['react', 'html', 'tailwind-v4', 'css']).optional().default('react'),
    },
    async (p) => jsonOut(await getDesignSystemKit(p))
  );

  server.tool(
    'sitecraft_design_preview_system',
    'Render a token-true HTML specimen and capture a Playwright PNG preview (palette swatches, buttons, typography) for any catalog or custom design system.',
    {
      id: z.string().describe('Catalog designSystemId or custom projectId'),
    },
    async ({ id }) => jsonOut(await previewDesignSystem(id))
  );

  server.tool(
    'sitecraft_design_config',
    'Read (`get`) or update (`set`) exact saved design-token overrides (palette, fonts, radius, density, iconLibrary) for a projectId.',
    {
      action: z.enum(['get', 'set']),
      project_id: z.string(),
      overrides: z
        .object({
          name: z.string().optional(),
          iconLibrary: z.string().optional(),
          density: z.enum(['compact', 'comfortable', 'editorial']).optional(),
          palette: z.record(z.string(), z.string()).optional(),
          fonts: z.record(z.string(), z.string()).optional(),
          radius: z.record(z.string(), z.string()).optional(),
        })
        .optional(),
    },
    async (p) =>
      jsonOut(
        await getOrUpdateDesignConfig({
          action: p.action,
          projectId: p.project_id,
          overrides: p.overrides as Parameters<typeof getOrUpdateDesignConfig>[0]['overrides'],
        })
      )
  );

  // ==================== 53–57: ICONS, TEAM RULES, FEATURE MAP, ASSETS & ROUTER ====================

  server.tool(
    'sitecraft_design_icons',
    'Unified icon toolkit: detect installed icon library from package.json, find matching open-source libraries, search live icons via Iconify, and install clean SVG or React TSX icon components.',
    {
      action: z.enum(['detect', 'find_library', 'find_icons', 'install']),
      manifest_content: z.string().optional(),
      query: z.string().optional(),
      library_id: z.string().optional().default('lucide'),
      names: z.array(z.string()).optional(),
      format: z.enum(['svg', 'react']).optional().default('react'),
      target_dir: z.string().optional(),
    },
    async (p) =>
      jsonOut(
        await manageIcons({
          action: p.action,
          manifestContent: p.manifest_content,
          query: p.query,
          libraryId: p.library_id,
          names: p.names,
          format: p.format,
          targetDir: p.target_dir,
        })
      )
  );

  server.tool(
    'sitecraft_design_team_rules',
    'Read (`get`), draft (`propose`), or persist (`set`) standing team design rules stored locally so every agent session respects brand preferences.',
    {
      action: z.enum(['get', 'propose', 'set']),
      markdown: z.string().optional(),
      rule: z.string().optional(),
      why: z.string().optional(),
      where: z.string().optional(),
      file_path: z.string().optional(),
      replace_existing: z.boolean().optional().default(false),
    },
    async (p) =>
      jsonOut(
        await manageTeamRules({
          action: p.action,
          markdown: p.markdown,
          rule: p.rule,
          why: p.why,
          where: p.where,
          filePath: p.file_path,
          replaceExisting: p.replace_existing,
        })
      )
  );

  server.tool(
    'sitecraft_design_feature_map',
    'Initialize, read, upsert, or remove entries in `.sitecraft/feature-map.json` linking product features -> user flows -> source files.',
    {
      action: z.enum(['init', 'read', 'upsert', 'remove']),
      project_dir: z.string().optional(),
      product: z.string().optional(),
      feature: z.string().optional(),
      flow: z.string().optional(),
      files: z.array(z.string()).optional(),
    },
    async (p) =>
      jsonOut(
        await manageFeatureMap({
          action: p.action,
          projectDir: p.project_dir,
          product: p.product,
          feature: p.feature,
          flow: p.flow,
          files: p.files,
        })
      )
  );

  server.tool(
    'sitecraft_design_make_asset',
    'Render token-true studio deliverables (`slides`, `sales-page`, `social-image`) to HTML, PNG, and PDF via Playwright using any catalog or custom design system.',
    {
      format: z.enum(['slides', 'sales-page', 'social-image']),
      company: z.string(),
      offer: z.string(),
      headline: z.string().optional(),
      website: z.string().optional(),
      cta_label: z.string().optional(),
      cta_url: z.string().optional(),
      proof: z.array(z.string()).optional(),
      design_system_id: z.string().optional(),
      out_dir: z.string().optional(),
    },
    async (p) =>
      jsonOut(
        await makeStudioAsset({
          format: p.format,
          company: p.company,
          offer: p.offer,
          headline: p.headline,
          website: p.website,
          ctaLabel: p.cta_label,
          ctaUrl: p.cta_url,
          proof: p.proof,
          designSystemId: p.design_system_id,
          outDir: p.out_dir,
        })
      )
  );

  server.tool(
    'sitecraft_design_search_tools',
    'Semantic router across all 68 SiteCraft tools (34 reverse-engineering + 3 Playwright sessions + 20 design-engineering + 7 Reference Vault + 4 secondary Figma tools) from a plain-English task description.',
    {
      task: z.string(),
      limit: z.number().int().min(1).max(15).optional().default(6),
    },
    async ({ task, limit }) => jsonOut(searchSitecraftTools(task, limit))
  );
}
