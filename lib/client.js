window.__ModuleLoader__.load({
	id: "@albert-wu/dsh-memory-manager",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		const react = require("react");
		const h = react.createElement;
		const { useState, useEffect, useCallback, useRef } = react;

		const STRATEGIES = [
			{ id: "simple", name: "Simple Notes", desc: "每条记忆是最小事实，开销最低，适合偏好/邮箱等短事实。" },
			{ id: "enhanced", name: "Enhanced Notes", desc: "每条记忆是一段保留上下文的叙述，语义完整，适合经历与背景。" },
			{ id: "json", name: "JSON Cards", desc: "类别 → 子类别 → 键值，支持部分更新，适合结构化资料。" },
			{ id: "advanced", name: "Advanced JSON Cards", desc: "在 JSON Cards 上增加 backstory / person / relationship，解决同名实体消歧。" },
		];
		const KINDS = [
			{ id: "semantic", name: "语义" },
			{ id: "episodic", name: "情景" },
			{ id: "procedural", name: "程序" },
		];

        const t = {
            base: "var(--dsw-alias-bg-base, #fff)", surface: "var(--dsw-alias-bg-layer-1, #fff)",
            secondary: "var(--dsw-alias-label-secondary, #61666b)", muted: "var(--dsw-alias-label-tertiary, #81858c)",
            text: "var(--dsw-alias-label-primary, #0f1115)", brand: "var(--dsw-alias-brand-primary, #0f1115)",
            border: "var(--dsw-alias-border-l2, rgba(0,0,0,.10))", error: "var(--dsw-alias-state-error-primary, #ec1313)",
            // Warning text needs a darker light-mode value than the amber token alone.
            warnText: "color-mix(in srgb, var(--dsw-alias-state-warn-primary, #f59e0b) 55%, var(--dsw-alias-label-primary, #0f1115))",
            small: "var(--dsw-radius-sm, 8px)", radius: "var(--dsw-radius-md, 12px)",
            shadow: "var(--dsw-shadow-lv1, 0 1px 2px var(--dsw-alias-border-l1, rgba(0,0,0,.04)))"
        };
        const button = { padding: "8px 14px", minHeight: 36, borderRadius: t.small, border: "1px solid " + t.border, background: t.surface, color: t.text, cursor: "pointer", fontSize: 13, fontFamily: "inherit", fontWeight: 500 };
        const input = { width: "100%", minWidth: 0, boxSizing: "border-box", padding: "9px 12px", borderRadius: t.small, border: "1px solid " + t.border, background: t.surface, color: t.text, fontSize: 13, fontFamily: "inherit", lineHeight: 1.55 };
        const c = {
            page: { height: "100%", overflow: "auto", background: t.base, color: t.text, fontFamily: "var(--dsw-font-family, system-ui, sans-serif)", boxSizing: "border-box" },
            content: { maxWidth: 1040, margin: "0 auto", padding: "32px 32px 48px", boxSizing: "border-box" },
            head: { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 4 },
            title: { fontSize: 22, fontWeight: 600, margin: 0, letterSpacing: "-.4px" },
            sub: { fontSize: 13, lineHeight: 1.7, color: t.secondary },
            tabs: { display: "flex", width: "fit-content", maxWidth: "100%", gap: 4, margin: "24px 0", padding: 4, background: "var(--dsw-alias-bg-skeleton, rgba(0,0,0,.04))", borderRadius: t.radius, boxSizing: "border-box" },
            tab: (active) => ({ ...button, padding: "7px 14px", borderColor: active ? t.border : "transparent", background: active ? t.surface : "transparent", color: active ? t.text : t.secondary, boxShadow: active ? t.shadow : "none", whiteSpace: "nowrap" }),
            card: { border: "1px solid " + t.border, borderRadius: t.radius, padding: 14, marginBottom: 12, background: t.surface },
            memCard: { border: '1px solid var(--dsw-alias-border-l1, ' + t.border + ')', borderRadius: t.radius, padding: 20, marginBottom: 12, background: t.surface },
            detailNote: { fontSize: 13, lineHeight: 1.75, color: t.secondary, overflowWrap: 'anywhere' },
            row: { display: "flex", gap: 12, alignItems: "flex-start" },
            grow: { flex: 1, minWidth: 0 },
            meta: { fontSize: 12, lineHeight: "18px", color: t.secondary, marginTop: 8, display: "flex", alignItems: "center", gap: "6px 8px", flexWrap: "wrap", minWidth: 0 },
            chip: { borderRadius: "var(--dsw-radius-xs, 4px)", padding: "2px 6px", fontSize: 12, lineHeight: "18px", color: t.secondary, background: "var(--dsw-alias-bg-skeleton, rgba(0,0,0,.04))" },
            tagMore: { padding: "2px 6px", borderRadius: "var(--dsw-radius-xs, 4px)", border: "1px solid " + t.border, background: "transparent", color: t.secondary, fontSize: 12, lineHeight: "18px", fontFamily: "inherit", cursor: "pointer" },
            filterGroup: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", minWidth: 0 },
            filterPanel: { display: "flex", flexDirection: "column", gap: 12, marginTop: 8 },
            filterWide: { display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: 20, rowGap: 10 },
            btn: button,
            btnPrimary: { ...button, background: "var(--dsw-alias-button-primary-fill, " + t.brand + ")", borderColor: t.brand, color: "var(--dsw-alias-label-primary-inverted, #fff)", fontWeight: 600 },
            btnDanger: { ...button, color: t.error, borderColor: "color-mix(in srgb, " + t.error + " 35%, transparent)", background: "color-mix(in srgb, " + t.error + " 10%, transparent)" },
            quiet: { ...button, padding: "4px 8px", minHeight: 32, background: "transparent", borderColor: "transparent", color: t.secondary, fontSize: 12, lineHeight: "18px" },
            actionBtn: { ...button, padding: "4px 8px", minHeight: 30, fontSize: 12, lineHeight: "18px" },
            input, area: { ...input, minHeight: 104, resize: "vertical" },
            label: { display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: t.secondary, margin: "10px 0 12px" },
            grid2: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 },
            grid3: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 },
            msg: (kind) => ({ margin: "12px 0", fontSize: 12.5, color: kind === "err" ? t.error : kind === 'info' ? t.secondary : "color-mix(in srgb, var(--dsw-alias-state-success-primary) 70%, var(--dsw-alias-label-primary) 30%)" }),
            strategyCard: (active) => ({ ...button, width: "100%", textAlign: "left", borderColor: active ? t.brand : t.border, background: active ? "color-mix(in srgb, " + t.brand + " 6%, " + t.surface + ")" : t.surface, borderRadius: t.radius, padding: 16, position: "relative" }),
            empty: { textAlign: "center", color: t.secondary, fontSize: 13, padding: "48px 16px", border: "1px dashed " + t.border, borderRadius: t.radius },
            modalOverlay: { position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15,17,21,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, boxSizing: "border-box" },
            modal: { width: "min(720px, 100%)", maxHeight: "min(85vh, 900px)", overflow: "auto", background: t.surface, color: t.text, border: "1px solid " + t.border, borderRadius: t.radius, boxShadow: "var(--dsw-shadow-lv2, 0 12px 40px rgba(0,0,0,.25))", padding: 20, boxSizing: "border-box" },
            modalHead: { display: "flex", alignItems: "center", gap: 12, marginBottom: 14 },
            modalTitle: { fontSize: 18, fontWeight: 600, margin: 0, flex: 1, minWidth: 0 },
            modalBody: { minWidth: 0 },
            filterBar: { display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 },
            filterRow: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
            filterLabel: { fontSize: 11.5, color: t.secondary },
            filterChip: (active) => ({ padding: "5px 10px", borderRadius: 999, border: "1px solid " + (active ? t.brand : t.border), background: active ? "color-mix(in srgb, " + t.brand + " 10%, " + t.surface + ")" : t.surface, color: active ? t.text : t.secondary, fontSize: 12, fontFamily: "inherit", cursor: "pointer" }),
            filterSelect: { ...input, width: "auto", minWidth: 116, padding: "6px 10px", fontSize: 12 },
            filterMeta: { fontSize: 12, lineHeight: "18px", color: t.secondary, marginLeft: "auto" },
            linkBtn: { padding: 0, border: "none", background: "transparent", color: t.secondary, fontSize: 12, fontFamily: "inherit", cursor: "pointer", textDecoration: "underline" }
        };
        const toneStyle = {
            path: { fontSize: 12, color: t.secondary, fontFamily: "var(--ds-font-family-code, ui-monospace, monospace)", display: "block", marginBottom: 2, overflowWrap: "anywhere" },
            meta: { fontSize: 13, color: t.secondary },
            value: { fontSize: 14, color: t.text },
            backstory: { fontSize: 12, color: t.secondary }
        };
        const css = `
            .dshmem-content { container-type:inline-size }
            .dshmem-root .dshmem-content { --mh-accent:color-mix(in srgb,#4272e2 82%,var(--dsw-alias-label-primary,#141821)); --mh-tint:color-mix(in srgb,#447be8 7%,transparent); --mh-line:var(--dsw-alias-border-l2,#e1e5ea); --mh-soft:var(--dsw-alias-label-secondary,#606981); --mh-surface:var(--dsw-alias-bg-layer-1,#fff); max-width:1110px!important; font-size:14px }
            .dshmem-root .dshmem-tabs { display:flex!important; background:none!important; width:100%!important; border-radius:0!important; padding:0!important; border-bottom:1px solid var(--mh-line); margin:16px 0 24px!important; gap:8px!important }
            .dshmem-root .dshmem-tabs button { transition:none!important; border:0!important; background:transparent!important; border-radius:0!important; box-shadow:none!important; padding:10px 14px!important; color:var(--mh-soft)!important; font-size:14px!important }
            .dshmem-root .dshmem-tabs button[aria-selected=true] { color:var(--mh-accent)!important; box-shadow:inset 0 -2px var(--mh-accent)!important; font-weight:600!important }
            .dshmem-root .mh-columns { display:grid; grid-template-columns:minmax(0,1.78fr) minmax(280px,1fr); gap:24px; align-items:start }
            .mh-main,.mh-side { min-width:0; display:grid; grid-template-columns:minmax(0,1fr); gap:20px }
            .mh .mh-save:disabled { opacity:1; background:var(--mh-tint); color:var(--mh-soft) }
            .mh button,.mh input,.mh select,.mh textarea { font:inherit; color:inherit; box-sizing:border-box }
            .mh button,.mh summary { cursor:pointer }
            .mh button:disabled { opacity:.55; cursor:default }
            .mh button { border:none; background:transparent; padding:0 }
            .mh h2,.mh-compose label { font-size:16px; font-weight:600; margin:0; line-height:1.5 }
            .mh-compose label { display:block; font-size:19px }
            .mh small { display:block; color:var(--mh-soft); font-size:12px; line-height:1.65; overflow-wrap:anywhere }
            .mh-side section,.mh-compose { border:1px solid var(--mh-line); background:var(--mh-surface); padding:20px; border-radius:16px }
            .mh-compose { padding:22px; background:linear-gradient(125deg,var(--mh-tint),transparent 92%),var(--mh-surface); border-color:color-mix(in srgb,#4076ed 22%,var(--mh-line)) }
            .mh-compose textarea,.mh-library input,.mh-compose select { display:block; width:100%; border:1px solid var(--mh-line); background:var(--mh-surface); color:inherit; border-radius:10px; padding:10px 12px; margin:14px 0; line-height:1.6; min-width:0 }
            .mh-compose textarea { resize:vertical; min-height:82px; font-size:15px }
            .mh-compose select { width:auto; max-width:62%; margin:0; padding:7px 10px; font-size:13px }
            .mh-line,.mh-setting,.mh-item,.mh-actions { display:flex; gap:10px; align-items:center; justify-content:space-between; min-width:0 }
            .mh .mh-save,.mh-actions button:first-child { background:#305fc8; border-radius:10px; padding:10px 19px; color:white; font-weight:550; white-space:nowrap }
            .mh .mh-link { color:var(--mh-accent); text-align:left; font-size:13px; line-height:1.65 }
            .mh .mh-link:hover { text-decoration:underline }
            .mh-setting { padding:15px 0; border-bottom:1px solid var(--mh-line) }
            .mh-setting strong { display:block; margin-bottom:3px; font-weight:550 }
            .mh .mh-setting [role=switch] { position:relative; border-radius:13px; width:38px; height:22px; flex-shrink:0; background:#8c95a5 }
            .mh-setting [role=switch] i { position:absolute; width:16px; height:16px; top:3px; left:3px; background:white; border-radius:50%; box-shadow:0 1px 3px #17203933 }
            .mh .mh-setting [role=switch][aria-checked=true] { background:var(--mh-accent) }
            .mh-setting [aria-checked=true] i { left:19px }
            .mh-side section>.mh-link,.mh-side section>small { margin-top:14px }
            .mh-count,.mh-item b { display:inline-block; margin-left:8px; border-radius:7px; font-size:12px; background:var(--mh-tint); color:var(--mh-accent); padding:1px 7px; font-weight:500 }
            .mh-item b { margin:0 6px 0 0 }
            .mh-library { padding:3px 2px }
            .mh-library input { margin:12px 0 2px }
            .mh .mh-item { padding:15px 8px; text-align:left; width:100%; border-bottom:1px solid var(--mh-line) }
            .mh-item:hover { background:var(--mh-tint) }
            .mh-text { line-height:1.6; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; overflow-wrap:anywhere; margin-bottom:6px }
            .mh-item>span:last-child { color:var(--mh-soft); font-size:20px }
            .mh-candidate { margin-top:14px; padding-top:12px; border-top:1px solid var(--mh-line); line-height:1.6; overflow-wrap:anywhere }
            .mh-candidate p { margin:7px 0 10px }
            .mh-actions { justify-content:start; margin-top:10px }
            .mh-actions button { font-size:13px; padding:6px 13px!important }
            .mh-more { border-top:1px solid var(--mh-line); margin-top:20px; padding:16px 0; color:var(--mh-soft); font-size:13px }
            .mh-more summary { margin-bottom:14px }
            .mh-empty { padding:26px 0; text-align:center; line-height:2 }
            .mh-feedback { background:var(--mh-tint); border-radius:10px; padding:10px 16px; margin-bottom:14px }
            @container (max-width:740px) {
              .mh-main,.mh-side { display:contents }
              .mh-compose { order:0 }
              .mh-side section:nth-child(2):has(.mh-candidate) { order:1 }
              .mh-library { order:2 }
              .mh-side section,.mh-side>.mh-link { order:3 }
              .dshmem-root .mh-columns { grid-template-columns:minmax(0,1fr); gap:16px }
              .mh-side section,.mh-compose { padding:16px }
              .dshmem-root .dshmem-tabs { gap:3px!important }
              .dshmem-root .dshmem-tabs button { padding:9px 5px!important; font-size:13px!important; flex:1 0 auto!important }
              .mh .mh-save { padding:10px 14px }
            }

            .dshmem-root .mm-workbench { display:grid; grid-template-columns:minmax(0, 1.16fr) minmax(0, 1fr); gap:16px; align-items:start }
            .dshmem-root .mm-box { min-width:0; padding:22px; border:1px solid var(--dsw-alias-border-l2,#ddd); border-radius:16px; background:var(--dsw-alias-bg-layer-1,#fff) }
            .dshmem-root .mm-box { box-shadow:0 5px 20px rgba(30,60,95,.035) }
            .dshmem-root .mm-box h2:before { content:""; display:inline-block; width:4px; height:16px; margin-right:9px; border-radius:4px; background:#527bda; vertical-align:-1px }
            .dshmem-root .mm-box:nth-child(2) h2:before { background:#2b9b82 }
            .dshmem-root .mm-box h2 { margin:0; font-size:19px; letter-spacing:.01em }
            .dshmem-root .mm-box h3 { margin:22px 0 8px; font-size:14px }
            .dshmem-root .mm-note,.dshmem-root .mm-box small { font-size:12px; color:var(--dsw-alias-label-secondary,#686971); line-height:1.7; overflow-wrap:anywhere }
            .dshmem-root .mm-note { margin:8px 0 16px }
            .dshmem-root .mm-box small,.dshmem-root .mm-match span { display:block }
            .dshmem-root .mm-box select,.dshmem-root .mm-box textarea { width:100%; max-width:100% }
            .dshmem-root .mm-link { display:block; text-align:left; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
            .dshmem-root .mm-toggle { display:flex; gap:8px; align-items:center; font-weight:500 }
            .dshmem-root .mm-budget { margin:18px 0 0; font-size:12px }
            .dshmem-root .mm-budget strong { float:right; font-variant-numeric:tabular-nums }
            .dshmem-root .mm-budget progress { width:100%; height:9px; accent-color:#4276d5 }
            .dshmem-root .mm-session { display:flex; justify-content:space-between; gap:12px; align-items:flex-start; padding:15px 0; border-top:1px solid var(--dsw-alias-border-l2,#ddd) }
            .dshmem-root .mm-match { text-align:left; width:100%; color:inherit; font:inherit; line-height:1.65; overflow-wrap:anywhere; border:0; background:transparent; padding:12px 8px; border-radius:8px; cursor:pointer }
            .dshmem-root .mm-match { background:color-mix(in srgb,#527bda 5%,transparent); margin-bottom:6px; padding:12px }
            .dshmem-root .mm-match small { margin-bottom:4px; color:color-mix(in srgb,#527bda 76%,var(--dsw-alias-label-primary,#111)) }
            .dshmem-root .mm-box .mm-toggle { padding:12px; border-radius:10px; background:color-mix(in srgb,#2b9b82 8%,transparent); font-size:14px; cursor:pointer }
            .dshmem-root .mm-toggle input { width:16px; height:16px; accent-color:#23846e }
            .dshmem-root .mm-match:hover { background:var(--dsw-alias-interactive-bg-hover,#8881) }
            .dshmem-root .mm-box summary { margin-top:18px; cursor:pointer; font-size:13px }
            .dshmem-root .mm-box pre { white-space:pre-wrap; overflow-wrap:anywhere; font-size:12px; padding:12px; background:#80808010 }
            .dshmem-root .dshmem-tabs { flex-wrap:wrap; max-width:100% }
            @container (max-width:730px) {
                .dshmem-root .mm-workbench { grid-template-columns:minmax(0,1fr) }
                .dshmem-root .mm-box { padding:16px }
                .dshmem-root .dshmem-dashboard-stats { grid-template-columns:repeat(2,minmax(0,1fr)) }
            }

            .dshmem-root *, .dshmem-root *::before { box-sizing: border-box; }
            .dshmem-root button, .dshmem-root input, .dshmem-root textarea, .dshmem-root select, .dshmem-card { transition: background-color 140ms, border-color 140ms, box-shadow 140ms; }
            .dshmem-root :is(button,input,textarea,select):focus-visible { outline: 2px solid var(--dsw-alias-label-secondary, #61666b); outline-offset: 2px; }
            .dshmem-root .dshmem-card:hover { background: var(--dsw-alias-bg-layer-1, #fff) !important; border-color: var(--dsw-alias-border-l3, rgba(0,0,0,.12)) !important; }
            .dshmem-root .dshmem-pinned, .dshmem-root .dshmem-pinned:hover { border-left: 3px solid var(--dsw-alias-brand-primary, #0f1115) !important; }
            .dshmem-root .dshmem-quiet:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(38,49,72,.06)) !important; }
            .dshmem-root .dshmem-danger:hover, .dshmem-root .dshmem-danger:focus-visible { color: var(--dsw-alias-state-error-primary, #ec1313) !important; background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ec1313) 10%, transparent) !important; }
            .dshmem-root .dshmem-text { overflow-wrap: anywhere; }
            .dshmem-root .dshmem-advanced { border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,.10)); border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-bg-skeleton, rgba(0,0,0,.03)); padding: 0 12px; margin-top: 12px; }
            .dshmem-root .dshmem-advanced summary { list-style: none; cursor: pointer; display: flex; align-items: center; gap: 8px; padding: 10px 0; }
            .dshmem-root .dshmem-advanced summary::-webkit-details-marker { display: none; }
            .dshmem-root .dshmem-advanced summary:hover { color: var(--dsw-alias-label-primary, #0f1115); }
            .dshmem-root .dshmem-advanced[open] summary { border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(0,0,0,.06)); margin-bottom: 8px; }
            .dshmem-root .dshmem-advanced-body { padding: 2px 0 10px; }
            .dshmem-root .dshmem-text[data-collapsed="true"] { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }
            .dshmem-root .dshmem-filter-bar { position: sticky; top: 0; z-index: 5; background: var(--dsw-alias-bg-base, #fff); padding-top: 8px; padding-bottom: 8px; }
            .dshmem-root .dshmem-skeleton { border: 1px solid var(--dsw-alias-border-l2, rgba(0,0,0,.1)); border-radius: var(--dsw-radius-md, 12px); background: var(--dsw-alias-bg-skeleton, rgba(0,0,0,.04)); }
            .dshmem-root input[type=checkbox], .dshmem-root input[type=radio] { accent-color: var(--dsw-alias-brand-primary, #0f1115); }
            .dshmem-root input::placeholder, .dshmem-root textarea::placeholder { color: var(--dsw-alias-label-tertiary, #81858c); opacity: 1; }
            @media(max-width:720px) {
              .dshmem-content { padding: 16px 16px 32px !important; }
              .dshmem-tabs { width: 100% !important; flex-wrap: wrap; margin: 16px 0 !important; }
              .dshmem-tabs button { flex: 1; padding: 7px 9px !important; }
              .dshmem-card { padding: 12px !important; }
              .dshmem-root .dshmem-text[data-collapsed="true"] { -webkit-line-clamp: 5; }
              .dshmem-grid { grid-template-columns: minmax(0,1fr) !important; }
              .dshmem-filter-group { flex-basis: 100%; }
              .dshmem-row { flex-wrap: wrap; }
              .dshmem-row > :first-child { flex-basis: 100% !important; }
              .dshmem-actions { gap: 8px !important; }
              .dshmem-root button { min-height: 36px !important; }
              .dshmem-filter-select { width: 100% !important; }
              .dshmem-filter-panel { gap: 2px !important; margin-top: 0 !important; }
              .dshmem-filter-bar { gap: 2px !important; padding-top: 4px !important; padding-bottom: 4px !important; }
              .dshmem-root .dshmem-filter-bar.dshmem-filters-open { position: static !important; }
              .dshmem-root .dshmem-filter-bar input[type=search] { flex-basis: 100% !important; }
              .dshmem-root .dshmem-actions button { min-height: 44px !important; }
              .dshmem-sub { order: 3; flex-basis: 100%; }
            }
            .dshmem-root .dshmem-card { box-shadow: none; }
            .dshmem-root .dshmem-card:hover { border-color: var(--dsw-alias-border-l2) !important; }
            .dshmem-root .dshmem-hidden { background: var(--dsw-alias-bg-layer-1, #fff); }
            .dshmem-root .dshmem-detail-trigger { min-height: 36px; padding: 6px 10px; }
            .dshmem-root .dshmem-condition, .dshmem-root .dshmem-record-subject { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
            .dshmem-root .dshmem-record-details details > summary, .dshmem-root .dshmem-settings-hub details > summary { min-height: 36px; padding-top: 8px; padding-bottom: 8px; cursor: pointer; }
            .dshmem-root input[type=file]::file-selector-button { border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm,8px); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); padding: 8px 12px; margin-right: 10px; font: inherit; cursor: pointer; }
            .dshmem-root .dshmem-detail-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 18px 24px; margin: 20px 0; }
            .dshmem-root .dshmem-detail-grid dt { font-size: 12px; color: var(--dsw-alias-label-secondary); margin-bottom: 5px; }
            .dshmem-root .dshmem-detail-grid dd { font-size: 13px; margin: 0; line-height: 1.65; overflow-wrap: anywhere; }
            .dshmem-root .dshmem-secondary-details { margin-top: 18px; border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 14px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
            .dshmem-root .dshmem-secondary-details > summary { cursor: pointer; padding: 4px 0; }
            .dshmem-root .dshmem-filter-bar { padding: 0 0 16px; gap: 14px; margin: 0 0 20px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
            .dshmem-root .dshmem-filter-bar.dshmem-filters-open { position: static !important; }
            .dshmem-root .dshmem-search-row { display: flex; gap: 10px; align-items: center; }
            .dshmem-root .dshmem-search-row input { min-width: 0; flex: 1; }
            .dshmem-root .dshmem-view-tabs { display: flex; flex-wrap: wrap; gap: 2px; }
            .dshmem-root .dshmem-view-tabs button { background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 13px; border: 0; border-bottom: 2px solid transparent; padding: 10px 12px; cursor: pointer; border-radius: 5px 5px 0 0; }
            .dshmem-root .dshmem-view-tabs button[aria-pressed=true] { color: var(--dsw-alias-label-primary); border-bottom-color: var(--dsw-alias-brand-primary); font-weight: 600; background: color-mix(in srgb,var(--dsw-alias-brand-primary) 4%,transparent); }
            .dshmem-root .dshmem-view-tabs button:hover { background: var(--dsw-alias-bg-layer-2); }
            .dshmem-root .dshmem-filter-fields { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 0 16px; }
            .dshmem-root .dshmem-filter-fields select { width: 100% !important; }
            .dshmem-root .dshmem-filter-panel { padding: 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md,12px); background: var(--dsw-alias-bg-layer-1); }
            .dshmem-root .dshmem-active-filter { max-width: 100%; display: inline-flex; gap: 8px; align-items: center; padding: 5px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; overflow-wrap: anywhere; }
            .dshmem-root .dshmem-settings-nav { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; margin: 0 0 24px; }
            .dshmem-root .dshmem-settings-nav button { text-align: left; min-width: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md,12px); padding: 16px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); font: inherit; cursor: pointer; }
            .dshmem-root .dshmem-settings-nav button[aria-pressed=true] { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb,var(--dsw-alias-brand-primary) 5%,var(--dsw-alias-bg-layer-1)); }
            .dshmem-root .dshmem-settings-nav strong { display: block; font-size: 14px; margin-bottom: 6px; }
            .dshmem-root .dshmem-settings-nav span { display: block; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
            .dshmem-root :is(button,summary,select,input):focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 3px; }
            .dshmem-root [hidden] { display: none !important; }
            @media(max-width:720px) {
              .dshmem-root .dshmem-filter-bar { gap: 12px !important; padding: 4px 0 16px !important; }
              .dshmem-root .dshmem-filter-panel { padding: 12px; gap: 12px !important; }
              .dshmem-root .dshmem-filter-fields { grid-template-columns: minmax(0,1fr); }
              .dshmem-root .dshmem-card { padding: 16px !important; }
              .dshmem-root .dshmem-detail-trigger, .dshmem-root .dshmem-view-tabs button, .dshmem-root .dshmem-detail-actions button, .dshmem-root .dshmem-active-filter { min-height: 44px !important; }
              .dshmem-root .dshmem-card-footer { gap: 8px; }
              .dshmem-root .dshmem-record-details details > summary, .dshmem-root .dshmem-settings-hub details > summary { min-height: 44px; }
              .dshmem-root .dshmem-settings-nav { gap: 8px; }
              .dshmem-root .dshmem-settings-nav button { padding: 12px; }
            }
            .dshmem-root .dshmem-dashboard-hero { padding: 28px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md,12px); background: linear-gradient(120deg,color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-layer-1)),var(--dsw-alias-bg-base)); margin-bottom: 20px; }
            .dshmem-root .dshmem-dashboard-stats { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 12px; }
            .dshmem-root .dshmem-dashboard-stat { min-width: 0; text-align: left; padding: 18px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md,12px); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; cursor: pointer; overflow-wrap: anywhere; }
            .dshmem-root .dshmem-dashboard-stat:hover { border-color: var(--dsw-alias-brand-primary); }
            @media(max-width:720px) { .dshmem-root .dshmem-dashboard-stats { grid-template-columns: repeat(2,minmax(0,1fr)); } .dshmem-root .dshmem-dashboard-hero { padding: 20px; } }
            @media(max-width:400px) { .dshmem-root .dshmem-dashboard-stats, .dshmem-root .dshmem-dashboard .dshmem-settings-nav { grid-template-columns: minmax(0,1fr); } }
            @media(prefers-reduced-motion:reduce) { .dshmem-root * { transition: none !important; } }
        `;
        function Check() {
            return h("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": true }, h("path", { d: "m5 12 4 4L19 6" }));
        }

		async function rpc(action, payload) {
			const res = await fetch("/api/memory/rpc", {
				method: "POST",
				credentials: "same-origin",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ action, payload }),
			});
			if (!res.ok) throw new Error("HTTP " + res.status);
			return res.json();
		}

		function effectiveStrategy(rec, globalStrategy, rules) {
			if (STRATEGIES.some((s) => s.id === rec?.strategy)) return rec.strategy;
			for (const rule of rules || []) {
				const hit = rule.field === "kind" ? rec.kind === rule.value
					: rule.field === "scope" ? (rec.scope || "global") === rule.value
					: rule.field === "category" ? (rec.category || "").startsWith(rule.value)
					: rule.field === "tag" ? (rec.tags || []).includes(rule.value)
					: false;
				if (hit) return rule.strategy;
			}
			return globalStrategy;
		}

		function renderLine(rec, strategy) {
			if (strategy === "simple") return rec.text || rec.value || "(空)";
			if (strategy === "json") {
				const path = [rec.category, rec.subcategory, rec.key].filter(Boolean).join(".");
				return (path || "memory") + ": " + (rec.value || rec.text || "(空)");
			}
			if (strategy === "advanced") {
				const who = [rec.person, rec.relationship].filter(Boolean).join(" / ");
				const path = [rec.category, rec.subcategory, rec.key].filter(Boolean).join(".");
				return (who ? who + " — " : "") + (path ? path + ": " : "") + (rec.value || rec.text || "(空)") + (rec.backstory ? "（背景：" + rec.backstory + "）" : "");
			}
			return "[" + (rec.kind || "semantic") + "] " + (rec.text || rec.value || "(空)");
		}

		function fmtTime(ts) {
			if (!ts) return "";
			const d = new Date(ts);
			const p = (n) => String(n).padStart(2, "0");
			return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
		}

		function relativeTime(ts) {
			if (!ts) return "";
			const diff = Date.now() - ts;
			const minute = 60000, hour = 3600000, day = 86400000;
			if (diff < 0) return fmtTime(ts);
			if (diff < minute) return "刚刚";
			if (diff < hour) return Math.floor(diff / minute) + " 分钟前";
			if (diff < day) return Math.floor(diff / hour) + " 小时前";
			if (diff < 7 * day) return Math.floor(diff / day) + " 天前";
			return fmtTime(ts).slice(0, 10);
		}

		function renderParts(rec, strategy) {
			const text = rec.text || "";
			const value = rec.value || text || "(空)";
			const path = [rec.category, rec.subcategory, rec.key].filter(Boolean).join(".");
			if (strategy === "json") {
				if (!path) return [{ text: "memory: ", tone: "path" }, { text: value, tone: "value" }];
				return [{ text: path + ": ", tone: "path" }, { text: value, tone: "value" }];
			}
			if (strategy === "advanced") {
				const parts = [];
				const who = [rec.person, rec.relationship].filter(Boolean).join(" / ");
				if (who) parts.push({ text: who + "  ", tone: "meta" });
				if (path) parts.push({ text: path + ": ", tone: "path" });
				parts.push({ text: value, tone: "value" });
				if (rec.backstory) parts.push({ text: "（背景：" + rec.backstory + "）", tone: "backstory" });
				return parts;
			}
			if (strategy === "enhanced") return [{ text: "[" + (rec.kind || "semantic") + "] ", tone: "meta" }, { text: value, tone: "value" }];
			return [{ text: value, tone: "value" }];
		}

		function groupRecords(records, groupBy) {
			if (groupBy === "kind") {
				return [["semantic", "语义"], ["episodic", "情景"], ["procedural", "程序"]]
					.map(([id, label]) => ({ key: id, label, items: records.filter((r) => r.kind === id) }))
					.filter((g) => g.items.length > 0);
			}
			if (groupBy === "time") {
				const now = new Date();
				const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
				const yesterday = today - 86400000;
				return [
					["today", "今天", (ts) => ts >= today],
					["yesterday", "昨天", (ts) => ts >= yesterday && ts < today],
					["earlier", "更早", (ts) => ts < yesterday],
				].map(([key, label, test]) => ({ key, label, items: records.filter((r) => test(r.updatedAt || 0)) }))
					.filter((g) => g.items.length > 0);
			}
			return [];
		}

		function useNarrow() {
			const query = "(max-width: 720px)";
			const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
			useEffect(() => {
				const mq = window.matchMedia(query);
				const onChange = () => setNarrow(mq.matches);
				mq.addEventListener("change", onChange);
				setNarrow(mq.matches);
				return () => mq.removeEventListener("change", onChange);
			}, []);
			return narrow;
		}

		function Field(props) {
			return h("label", { style: c.label }, [props.label, props.children]);
		}

		function Modal({ title, onClose, children }) {
			const dialogRef = useRef(null);
			const closeRef = useRef(onClose);
			closeRef.current = onClose;
			useEffect(() => {
				if (typeof document === "undefined") return;
				const previous = document.activeElement;
				const body = document.body;
				const prevOverflow = body ? body.style.overflow : "";
				if (body) body.style.overflow = "hidden";
				const onKey = (e) => {
					if (e.key === "Escape") { e.preventDefault(); closeRef.current?.(); return; }
					if (e.key !== "Tab" || !dialogRef.current) return;
					const nodes = [...dialogRef.current.querySelectorAll('button, [href], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')].filter((n) => !n.disabled && n.offsetParent !== null);
					if (!nodes.length) return;
					const first = nodes[0], last = nodes[nodes.length - 1];
					if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
					else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
				};
				document.addEventListener("keydown", onKey);
				const timer = setTimeout(() => dialogRef.current?.focus?.(), 0);
				return () => {
					clearTimeout(timer);
					document.removeEventListener("keydown", onKey);
					if (body) body.style.overflow = prevOverflow;
					if (previous && previous.isConnected !== false && typeof previous.focus === 'function') previous.focus();
                    else {
                        const search = document.querySelector('.dshmem-root input[aria-label="搜索记忆"]');
                        if (search && search.offsetParent !== null) search.focus();
                        else document.querySelector('.dshmem-root [role="tab"][aria-selected="true"]')?.focus();
                    }
				};
			}, []);
			return h("div", { className: "dshmem-modal-overlay", style: c.modalOverlay, onClick: closeRef.current }, h("div", {
				ref: dialogRef, role: "dialog", "aria-modal": "true", "aria-label": title, tabIndex: -1, className: "dshmem-modal", style: c.modal, onClick: (e) => e.stopPropagation(),
			}, [
				h("div", { key: "h", style: c.modalHead }, [
					h("h2", { key: "t", style: c.modalTitle }, title),
					h("button", { key: "x", type: "button", "aria-label": "关闭弹窗", style: { ...c.quiet, fontSize: 18, lineHeight: "20px", minHeight: 32, padding: "4px 8px" }, onClick: closeRef.current }, "×"),
				]),
				h("div", { key: "b", style: c.modalBody }, children),
			]));
		}

		function useStore() {
			const [data, setData] = useState(null);
			const [error, setError] = useState("");
			const refresh = useCallback(async () => {
				try {
					const res = await fetch("/api/memory/state", { credentials: "same-origin" });
					if (!res.ok) throw new Error("HTTP " + res.status);
					setData(await res.json());
					setError("");
				} catch (e) {
					setError(String(e.message || e));
				}
			}, []);
			useEffect(() => { refresh(); }, [refresh]);
			useEffect(() => {
				let active = true;
				const timer = setInterval(async () => {
					try {
						const response = await fetch("/api/memory/pending", { credentials: "same-origin" });
						const result = await response.json();
						if (active && response.ok && result.ok) setData((previous) => previous ? { ...previous, pending: result.pending } : previous);
					} catch { /* next poll or manual refresh retries */ }
				}, 10000);
				return () => { active = false; clearInterval(timer); };
			}, []);
			return { data, setData, error, refresh };
		}

        function memorySummary(rec, strategy) {
            if (['json', 'advanced'].includes(strategy) && rec.value) {
                const label = [rec.category, rec.subcategory, rec.key].filter(Boolean).join(' / ');
                return (label ? label + '：' : '') + rec.value;
            }
            return rec.text || rec.value || '（空记忆）';
        }
        function MemoryRow({ rec, strategy, rules, projects = [], onDetails }) {
            const state = serviceState(rec);
            const project = projects.find(p => p.id === rec.projectId);
            const subject = [rec.person, rec.relationship].filter(Boolean).join(' · ');
            const badges = [rec.pinned && ['pinned', '常驻'], rec.visibility === 'hidden' && ['hidden', '已隐藏'], state !== '当前有效' && ['state', state]].filter(Boolean);
            return h('article', { className: 'dshmem-card' + (rec.pinned ? ' dshmem-pinned' : '') + (rec.visibility === 'hidden' ? ' dshmem-hidden' : ''), style: c.memCard }, [
                badges.length ? h('div', { key: 'badges', className: 'dshmem-card-flags', style: { ...c.filterRow, gap: 6, marginBottom: 10 } }, badges.map(([id, label]) => h('span', { key: id, className: 'dshmem-' + id + '-badge', style: { ...c.chip, color: id === 'pinned' ? t.brand : t.warnText } }, label))) : null,
                subject ? h('div', { key: 'subject', className: 'dshmem-record-subject', style: { fontSize: 12, color: t.secondary, marginBottom: 6, overflowWrap: 'anywhere' } }, subject) : null,
                h('div', { key: 'body', id: 'dshmem-text-' + rec.id, className: 'dshmem-text', 'data-collapsed': 'true', style: { fontSize: 15, lineHeight: 1.75, whiteSpace: 'pre-wrap', color: t.text } }, memorySummary(rec, effectiveStrategy(rec, strategy, rules))),
                rec.conditions ? h('p', { key: 'condition', className: 'dshmem-condition', style: { margin: '8px 0 0', fontSize: 12, lineHeight: 1.6, color: t.secondary } }, '适用于：' + rec.conditions) : null,
                h('div', { key: 'footer', className: 'dshmem-card-footer', style: { display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between', marginTop: 16 } }, [
                    h('div', { key: 'meta', style: { fontSize: 12, color: t.secondary, minWidth: 0, overflowWrap: 'anywhere' } }, [
                        h('span', { key: 'scope' }, rec.scope === 'project' ? (project?.name || '项目记忆') : '全局记忆'),
                        rec.updatedAt ? h('span', { key: 'time' }, ' · ' + relativeTime(rec.updatedAt)) : null,
                    ]),
                    h('button', { key: 'details', type: 'button', className: 'dshmem-quiet dshmem-detail-trigger', style: { ...c.quiet, flexShrink: 0 }, 'aria-label': '查看记忆详情', 'aria-describedby': 'dshmem-text-' + rec.id, 'aria-haspopup': 'dialog', onClick: () => onDetails(rec) }, '查看详情 ›'),
                ]),
            ]);
        }
        function MemoryDetails({ rec, projects = [], records = [], history = [], onEdit, onToggleVisibility, onPin, onDelete }) {
            const [busy, setBusy] = useState(false);
            const [error, setError] = useState('');
            const act = async callback => {
                if (busy) return;
                setBusy(true); setError('');
                try { if (await callback(rec) === false) setError('操作未完成，请重试。'); }
                catch (err) { setError(err.message || '操作失败'); }
                finally { setBusy(false); }
            };
            const project = projects.find(p => p.id === rec.projectId);
            const readonly = [
                rec.conditions && '适用条件：' + rec.conditions,
                rec.person && '主体：' + [rec.person, rec.relationship].filter(Boolean).join(' · '),
                rec.validFrom != null && '生效：' + fmtTime(rec.validFrom),
                rec.validUntil != null && '失效：' + fmtTime(rec.validUntil),
                rec.occurredAt != null && '发生时间：' + fmtTime(rec.occurredAt),
                serviceState(rec) !== '当前有效' && '状态：' + serviceState(rec),
            ].filter(Boolean);
            const changes = history.filter(h => h.memoryId === rec.id).sort((a, b) => (b.at || 0) - (a.at || 0));
            return h('div', { className: 'dshmem-record-details' }, [
                h('p', { key: 'text', style: { margin: '0 0 20px', fontSize: 16, lineHeight: 1.85, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, rec.value || rec.text || '（空记忆）'),
                h('div', { key: 'actions', className: 'dshmem-detail-actions', style: { ...c.filterRow, paddingBottom: 20, borderBottom: '1px solid ' + t.border } }, [
                    h('button', { key: 'edit', type: 'button', style: c.btnPrimary, disabled: busy, 'aria-label': '修改记忆', onClick: () => onEdit(rec) }, '修改'),
                    onPin && h('button', { key: 'pin', type: 'button', style: c.btn, disabled: busy, onClick: () => act(onPin) }, rec.pinned ? '取消常驻' : '设为常驻'),
                    h('button', { key: 'visibility', type: 'button', style: c.btn, disabled: busy, 'aria-label': rec.visibility === 'hidden' ? '恢复为对 Agent 可见' : '对 Agent 隐藏', 'aria-pressed': rec.visibility === 'hidden', onClick: () => act(onToggleVisibility) }, rec.visibility === 'hidden' ? '恢复使用' : '停止使用'),
                ]),
                h('p', { key: 'scope', style: c.detailNote }, '范围：' + (rec.scope === 'project' ? project?.name || (rec.projectId ? '项目记忆' : '项目未归属') : '全局') + ' · ' + (rec.visibility === 'hidden' ? '已停止提供给 Agent' : '正在使用')),
                h('p', { key: 'visibility-help', style: { fontSize: 12, lineHeight: 1.7, color: t.secondary } }, '停止使用后记录仍保留，可随时恢复；恢复不等于取消有效期、历史或冲突状态。'),
                error ? h('p', { key: 'error', role: 'alert', style: c.msg('err') }, error) : null,
                readonly.length ? h('p', { key: 'context', style: c.detailNote }, '保留的限定：' + readonly.join('；')) : null,
                h(EvidenceDetails, { key: 'source', rec, records }),
                h('details', { key: 'history', className: 'dshmem-secondary-details' }, [
                    h('summary', { key: 's' }, '修改记录'),
                    ...(changes.length ? changes.slice(0, 10).map(change => h('p', { key: change.id, style: c.detailNote }, fmtTime(change.at) + '：' + (change.before?.text || '') + ' → ' + (change.after?.text || ''))) : [h('p', { key: 'none', style: c.detailNote }, '暂无修改记录。')]),
                ]),
                h('div', { key: 'danger', style: { borderTop: '1px solid ' + t.border, marginTop: 24, paddingTop: 16 } }, h('button', { type: 'button', className: 'dshmem-quiet dshmem-danger', disabled: busy, style: { ...c.quiet, color: t.error }, 'aria-label': '删除记忆', onClick: () => act(onDelete) }, '删除这条记忆')),
            ]);
        }

const STATUS_LABELS = { active: '当前有效', historical: '历史记录', conflict: '待确认冲突', superseded: '已被取代' };
        function serviceState(rec) {
            if (rec.serviceStatus) return rec.serviceStatus;
            if (rec.supersededBy) return '已被取代';
            if (rec.scope === 'project' && !rec.projectId) return '项目未归属';
            if ((rec.status || 'active') !== 'active') return STATUS_LABELS[rec.status] || rec.status;
            if (rec.validFrom != null && rec.validFrom > Date.now()) return '尚未生效';
            if (rec.validUntil != null && rec.validUntil <= Date.now()) return '已过期';
            return '当前有效';
        }
        function localTimeValue(time) {
            if (time == null) return '';
            const date = new Date(time);
            return new Date(time - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        }
        function EvidenceDetails({ rec, records = [] }) {
            return h('details', { style: { marginTop: 10, fontSize: 12, color: t.secondary, overflowWrap: 'anywhere' } }, [
                h('summary', { key: 's', style: { cursor: 'pointer' } }, '查看依据'),
                h('blockquote', { key: 'e', style: { whiteSpace: 'pre-wrap', margin: '8px 0', paddingLeft: 12, borderLeft: '2px solid ' + t.border } }, rec.evidence || '旧记录或手动记录未附原句，不表示来源已经核实。'),
                h('p', { key: 'ref' }, '来源会话：' + (rec.sourceSessionId || '未记录') + ' · 消息：' + (rec.sourceMessageId || '未记录') + (rec.sourceEventSeq != null ? ' · 事件 #' + rec.sourceEventSeq : '')),
                h('p', { key: 'time' }, '观察时间：' + (rec.observedAt ? fmtTime(rec.observedAt) : '未记录') + ' · 确认方式：' + (rec.confirmation || '旧记录/未知')),
                h('p', { key: 'refs' }, '关联依据记录：' + ((rec.evidenceRefs || []).map(ref => ref.recordId).join('、') || '无')),
                ...(rec.evidenceRefs || []).map(ref => {
                    const source = records.find(row => row.id === ref.recordId);
                    return h('details', { key: ref.recordId, style: { margin: '6px 0' } }, [
                        h('summary', { key: 's', style: { cursor: 'pointer' } }, '关联来源 ' + ref.recordId + (source ? ' · ' + serviceState(source) + (source.visibility === 'hidden' ? ' · 已隐藏（管理可见）' : '') : ' · 原记录已删除或不在当前视图')),
                        source ? h('div', { key: 'source', style: { whiteSpace: 'pre-wrap' } }, '原记录陈述：' + source.text + '\n保存原句：' + (source.evidence || '未附原句') + '\n来源会话：' + (source.sourceSessionId || '未知') + ' · 消息：' + (source.sourceMessageId || '未知')) : null,
                    ]);
                }),
                h('p', { key: 'note' }, '仅显示已保存的原句与引用，不自动读取整段会话。原会话可能未加载或已删除；修改后的事实需结合原句与确认方式核对。'),
            ]);
        }

		function MemoryForm(props) {
            const { initial, onSubmit, onCancel, onDirty, embedded } = props;
            const [form, setForm] = useState(() => ({ text: initial?.value || initial?.text || '', scope: initial?.scope || 'global', projectId: initial?.projectId || '' }));
            const set = k => e => setForm({ ...form, [k]: e.target.value });
            const [saving, setSaving] = useState(false);
            const [error, setError] = useState('');
            const baseline = useRef(JSON.stringify(form));
            useEffect(() => { onDirty?.(JSON.stringify(form) !== baseline.current); }, [form, onDirty]);
            const submit = async () => {
                if (saving || !form.text.trim()) return;
                setSaving(true); setError('');
                try {
                    if (form.scope === 'project' && !form.projectId) throw new Error('请明确选择项目，或改为全局记忆');
                    await onSubmit({ text: form.text.trim(), scope: form.scope, projectId: form.scope === 'project' ? form.projectId : '', expected: initial || null });
                    baseline.current = JSON.stringify(form); onDirty?.(false);
                } catch (error) { setError('保存失败：' + error.message); }
                finally { setSaving(false); }
            };
            const kept = initial && [initial.conditions, initial.person, initial.validFrom, initial.validUntil, initial.evidenceRefs?.length].filter(Boolean);
            return h('div', { style: embedded ? { ...c.card, border: 'none', padding: 0, marginBottom: 0, background: 'transparent' } : c.card }, [
                h(Field, { key: 't', label: '记忆内容（必填）' }, h('textarea', { style: c.area, required: true, 'aria-required': true, value: form.text, onChange: set('text'), placeholder: '例如：用户偏好靠窗座位，且是素食者。' })),
                h(Field, { key: 'scope', label: '适用范围' }, h('select', { 'aria-label': '适用范围', style: c.input, value: form.scope, onChange: set('scope') }, [h('option', { key: 'g', value: 'global' }, '全局 · 所有会话'), h('option', { key: 'p', value: 'project' }, '项目 · 仅指定项目')])),
                form.scope === 'project' ? h(Field, { key: 'project', label: '项目归属' }, h('select', { 'aria-label': '项目归属', style: c.input, value: form.projectId, onChange: set('projectId') }, [
                    h('option', { key: '', value: '' }, '请选择项目'),
                    ...(form.projectId && !(props.projects || []).some(p => p.id === form.projectId) ? [h('option', { key: form.projectId, value: form.projectId }, form.projectId)] : []),
                    ...(props.projects || []).map(p => h('option', { key: p.id, value: p.id }, p.name + ' · ' + p.path)),
                ])) : null,
                h('p', { key: 'simple-hint', style: c.detailNote }, '用一句话写清楚即可。适用条件请直接写在正文里，例如「仅工作日偏好深色主题」。'),
                kept?.length ? h('p', { key: 'kept', style: c.detailNote }, '原有条件、时间范围与来源依据会保留；此处只修改记忆正文和范围。') : null,
                h('div', { key: 'a', style: { display: 'flex', gap: 8, marginTop: 14 } }, [
                    h('button', { key: 's', style: c.btnPrimary, disabled: saving || !form.text.trim(), onClick: submit }, saving ? '保存中…' : initial ? '保存修改' : '新增记忆'),
                    onCancel ? h('button', { key: 'c', style: c.btn, disabled: saving, onClick: onCancel }, '取消') : null,
                ]),
                error ? h('p', { key: 'error', role: 'alert', style: c.msg('err') }, error) : null,
            ]);
        }

function SettingsPanel(props) {
            const { data, onSaved, onDirty } = props;
            const withDefaults = settings => ({ injectMode: 'summary', pinnedBudget: 2000, autoCaptureInterval: 3, ...settings, strategyRules: settings.strategyRules || [], entryPlacement: settings.entryPlacement || 'both' });
            const [form, setForm] = useState(() => withDefaults(data.settings));
            const [msg, setMsg] = useState('');
            const [saving, setSaving] = useState(false);
            const savingRef = useRef(false);
            const baseline = useRef(JSON.stringify(withDefaults(data.settings)));
            const formDirty = JSON.stringify(form) !== baseline.current;
            useEffect(() => { onDirty?.(formDirty); }, [formDirty, onDirty]);
            useEffect(() => { if (!formDirty) { baseline.current = JSON.stringify(withDefaults(data.settings)); setForm(withDefaults(data.settings)); } }, [data.settings]);
            const save = async () => {
                if (savingRef.current) return;
                savingRef.current = true; setSaving(true); setMsg('');
                try {
                    const res = await rpc('settings', form);
                    if (!res.ok) throw new Error(res.error || '未知错误');
                    const settings = res.settings || form;
                    baseline.current = JSON.stringify(withDefaults(settings)); setForm(withDefaults(settings)); onDirty?.(false); onSaved(settings); setMsg('已保存');
                    setTimeout(() => window.dispatchEvent(new CustomEvent('dsh-memory:placement', { detail: { placement: settings.entryPlacement } })), 700);
                } catch (error) { setMsg('保存失败：' + error.message); }
                finally { savingRef.current = false; setSaving(false); }
            };
            return h('fieldset', { disabled: saving, 'aria-label': '记忆偏好设置', style: { border: 0, margin: 0, padding: 0, minWidth: 0 } }, [
                h('p', { key: 'intro', style: c.detailNote }, '可在总览直接调整自动记忆。已有格式、预算和自定义规则不会因本页简化而改变。'),
                h('div', { key: 'inj', style: { ...c.card, marginTop: 16 } }, [
                    h('h3', { key: 'title', style: { fontSize: 15, margin: '0 0 12px' } }, '记忆如何提供给 Agent'),
                    h('label', { key: 'l', style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 } }, [
                        h('input', { key: 'i', type: 'checkbox', checked: form.inject !== false, onChange: e => setForm({ ...form, inject: e.target.checked }) }),
                        '按需提供参考记忆',
                    ]),
                    h('label', { key: 'ac', style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginTop: 10 } }, [
                        h('input', { key: 'i', type: 'checkbox', disabled: data.llmAvailable === false, checked: data.llmAvailable !== false && form.autoCapture === true, onChange: e => setForm({ ...form, autoCapture: e.target.checked }) }),
                        '对话后自动寻找值得记住的新事实',
                    ]),
                    form.inject !== false && h('label', { key: 'mode', style: { display: 'block', marginTop: 14, fontSize: 13 } },
                        '遇到相关问题时',
                        h('select', { value: form.injectMode, style: { ...c.input, marginTop: 6 }, onChange: e => setForm({ ...form, injectMode: e.target.value }) },
                            h('option', { value: 'hybrid' }, '优先相关记忆，空间充足时补充画像'),
                            h('option', { value: 'details' }, '只用相关记忆'),
                            h('option', { value: 'summary' }, '优先使用已有画像，没有画像时匹配记忆'))),
                    data.llmAvailable === false ? h('p', { key: 'unavailable', style: { fontSize: 12, color: t.secondary } }, 'LLM 服务不可用，自动沉淀已禁用') : null,
                ]),
                h('div', { key: 'place', style: { ...c.card, marginTop: 16 } }, [
                    h('div', { key: 't', style: { fontSize: 14, fontWeight: 600, marginBottom: 10 } }, '入口位置'),
                    h('div', { key: 'g', className: 'dshmem-grid', role: 'radiogroup', 'aria-label': '入口位置', style: c.grid3 }, [
                        ['both', '两处都显示', '侧边栏 + 左下角设置'], ['sidebar', '仅侧边栏', '左侧栏的面板列表'], ['settings', '仅设置页', '左下角设置 → 记忆'],
                    ].map(([id, name, desc]) => h('label', { key: id, style: c.strategyCard(form.entryPlacement === id) }, [
                        h('span', { key: 'n', style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600 } }, [h('input', { key: 'r', type: 'radio', name: 'dshmem-placement', value: id, checked: form.entryPlacement === id, onChange: () => setForm({ ...form, entryPlacement: id }) }), name]),
                        h('span', { key: 'd', style: { display: 'block', color: t.secondary, marginTop: 6, fontSize: 12, lineHeight: 1.5 } }, desc),
                    ]))),
                ]),
                h('div', { key: 'a', style: { display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 } }, [
                    h('button', { key: 's', style: c.btnPrimary, disabled: saving, onClick: save }, saving ? '保存中…' : '保存设置'),
                    formDirty ? h('span', { key: 'dirty', style: { fontSize: 12, color: t.secondary } }, '有未保存修改') : null,
                    msg ? h('span', { key: 'm', role: 'status', style: c.msg(msg === '已保存' ? 'ok' : 'err') }, msg) : null,
                ]),
            ]);
        }

function IoPanel(props) {
			const { refresh, onDirty } = props;
			const [text, setText] = useState("");
            const [exportText, setExportText] = useState('');
            const [busy, setBusy] = useState(false);
            const fileRead = useRef(0);
            useEffect(() => () => { fileRead.current++; }, []);
			const [mode, setMode] = useState("merge");
			const [msg, setMsg] = useState("");
			const [msgKind, setMsgKind] = useState("info");
			const notify = (text, kind = "info") => { setMsg(text); setMsgKind(kind); };
			const doExport = async () => {
                if (busy) return; setBusy(true);
                try {
				const res = await rpc("export");
                if (!res.ok) throw new Error(res.error || '无法导出');
				const json = JSON.stringify(res.data, null, 2);
				setExportText(json);
				try {
					const blob = new Blob([json], { type: "application/json" });
					const a = document.createElement("a");
					a.href = URL.createObjectURL(blob);
					a.download = "dsh-memory-export.json";
					a.click();
					setTimeout(() => URL.revokeObjectURL(a.href), 2000);
					notify("已导出并开始下载", "ok");
				} catch (e) { notify("已生成 JSON，可手动复制", "info"); }
                } catch (error) { notify('导出失败：' + error.message, 'err'); }
                finally { setBusy(false); }
			};
			const doImport = async () => {
                if (busy) return;
				let data;
				try { data = JSON.parse(text); } catch (e) { notify("JSON 解析失败：" + e.message, "err"); return; }
                setBusy(true);
				try {
					const checked = await rpc("preview-import", { data, mode });
					if (!checked.ok) { notify("预览失败：" + (checked.error || ""), "err"); return; }
					const p = checked.preview;
					const summary = "新增 " + p.newCount + " / 更新 " + p.updateCount + " / 无变化 " + p.keptCount + " / 无效 " + p.invalidCount + (p.settingsChanged ? "；设置将改变" : "");
					notify(summary, "info");
					if (p.invalidCount) { notify(summary + "。请修正无效记录后重试。", "err"); return; }
					if (!confirm(summary + (mode === "replace" ? "。将替换现有记忆并自动备份。" : "。") + "确认导入？")) return;
					const res = await rpc("import", { data, mode });
					if (res.ok) { notify("导入完成，共 " + res.count + " 条", "ok"); onDirty?.(false); await refresh(); } else notify("导入失败：" + (res.error || ""), "err");
				} catch (error) { notify("导入失败：" + (error.message || error), "err"); }
                finally { setBusy(false); }
			};
			return h("div", null, [
				h("div", { key: "e", style: { ...c.card } }, [
					h("div", { key: "t", style: { fontSize: 14, fontWeight: 600, marginBottom: 8 } }, "导出"),
					h("div", { key: "d", style: { fontSize: 12, color: t.secondary, marginBottom: 10 } }, "导出全部记忆、设置与历史为 JSON，便于备份或迁移到另一台机器。"),
					h("button", { key: "b", style: c.btnPrimary, disabled: busy, onClick: doExport }, "导出 JSON"),
                    exportText ? h('details', { key: 'export-content', className: 'dshmem-secondary-details' }, [h('summary', { key: 's' }, '查看或复制导出的内容'), h('textarea', { key: 'json', readOnly: true, 'aria-label': '导出的 JSON', style: { ...c.area, marginTop: 10, fontFamily: 'ui-monospace, monospace' }, value: exportText })]) : null,
				]),
				h("div", { key: "i", style: { ...c.card } }, [
					h("div", { key: "t", style: { fontSize: 14, fontWeight: 600, marginBottom: 8 } }, "导入（先预览）"),
                    h('p', { key: 'd', style: c.detailNote }, '选择记忆备份文件，先预览变化，再确认导入。默认合并，不会清空未匹配的记录。'),
                    h('label', { key: 'file', style: c.label }, ['选择 JSON 备份文件', h('input', { key: 'input', type: 'file', accept: '.json,application/json', 'aria-label': '选择记忆备份文件', disabled: busy, style: { ...c.input, fontSize: 12 }, onChange: async e => {
                        const file = e.target.files?.[0]; if (!file) return;
                        const generation = ++fileRead.current; setText(''); onDirty?.(false);
                        if (file.size > 20 * 1024 * 1024) { notify('文件超过 20 MB，请选择较小的备份。', 'err'); return; }
                        try { const content = await file.text(); if (generation !== fileRead.current) return; setText(content); onDirty?.(!!content.trim()); notify('已读取 ' + file.name + '，可点击「预览导入」。', 'info'); }
                        catch (err) { if (generation === fileRead.current) notify('读取失败：' + err.message, 'err'); }
                    } })]),
                    text.trim() ? h('p', { key: 'ready', style: { fontSize: 12, color: t.secondary } }, '导入内容已就绪 · ' + text.length + ' 字符') : null,
                    h('details', { key: 'paste', className: 'dshmem-secondary-details' }, [
                        h('summary', { key: 's' }, '或粘贴 / 检查 JSON 内容'),
                        h('textarea', { key: 'a', 'aria-label': '待导入的 JSON', spellCheck: false, disabled: busy, style: { ...c.area, marginTop: 10, minHeight: 160, fontFamily: 'var(--ds-font-family-code, ui-monospace, monospace)', fontSize: 12 }, value: text, onChange: e => { fileRead.current++; setText(e.target.value); onDirty?.(!!e.target.value.trim()); }, placeholder: '粘贴导出的 JSON 备份…' }),
                    ]),
					h("div", { key: "r", style: { display: "flex", gap: 10, alignItems: "center", marginTop: 10 } }, [
                        h("div", { key: "m", role: "group", "aria-label": "导入方式", style: { ...c.tabs, margin: 0 } }, ["merge", "replace"].map((m) => h("button", { key: m, "aria-pressed": mode === m, style: c.tab(mode === m), disabled: busy, onClick: () => setMode(m) }, m === "merge" ? "合并" : "替换"))),
						h("button", { key: "b", style: c.btnPrimary, disabled: busy || !text.trim(), onClick: doImport }, "预览导入"),
					]),
				]),
				h("details", { key: "c", style: { ...c.card, background: t.surface } }, [
					h("summary", { key: "t", style: { fontSize: 13, color: t.secondary, cursor: 'pointer' } }, "危险操作 · 清空记忆"),
					h("div", { key: "d", style: { fontSize: 12, color: t.secondary, marginBottom: 10 } }, "清空全部记忆，不可撤销（建议先导出备份）。"),
					h("button", { key: "b", style: c.btnDanger, disabled: busy, onClick: async () => {
                        if (busy) return;
						if (!confirm("确定清空全部记忆？建议先导出备份。")) return;
                        setBusy(true); fileRead.current++;
                        try {
                            const result = await rpc('clear', {}); if (!result.ok) throw new Error(result.error || '清空失败');
                            await refresh(); setText(''); onDirty?.(false); notify('已清空', 'ok');
                        } catch (error) { notify('清空失败：' + error.message, 'err'); }
                        finally { setBusy(false); }
					} }, "清空全部记忆"),
				]),
				msg ? h("div", { key: "m", role: "status", style: c.msg(msgKind) }, msg) : null,
			]);
		}

        function SettingsHub({ data, refresh, onDirty, onSaved }) {
            const [section, setSection] = useState('preferences');
            const [preferencesDirty, setPreferencesDirty] = useState(false);
            const [importDirty, setImportDirty] = useState(false);
            useEffect(() => { onDirty?.(preferencesDirty || importDirty); }, [preferencesDirty, importDirty, onDirty]);
            return h('div', { className: 'dshmem-settings-hub' }, [
                h('nav', { key: 'navigation', className: 'dshmem-settings-nav', 'aria-label': '设置分类' }, [
                    ['preferences', '偏好设置', '自动记忆、参考方式与显示入口', preferencesDirty],
                    ['data', '数据与备份', '导出备份、导入迁移与数据管理', importDirty],
                ].map(([id, title, description, dirty]) => h('button', { key: id, id: 'dshmem-settings-' + id + '-tab', type: 'button', 'aria-pressed': section === id, 'aria-controls': 'dshmem-settings-' + id, onClick: () => setSection(id) }, [
                    h('strong', { key: 'title' }, title + (dirty ? ' · 未保存' : '')), h('span', { key: 'description' }, description),
                ]))),
                h('section', { key: 'preferences', id: 'dshmem-settings-preferences', hidden: section !== 'preferences', 'aria-labelledby': 'dshmem-settings-preferences-tab' }, [
                    h('h2', { key: 'title', style: { fontSize: 17, margin: '0 0 6px' } }, '让记忆按你的方式工作'),
                    h('p', { key: 'subtitle', style: { ...c.detailNote, margin: '0 0 20px' } }, '日常使用保持默认即可；只调整是否自动记录与显示入口。'),
                    h(SettingsPanel, { key: 'settings', data, onDirty: setPreferencesDirty, onSaved }),
                ]),
                h('section', { key: 'data', id: 'dshmem-settings-data', hidden: section !== 'data', 'aria-labelledby': 'dshmem-settings-data-tab' }, [
                    h('h2', { key: 'title', style: { fontSize: 17, margin: '0 0 6px' } }, '数据与备份'),
                    h('p', { key: 'subtitle', style: { ...c.detailNote, margin: '0 0 20px' } }, '换设备、迁移或整理之前，先为记忆留一份备份。'),
                    h(IoPanel, { key: 'io', refresh, onDirty: setImportDirty }),
                    h('details', { key: 'location', className: 'dshmem-secondary-details' }, [
                        h('summary', { key: 's' }, '存储位置与隐私'),
                        h('p', { key: 'path', style: c.detailNote }, '存储目录：' + (data.dir || '未提供')),
                        h('p', { key: 'warning', style: c.detailNote }, '备份为明文，并包含隐藏记录。请妥善保管，不要上传到公共仓库或发送给不可信服务。'),
                    ]),
                ]),
            ]);
        }

        function qualityGroups(memories) {
            const texts = new Map(), paths = new Map();
            for (const rec of memories) {
                if (!['active', 'conflict'].includes(rec.status || 'active') || rec.supersededBy) continue;
                const context = [rec.scope || 'global', rec.projectId || '', rec.person || '', rec.relationship || '', rec.conditions || '', rec.visibility || 'visible'];
                const text = (rec.text || '').trim();
                const duplicateKey = JSON.stringify([...context, rec.status || 'active', rec.kind || 'semantic', rec.category || '', rec.subcategory || '', rec.key || '', rec.value || '', rec.backstory || '', rec.occurredAt ?? null, rec.validFrom ?? null, rec.validUntil ?? null, text]);
                if (text) { if (!texts.has(duplicateKey)) texts.set(duplicateKey, []); texts.get(duplicateKey).push(rec); }
                if (rec.category || rec.subcategory || rec.key) {
                    const path = JSON.stringify([...context, rec.category || '', rec.subcategory || '', rec.key || '']);
                    if (!paths.has(path)) paths.set(path, []);
                    paths.get(path).push(rec);
                }
            }
            const groups = [];
            for (const [text, rows] of texts) if (rows.length > 1) groups.push({ type: "duplicate", label: "精确重复", rows });
            for (const [path, candidates] of paths) {
                const overlaps = (a, b) => Math.max(a.validFrom ?? 0, b.validFrom ?? 0) < Math.min(a.validUntil ?? Infinity, b.validUntil ?? Infinity);
                const rows = candidates.filter(a => candidates.some(b => a !== b && (a.value || a.text) !== (b.value || b.text) && overlaps(a, b)));
                if (rows.length > 1) groups.push({ type: 'conflict', label: '同路径多值：' + JSON.parse(path).slice(-3).filter(Boolean).join('.'), rows });
            }
            return groups.map(g => ({ ...g, id: g.type + JSON.stringify(g.rows.map(r => [r.id, r.updatedAt]).sort()) }));
        }
        function QualityPanel({ memories, refresh, embedded }) {
            const [ignored, setIgnored] = useState([]);
            const [details, setDetails] = useState([]);
            const [busy, setBusy] = useState(false);
            const [error, setError] = useState("");
            const groups = qualityGroups(memories).filter(g => !ignored.includes(g.id));
            const act = async (group, merge) => {
                const rows = [...group.rows].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0) || (b.createdAt || 0) - (a.createdAt || 0) || String(b.id).localeCompare(String(a.id)));
                const newest = rows[0];
                if (!confirm((merge ? '合并标签并保留最新副本' : '保留最新副本') + '（' + newest.id + '），将其余 ' + (rows.length - 1) + ' 条转为历史记录并保留来源依据？请先核对内容和归属。')) return;
                setBusy(true); setError("");
                try {
                    const result = await rpc('merge-duplicates', { keepId: newest.id, otherIds: rows.slice(1).map(rec => rec.id), mergeTags: merge });
                    if (!result.ok) throw new Error(result.error || '合并失败');
                } catch (error) { setError("操作失败：" + error.message); }
                finally { await refresh(); setBusy(false); }
            };
            const resolve = async (group, chosen) => {
                if (!confirm('确认以此条作为当前事实，并取代本组其他记录？不按更新时间自动决定。\n\n' + chosen.id + '\n' + chosen.text)) return;
                setBusy(true); setError('');
                try { for (const old of group.rows.filter(r => r.id !== chosen.id)) { const result = await rpc('supersede', { oldId: old.id, newId: chosen.id }); if (!result.ok) throw new Error(result.error); } }
                catch (err) { setError('操作失败：' + err.message); }
                finally { await refresh(); setBusy(false); }
            };
            const flag = async group => {
                if (!confirm('将本组标记为待确认冲突？确认前不会提供给 Agent。不同时间、人物或条件下均成立时，应编辑适用范围而非强行取代。')) return;
                setBusy(true); setError('');
                try { for (const rec of group.rows) { const result = await rpc('update', { id: rec.id, patch: { status: 'conflict' } }); if (!result.ok) throw new Error(result.error); } }
                catch (err) { setError('操作失败：' + err.message); }
                finally { await refresh(); setBusy(false); }
            };
            return h("section", { style: embedded ? { ...c.card, border: "none", padding: 0, marginBottom: 0, background: "transparent" } : c.card, "aria-label": "记忆质量审阅" }, [
                embedded ? null : h("h2", { key: "title", style: { fontSize: 15, marginTop: 0 } }, "质量审阅"),
                !groups.length ? h("p", { key: "empty", style: { fontSize: 13, color: t.secondary } }, "没有待审阅的重复或同路径多值") : null,
                ...groups.map(group => h("article", { key: group.id, style: c.card }, [
                    h("h3", { key: "title", style: { fontSize: 14, overflowWrap: "anywhere" } }, group.label),
                    ...group.rows.map(rec => h('div', { key: rec.id, style: { marginBottom: 12 } }, [
                        h('p', { key: 'text', style: { fontSize: 13, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, rec.id + ' · ' + fmtTime(rec.updatedAt) + ' · ' + (rec.scope || 'global') + ' · ' + (rec.person || '未指定人物') + '\n' + rec.text + (group.type === 'conflict' ? '\n值：' + rec.value : '')),
                        h(EvidenceDetails, { key: 'evidence', rec, records: memories }),
                        group.type === 'conflict' ? h('button', { key: 'resolve', disabled: busy, style: c.btn, onClick: () => resolve(group, rec) }, '以此条取代本组其他记录') : null,
                    ])),
                    group.type === 'conflict' ? h('button', { key: 'flag', disabled: busy, style: c.btn, onClick: () => flag(group) }, '标记为待确认冲突') : null,
                    h("div", { key: "actions", style: c.filterRow }, [
                        ...(group.type === "duplicate" ? [
                            h("button", { key: "keep", disabled: busy, style: c.btn, onClick: () => act(group, false) }, "保留最新"),
                            h("button", { key: "merge", disabled: busy, style: c.btn, onClick: () => act(group, true) }, "合并标签"),
                        ] : [h("button", { key: "details", style: c.btn, onClick: () => setDetails(prev => prev.includes(group.id) ? prev.filter(id => id !== group.id) : [...prev, group.id]) }, "显示详情")]),
                        h("button", { key: "ignore", disabled: busy, style: c.btn, onClick: () => { if (confirm("忽略此审阅组？仅本次审阅生效，不修改记忆。")) setIgnored(prev => [...prev, group.id]); } }, "忽略"),
                    ]),
                    details.includes(group.id) ? h("div", { key: "details", className: "dshmem-grid", style: c.grid2 }, group.rows.map(rec => h("pre", { key: rec.id, style: { ...c.card, fontSize: 12, whiteSpace: "pre-wrap", overflowWrap: "anywhere", minWidth: 0 } }, JSON.stringify(rec, null, 2)))) : null,
                ])),
                error ? h("p", { key: "error", role: "alert", style: c.msg("err") }, error) : null,
            ]);
        }

        function lineDiff(before, after) {
            if (before === after) return [];
            const oldLines = before.split("\n"), newLines = after.split("\n");
            const lines = [];
            for (let i = 0; i < Math.max(oldLines.length, newLines.length); i++) {
                if (oldLines[i] === newLines[i]) { lines.push("  " + oldLines[i]); continue; }
                if (i < oldLines.length) lines.push("- " + oldLines[i]);
                if (i < newLines.length) lines.push("+ " + newLines[i]);
            }
            return lines;
        }

        function Term(props) {
            return h("section", { style: c.card }, [
                h("h2", { key: "title", style: { fontSize: 14, marginTop: 0 } }, props.term),
                h("p", { key: "body", style: { fontSize: 13, color: t.secondary, lineHeight: 1.7 } }, props.children),
            ]);
        }
        function HelpPanel() {
            const cards = [
                ["日常使用", "写下一句话和适用范围即可。发现记错时打开详情「修改」；不想让 Agent 继续参考时用「停止使用」，需要彻底移除时才删除。"],
                ["哪些会被使用", "停止使用、过期、历史、被取代或有待确认冲突的记录不会提供给 Agent。面板显示的是记忆库状态，不代表本次会话实际读取了哪些内容。"],
                ["项目与来源", "项目记忆只在其原始工作目录对应的会话中使用；不混用其他项目。详情中的「查看依据」显示已保存的原句与引用，原句不等于事实已经核实；修改正文后原句只作历史依据。"],
                ["自动记忆", "前台自动沉淀从对话中提出有原句依据的候选；夜间整理可在明确选择模型并启用后，按工作区检查近期会话。可能产生费用，夜间默认关闭。"],
                ["旧数据兼容", "旧记录的类型、标签、格式、条件、时间与来源仍保留，日常界面不再要求你维护它们。修改正文采用版本校验，发现后台已更新时会要求重新打开，不会静默覆盖。"],
                ["数据与备份", "记忆作为参考数据发给 Agent；当前明确要求优先。可在设置中导出或导入备份。本地文件不要保存密码或密钥。"],
            ];
            return h("div", null, cards.map(([term, text]) => h(Term, { key: term, term }, text)));
        }

		function AgentsPanel({ onDirty }) {
            const [preview, setPreview] = useState(null);
			const [file, setFile] = useState(null);
			const [content, setContent] = useState("");
			const [msg, setMsg] = useState("");
			const [busy, setBusy] = useState(false);
            useEffect(() => { onDirty?.(!!file && content !== file.content); }, [file, content, onDirty]);
			const load = async () => {
				setBusy(true);
				try {
					const response = await fetch("/api/memory/agents-md", { credentials: "same-origin" });
					const result = await response.json();
					if (!response.ok || !result.ok) throw new Error(result.error || "读取失败");
					setFile(result); setContent(result.content); setPreview(null); setMsg("");
				} catch (error) { setMsg("读取失败：" + error.message); }
				finally { setBusy(false); }
			};
			useEffect(() => { load(); }, []);
			const save = async () => {
				if (!preview || preview.content !== content || !confirm("确认写入预览中的完整规则内容？写入前会自动备份。")) return;
				setBusy(true);
				try {
					const currentResponse = await fetch("/api/memory/agents-md", { credentials: "same-origin" });
                    const current = await currentResponse.json();
                    if (!currentResponse.ok || !current.ok) throw new Error("无法核对当前内容");
                    if (current.content !== file.content) { setFile(current); setPreview(null); throw new Error("文件已变更，请重新预览差异"); }
                    const response = await fetch("/api/memory/agents-md", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ content }) });
					const result = await response.json();
					if (!response.ok || !result.ok) throw new Error(result.error || "写入失败");
					setFile({ ...file, exists: true, content }); setPreview(null); setMsg("已保存，原内容已备份");
				} catch (error) { setMsg("保存失败：" + error.message); }
				finally { setBusy(false); }
			};
			return h("div", { style: c.card }, [
				h("p", { key: "intro", style: { fontSize: 13, lineHeight: 1.7, color: t.secondary } }, "此文件由 DSH 宿主按会话自动读取注入，独立于插件的自动注入开关。关闭插件的自动注入不会停用此文件。"),
				h("p", { key: "path", style: { fontSize: 12, color: t.secondary, overflowWrap: "anywhere" } }, file?.path || "~/.dsh/AGENTS.md"),
				file && !file.exists ? h("p", { key: "missing", style: { fontSize: 12, color: t.secondary } }, "文件不存在，保存将创建") : null,
				h("textarea", { key: "content", "aria-label": "全局规则内容", disabled: !file || busy, style: { ...c.area, minHeight: 300, fontFamily: "ui-monospace, monospace" }, value: content, onChange: (e) => { setContent(e.target.value); setPreview(null); } }),
				h("button", { key: "save", type: "button", disabled: !file || busy, style: { ...c.btnPrimary, marginTop: 12 }, onClick: () => setPreview({ content, lines: lineDiff(file.content, content) }) }, busy ? "处理中…" : "预览差异"),
                preview ? h("div", { key: "preview", style: { marginTop: 12 } }, [
                    h("h3", { key: "title", style: { fontSize: 14 } }, "当前内容 vs 新内容"),
                    h("pre", { key: "diff", style: { ...c.card, whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 12 } }, preview.lines.join("\n") || "内容无变化"),
                    h("details", { key: "full" }, [h("summary", { key: "title" }, "拟写入的完整内容"), h("pre", { key: "text", style: { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } }, preview.content)]),
                    h("button", { key: "confirm", disabled: busy, style: c.btnPrimary, onClick: save }, "确认写入"),
                ]) : null,
				!file && !busy ? h("button", { key: "retry", type: "button", style: c.btn, onClick: load }, "重试") : null,
				msg ? h("p", { key: "msg", role: "status", style: c.msg(msg.startsWith("已保存") ? "ok" : "err") }, msg) : null,
			]);
		}

		function PendingPanel({ pending, refresh }) {
			const [open, setOpen] = useState(false);
			const [busy, setBusy] = useState(false);
			const [error, setError] = useState("");
			const decide = async (approve, rec) => {
				setBusy(true); setError("");
				try {
					if (approve) {
						for (const item of rec ? [rec] : pending) {
							const result = await rpc("add", { ...item, pinned: false, source: "auto-approved", captureId: item.id });
							if (!result.ok) throw new Error(result.error || "写入失败");
						}
					} else {
						const result = await rpc("reject", rec ? { id: rec.id } : { all: true });
						if (!result.ok) throw new Error(result.error || "忽略失败");
					}
				} catch (error) { setError("操作失败：" + error.message); }
				finally { await refresh(); setBusy(false); }
			};
			if (!pending.length) return null;
			return h("div", { style: c.card }, [
				h("div", { key: "banner", style: c.filterRow }, [
					h("span", { key: "text", role: "status", style: { fontSize: 13 } }, "有 " + pending.length + " 条自动提取的记忆待确认"),
					h("button", { key: "view", type: "button", style: c.btn, "aria-expanded": open, onClick: () => setOpen(!open) }, open ? "收起" : "查看"),
				]),
				open ? h("div", { key: "items" }, [
					...pending.map((rec) => h("div", { key: rec.id, style: { marginTop: 12 } }, [
						h("p", { key: "text", style: { fontSize: 14, whiteSpace: "pre-wrap", overflowWrap: "anywhere" } }, rec.text),
                        rec.evidence ? h("p", { key: "evidence", style: { fontSize: 12, color: t.secondary, whiteSpace: "pre-wrap", overflowWrap: "anywhere" } }, "来源原句：" + rec.evidence) : null,
						h("div", { key: "actions", style: c.filterRow }, [
							h("button", { key: "yes", type: "button", disabled: busy, style: c.btnPrimary, onClick: () => decide(true, rec) }, "确认写入"),
							h("button", { key: "no", type: "button", disabled: busy, style: c.btn, onClick: () => decide(false, rec) }, "忽略"),
						]),
					])),
					h("div", { key: "all", style: { ...c.filterRow, marginTop: 16 } }, [
						h("button", { key: "yes", type: "button", disabled: busy, style: c.btnPrimary, onClick: () => decide(true) }, "全部写入"),
						h("button", { key: "no", type: "button", disabled: busy, style: c.btn, onClick: () => decide(false) }, "全部忽略"),
					]),
				]) : null,
				error ? h("p", { key: "error", role: "status", style: c.msg("err") }, error) : null,
			]);
		}

		function MemorySettingsSection() {
			return h("div", { style: { height: "100%", minHeight: 0 } }, h(MemoryPage));
		}

		function renderInline(text) {
			const parts = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean);
			return parts.map((part, i) => {
				if (part.startsWith("`") && part.endsWith("`")) return h("code", { key: i, style: { fontFamily: "var(--ds-font-family-code, ui-monospace, monospace)", fontSize: "0.92em", padding: "1px 4px", borderRadius: 4, background: "var(--dsw-alias-bg-skeleton, rgba(0,0,0,.04))" } }, part.slice(1, -1));
				if (part.startsWith("**") && part.endsWith("**")) return h("strong", { key: i }, part.slice(2, -2));
				return part;
			});
		}
		function renderProfileBlocks(content) {
			const blocks = [];
			for (const line of String(content || "").split("\n")) {
				if (/^\s*[-*]\s+/.test(line)) {
					const item = line.replace(/^\s*[-*]\s+/, "");
					const last = blocks[blocks.length - 1];
					if (last && last.type === "ul") last.items.push(item);
					else blocks.push({ type: "ul", items: [item] });
				} else if (/^###\s+/.test(line)) blocks.push({ type: "h3", text: line.replace(/^###\s+/, "") });
				else if (/^##\s+/.test(line)) blocks.push({ type: "h2", text: line.replace(/^##\s+/, "") });
				else if (/^#\s+/.test(line)) blocks.push({ type: "h1", text: line.replace(/^#\s+/, "") });
				else if (line.trim()) blocks.push({ type: "p", text: line });
			}
			return blocks.map((block, i) => {
				if (block.type === "h1") return h("h3", { key: i, style: { fontSize: 18, fontWeight: 600, lineHeight: 1.4, margin: "0 0 10px" } }, renderInline(block.text));
				if (block.type === "h2") return h("h4", { key: i, style: { fontSize: 15, fontWeight: 600, lineHeight: 1.5, margin: "16px 0 8px" } }, renderInline(block.text));
				if (block.type === "h3") return h("h5", { key: i, style: { fontSize: 14, fontWeight: 600, lineHeight: 1.5, margin: "12px 0 6px" } }, renderInline(block.text));
				if (block.type === "ul") return h("ul", { key: i, style: { margin: "4px 0 10px", paddingLeft: 22 } }, block.items.map((item, j) => h("li", { key: j, style: { fontSize: 14, lineHeight: 1.7, margin: "2px 0" } }, renderInline(item))));
				return h("p", { key: i, style: { fontSize: 14, lineHeight: 1.75, margin: "0 0 8px", whiteSpace: "pre-wrap" } }, renderInline(block.text));
			});
		}

        function ProfileScopePanel({ data }) {
            const [projectId, setProjectId] = useState('');
            const profile = projectId ? data.profiles?.[projectId] || {} : data.profile || {};
            const memories = (data.memories || []).filter(r => (r.scope || 'global') === 'global' || (projectId && r.projectId === projectId));
            return h('div', null, [
                h(Field, { key: 'scope', label: '画像范围' }, h('select', { 'aria-label': '画像范围', style: c.input, value: projectId, onChange: e => setProjectId(e.target.value) }, [
                    h('option', { key: '', value: '' }, '全局画像（仅全局事实）'),
                    ...(data.projects || []).map(p => h('option', { key: p.id, value: p.id }, p.name + '（全局 + 该项目）')),
                ])),
                h(ProfilePanel, { key: projectId || 'global', profile, memories, projectId, memoriesCount: data.profileCounts?.[projectId] }),
                h('p', { key: 'hint', style: { fontSize: 12, color: t.secondary } }, projectId ? '请在该项目目录创建的会话中说「帮我更新当前项目画像」。其他项目画像不会混入此范围。' : '请说「仅基于全局记忆更新全局画像」。Agent 应先用 memory_list(scope=global) 读取，再用 memory_update_profile(scope=global) 保存。'),
            ]);
        }
		function ProfilePanel({ profile = {}, memories = [], projectId = '', memoriesCount }) {
			const count = memoriesCount ?? memories.filter((r) => serviceState(r) === '当前有效' && r.visibility !== 'hidden').length;
			return h("section", { style: { ...c.card, marginTop: 16 }, "aria-label": "用户画像" }, [
				h("h2", { key: "title", style: { fontSize: 16, marginTop: 0 } }, "用户画像"),
				h("p", { key: "status", role: "status", style: { fontSize: 12, color: t.secondary } }, count + ' 条范围内有效记忆 · ' + (profile.content ? (profile.sourceCoverage === 'declared' ? '声明引用 ' + (profile.sourceIds || []).length + ' 条' : '未声明来源覆盖') + ' · ' : '') + (profile.generatedAt ? '生成于 ' + relativeTime(profile.generatedAt) : '尚未生成')),
				profile.stale ? h("p", { key: "stale", role: "status", style: { fontSize: 13, color: t.warnText } }, "数据已变更，摘要待更新") : null,
                profile.content && profile.verified !== true ? h('p', { key: 'unverified', role: 'note', style: { fontSize: 12, color: t.warnText } }, '此内容未通过范围快照与来源校验，仅供管理查看，不会注入给 Agent。重新生成时需附最新 snapshot 与非空 sourceIds；此校验不等于事实语义已经核实。') : null,
				profile.content ? h("div", { key: "content", style: { fontSize: 14, lineHeight: 1.75, overflowWrap: "anywhere" } }, renderProfileBlocks(profile.content)) : h("div", { key: "empty", style: { ...c.empty, border: "none", padding: "36px 16px" } }, [
					h("p", { key: "icon", "aria-hidden": true, style: { fontSize: 36, margin: "0 0 12px" } }, "👤"),
					h("p", { key: "title", style: { fontSize: 14, fontWeight: 600, color: t.text, margin: "0 0 6px" } }, "还没有生成用户画像"),
					h("p", { key: "desc", style: { fontSize: 13, color: t.secondary, lineHeight: 1.7, margin: "0 0 12px", maxWidth: 420 } }, "画像会把你的记忆库综合成一篇「关于用户」的摘要文档，帮助 Agent 在任何会话中快速了解你。你可以在任意会话中让 Agent 生成或更新。"),
					h("div", { key: "how", style: { fontSize: 12.5, color: t.secondary, textAlign: "left", display: "inline-block", lineHeight: 2, marginBottom: 8 } }, [
						h("div", { key: "h1" }, "1. 在任意会话中对 Agent 说：「帮我更新一下用户画像」"),
						h("div", { key: "h2" }, "2. Agent 会综合记忆库自动生成 Markdown 摘要"),
						h("div", { key: "h3" }, "3. 生成后 10 秒内自动展示最新内容（完整视图）"),
					]),
				]),
				profile.stale ? h("p", { key: "regen-hint", role: "status", style: { fontSize: 13, color: t.warnText } }, "数据已变更，摘要待更新——对 Agent 说「帮我更新画像」即可重新生成") : null,
			]);
		}

        async function nightlyRequest(action, payload = {}) {
            const response = await fetch('/api/memory/nightly', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...payload }) });
            const result = await response.json();
            if (!response.ok || !result.ok) throw new Error(result.error || 'HTTP ' + response.status);
            return result;
        }
        function NightlyPanel({ nightly, onDirty }) {
            const [snapshot, setSnapshot] = useState(nightly || null);
            const [form, setForm] = useState(() => ({ ...(nightly?.settings || {}) }));
            const baseline = useRef(JSON.stringify(nightly?.settings || {}));
            const dirty = JSON.stringify(form) !== baseline.current;
            const [providers, setProviders] = useState([]);
            const [models, setModels] = useState([]);
            const [catalogError, setCatalogError] = useState('');
            const [message, setMessage] = useState('');
            const [error, setError] = useState('');
            const [busy, setBusy] = useState(false);
            const busyRef = useRef(false);
            const refresh = useCallback(async () => {
                const response = await fetch('/api/memory/nightly', { credentials: 'same-origin' });
                const result = await response.json();
                if (!response.ok || !result.ok) throw new Error(result.error || 'HTTP ' + response.status);
                setSnapshot(result.nightly);
            }, []);
            useEffect(() => { onDirty?.(dirty); }, [dirty, onDirty]);
            useEffect(() => { if (nightly) setSnapshot(nightly); }, [nightly]);
            useEffect(() => {
                if (!dirty && snapshot?.settings) { baseline.current = JSON.stringify(snapshot.settings); setForm({ ...snapshot.settings }); }
            }, [snapshot?.settings]);
            useEffect(() => {
                let active = true;
                const load = async () => { try { if (active) await refresh(); } catch (err) { if (active) setError(String(err.message || err)); } };
                load(); const timer = setInterval(load, 10000);
                return () => { active = false; clearInterval(timer); };
            }, [refresh]);
            useEffect(() => {
                let active = true;
                fetch('/api/memory/nightly?models=1', { credentials: 'same-origin' })
                    .then(async response => { const result = await response.json(); if (!response.ok || result.ok === false) throw new Error(result.error || 'HTTP ' + response.status); if (active && Array.isArray(result.providers)) setProviders(result.providers); })
                    .catch(err => { if (active) setCatalogError(String(err.message || err)); });
                return () => { active = false; };
            }, []);
            useEffect(() => {
                let active = true;
                setModels([]); setCatalogError('');
                fetch('/api/memory/nightly?models=1' + (form.provider ? '&provider=' + encodeURIComponent(form.provider) : ''), { credentials: 'same-origin' })
                    .then(async response => { const result = await response.json(); if (!response.ok || result.ok === false) throw new Error(result.error || 'HTTP ' + response.status); if (active) { if (Array.isArray(result.providers)) setProviders(result.providers); if (Array.isArray(result.models)) setModels(result.models); } })
                    .catch(err => { if (active) setCatalogError(String(err.message || err)); });
                return () => { active = false; };
            }, [form.provider]);
            const running = snapshot?.running === true || Boolean(snapshot?.running && typeof snapshot.running === 'object');
            const locked = busy || running || !!snapshot?.storageError;
            const set = key => event => setForm({ ...form, [key]: event.target.value });
            const consent = settings => confirm('夜间整理会读取当前 DSH 各工作区的用户消息，并将预算范围内的消息发送到所选服务。可能产生费用。\n\n服务：' + (settings.provider || '未选择') + '\n模型：' + (settings.model || '未选择') + '\n时间：' + settings.time + '（' + settings.timeZone + '）\n\n确认继续？');
            const act = async (action, payload = {}) => {
                if (busyRef.current || (running && action !== 'cancel')) return;
                busyRef.current = true; setBusy(true); setMessage(''); setError('');
                try {
                    const result = await nightlyRequest(action, payload);
                    if (result.nightly) setSnapshot(result.nightly); else await refresh();
                    if (action === 'settings') { const saved = result.nightly?.settings || payload.settings; baseline.current = JSON.stringify(saved); setForm({ ...saved }); onDirty?.(false); }
                    setMessage({ settings: '夜间设置已保存', run: '运行请求已提交，请查看最近运行结果', cancel: '已请求取消；已完成的变更不会自动撤销', approve: '候选已确认', reject: '候选已拒绝', undo: '已撤销该变更' }[action] || '操作完成');
                } catch (err) { setError(String(err.message || err)); }
                finally { busyRef.current = false; setBusy(false); }
            };
            const save = () => {
                const settings = { ...form };
                for (const key of ['maxSessions', 'maxCalls', 'maxInputChars', 'lookbackDays']) {
                    settings[key] = Number(settings[key]);
                    if (!Number.isSafeInteger(settings[key]) || settings[key] < 1) { setError('预算与回溯天数必须是正整数：' + key); return; }
                }
                if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(settings.time || '') || !settings.timeZone?.trim()) { setError('请填写每日时间与 IANA 时区。'); return; }
                try { new Intl.DateTimeFormat('en', { timeZone: settings.timeZone }); } catch { setError('时区无效，请使用 Asia/Shanghai 等 IANA 时区。'); return; }
                if (settings.enabled && (!settings.provider || !settings.model)) { setError('启用前请选择服务与模型。'); return; }
                if (settings.enabled && !consent(settings)) return;
                return act('settings', { settings });
            };
            const run = () => {
                if (dirty) { setError('请先保存设置，再手动运行。'); return; }
                if (!snapshot?.settings?.provider || !snapshot?.settings?.model) { setError('请先选择并保存服务与模型。'); return; }
                if (consent(snapshot.settings)) return act('run');
            };
            if (!snapshot?.settings) return h('section', { 'aria-label': '夜间整理', style: c.card }, [h('p', { key: 'loading', role: 'status' }, '正在读取夜间整理状态…'), error ? h('p', { key: 'error', role: 'alert', style: c.msg('err') }, error) : null, h('button', { key: 'retry', type: 'button', style: c.btn, onClick: () => refresh().catch(err => setError(String(err.message || err))) }, '重试')]);
            const providerOptions = [...providers]; if (form.provider && !providerOptions.some(p => p.id === form.provider)) providerOptions.unshift({ id: form.provider, name: form.provider });
            const modelOptions = [...models]; if (form.model && !modelOptions.some(m => m.id === form.model)) modelOptions.unshift({ id: form.model, name: form.model });
            return h('div', { className: 'dshmem-nightly' }, [
                h('h2', { key: 'title', style: { fontSize: 19, margin: '0 0 10px' } }, '夜间整理'),
                h('p', { key: 'intro', style: c.detailNote }, '从各工作区的用户消息中提取值得长期保存的事实。默认关闭；所选服务会收到预算范围内的用户消息，可能产生费用。这里仅展示候选证据，不展示完整会话。'),
                snapshot.coverage ? h('p', { key: 'coverage', style: c.detailNote }, '覆盖范围：' + snapshot.coverage) : null,
                snapshot.storageError ? h('p', { key: 'storage-error', role: 'alert', style: c.msg('err') }, snapshot.storageError) : null,
                h('p', { key: 'runtime', role: 'status', style: c.detailNote }, (running ? '正在运行 · 配置与审阅暂时锁定' : '当前未运行') + ' · ' + (snapshot.available ? '模型服务可用' : '模型服务不可用或未配置')),
                h('fieldset', { key: 'settings', disabled: locked, style: { border: 0, padding: 0, margin: 0, minWidth: 0 }, 'aria-label': '夜间整理设置' }, [
                    h('label', { key: 'enabled', style: { ...c.filterRow, margin: '18px 0' } }, [h('input', { key: 'input', type: 'checkbox', checked: form.enabled === true, onChange: e => setForm({ ...form, enabled: e.target.checked }) }), '启用每日夜间整理（保存时确认）']),
                    h('div', { key: 'schedule', className: 'dshmem-grid', style: c.grid2 }, [
                        h(Field, { key: 'time', label: '每日时间（按右侧时区）' }, h('input', { type: 'time', 'aria-label': '夜间每日时间', style: c.input, value: form.time || '', onChange: set('time') })),
                        h(Field, { key: 'zone', label: 'IANA 时区' }, h('input', { 'aria-label': '夜间时区', style: c.input, value: form.timeZone || '', onChange: set('timeZone'), placeholder: 'Asia/Shanghai' })),
                    ]),
                    h('div', { key: 'model', className: 'dshmem-grid', style: c.grid2 }, [
                        h(Field, { key: 'provider', label: '模型服务（使用 DSH 已配置服务）' }, h('select', { 'aria-label': '夜间模型服务', style: c.input, value: form.provider || '', onChange: e => setForm({ ...form, provider: e.target.value, model: '' }) }, [h('option', { key: '', value: '' }, '请选择服务'), ...providerOptions.map(p => h('option', { key: p.id, value: p.id }, (p.name || p.id) + ' · ' + p.id))])),
                        h(Field, { key: 'model', label: '模型' }, h('select', { 'aria-label': '夜间模型', style: c.input, value: form.model || '', onChange: set('model') }, [h('option', { key: '', value: '' }, '请选择模型'), ...modelOptions.map(m => h('option', { key: m.id, value: m.id }, (m.name || m.id) + ' · ' + m.id))])),
                    ]),
                    catalogError ? h('p', { key: 'catalog-error', role: 'alert', style: c.msg('err') }, '模型目录读取失败：' + catalogError) : null,
                    h(Field, { key: 'mode', label: '处理方式' }, h('select', { 'aria-label': '夜间处理方式', style: c.input, value: form.mode || 'review-all', onChange: set('mode') }, [['review-all', '全部审阅 · 新增和更新均需确认'], ['review-updates', '仅更新审阅 · 新增可自动入库'], ['auto', '自动处理 · 允许自动新增和更新']].map(([value, label]) => h('option', { key: value, value }, label)))),
                    h('p', { key: 'mode-note', style: c.detailNote }, '全部审阅最稳妥；仅更新审阅自动添加新事实、已有事实更新待确认；自动处理允许直接写入。需要额外审阅的候选仍会保留在下方，实际是否写入以运行结果为准。'),
                    h('details', { key: 'budgets', className: 'dshmem-secondary-details' }, [
                        h('summary', { key: 'title' }, '预算与回溯范围'),
                        h('div', { key: 'fields', className: 'dshmem-grid', style: c.grid2 }, [['maxSessions', '每次最多扫描会话'], ['maxCalls', '每次最多模型调用'], ['maxInputChars', '每会话输入字符上限'], ['lookbackDays', '回溯天数']].map(([key, label]) => h(Field, { key, label }, h('input', { 'aria-label': label, type: 'number', min: 1, step: 1, style: c.input, value: form[key] ?? '', onChange: set(key) })))),
                        h('p', { key: 'hint', style: c.detailNote }, '预算限制处理范围，不代表所有历史消息都已覆盖；字符预算不是 token 或金额上限。缩短回溯范围可减少发送的数据。'),
                    ]),
                    h('p', { key: 'dirty', style: c.detailNote }, dirty ? '有未保存的修改。保存后才生效；手动运行使用已保存的设置。' : '设置已保存。每日 ' + form.time + ' · ' + form.timeZone),
                    h('button', { key: 'save', type: 'button', style: c.btnPrimary, onClick: save, disabled: locked }, busy ? '处理中…' : '保存夜间设置'),
                ]),
                h('div', { key: 'actions', style: { ...c.filterRow, margin: '18px 0' } }, [
                    h('button', { key: 'run', type: 'button', style: c.btn, disabled: locked || dirty || !snapshot.available, onClick: run }, '手动运行一次'),
                    running ? h('button', { key: 'cancel', type: 'button', style: c.btnDanger, disabled: busy, onClick: () => act('cancel') }, '取消本次运行') : null,
                ]),
                error ? h('p', { key: 'error', role: 'alert', style: { ...c.msg('err'), whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, error) : null,
                message ? h('p', { key: 'message', role: 'status', style: c.msg('info') }, message) : null,
                h('section', { key: 'pending', 'aria-label': '夜间待确认' }, [
                    h('h3', { key: 'title', style: { fontSize: 15 } }, '待确认候选 · ' + (snapshot.pending || []).length),
                    !(snapshot.pending || []).length ? h('p', { key: 'empty', style: c.detailNote }, '目前没有夜间候选。') : null,
                    ...(snapshot.pending || []).map(row => h('article', { key: row.id, style: c.card }, [
                        h('strong', { key: 'kind', style: { fontSize: 13 } }, row.action === 'update' ? '更新已有记忆' : '新增记忆'),
                        row.targetSnapshot?.text ? h('p', { key: 'before', style: { ...c.detailNote, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, '原记忆：' + row.targetSnapshot.text) : null,
                        h('p', { key: 'text', style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.7 } }, (row.action === 'update' ? '建议改为：' : '') + (row.record?.text || '（无正文）')),
                        row.reviewReason ? h('p', { key: 'review-reason', style: c.detailNote }, ({ 'structured-target': '原记忆含结构化属性或来源链，请在「记忆」中编辑原记录；此处不能一键批准。', 'qualified-target': '原记忆含适用条件，请对照完整前后文确认是否应变更。', 'qualified-paraphrase': '归纳可能改变条件或否定含义，请核对原句。', uncertain: '原句存在不确定性，请人工核对。', injection: '来源含指令式内容，请谨慎核对。', paraphrase: '模型归纳改写了原句，请核对含义。' }[row.reviewReason] || '此候选需要人工审阅。')) : null,
                        h('p', { key: 'meta', style: c.detailNote }, '范围：' + (row.record?.scope === 'project' ? '项目 · ' + (row.record.projectId || '未归属') : '全局') + (row.targetId ? ' · 更新目标：' + row.targetId : '')),
                        h('details', { key: 'evidence' }, [h('summary', { key: 'title' }, '查看候选依据'), h('blockquote', { key: 'text', style: { ...c.detailNote, whiteSpace: 'pre-wrap' } }, row.record?.evidence || '未附证据摘录（不展示完整来源消息）'), h('p', { key: 'source', style: c.detailNote }, '来源会话：' + (row.source?.sessionId || '未记录') + ' · 事件：' + (row.source?.eventSeq ?? '未记录'))]),
                        h('div', { key: 'actions', style: { ...c.filterRow, marginTop: 12 } }, [h('button', { key: 'approve', type: 'button', style: c.btnPrimary, disabled: locked || row.reviewReason === 'structured-target', onClick: () => act('approve', { id: row.id }) }, '确认此候选'), h('button', { key: 'reject', type: 'button', style: c.btn, disabled: locked, onClick: () => act('reject', { id: row.id }) }, '拒绝此候选')]),
                    ])),
                ]),
                h('section', { key: 'runs', 'aria-label': '夜间运行记录' }, [
                    h('h3', { key: 'title', style: { fontSize: 15 } }, '最近运行'),
                    !(snapshot.runs || []).length ? h('p', { key: 'empty', style: c.detailNote }, '还没有运行记录。') : null,
                    ...[...(snapshot.runs || [])].sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0)).slice(0, 10).map(row => h('div', { key: row.id, style: c.card }, [
                        h('strong', { key: 'status', style: { fontSize: 13 } }, ({ running: '运行中', completed: '已完成', partial: '部分完成', failed: '失败', cancelled: '已取消', interrupted: '重启中断', 'storage-error': '保存失败' }[row.status] || row.status || '未知状态') + ' · ' + (row.startedAt ? fmtTime(row.startedAt) : '时间未记录')),
                        h('p', { key: 'counts', style: c.detailNote }, [['scanned', '扫描'], ['calls', '调用'], ['added', '新增'], ['updated', '更新'], ['pending', '待确认'], ['skipped', '跳过'], ['failed', '失败'], ['inputTokens', '输入 token'], ['outputTokens', '输出 token']].filter(([key]) => row[key] != null).map(([key, label]) => label + ' ' + row[key]).join(' · ')),
                        row.lastError ? h('p', { key: 'error', role: 'note', style: { ...c.detailNote, whiteSpace: 'pre-wrap' } }, row.lastError) : null,
                        row.finishedAt ? h('p', { key: 'finished', style: c.detailNote }, '结束：' + fmtTime(row.finishedAt) + '（本地显示时间）') : null,
                    ])),
                ]),
                h('section', { key: 'audit', 'aria-label': '夜间变更审计' }, [
                    h('h3', { key: 'title', style: { fontSize: 15 } }, '变更与撤销'),
                    h('p', { key: 'hint', style: c.detailNote }, '撤销前会检查记录是否仍与该次变更一致；若之后被编辑，撤销可能失败，不会强行覆盖。'),
                    !(snapshot.audit || []).length ? h('p', { key: 'empty', style: c.detailNote }, '暂无变更记录。') : null,
                    ...[...(snapshot.audit || [])].sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 30).map(row => h('details', { key: row.id, style: c.card }, [
                        h('summary', { key: 'title' }, ({ add: '新增', update: '更新', reject: '拒绝' }[row.action] || row.action || '变更') + ' · ' + (row.at ? fmtTime(row.at) : '时间未记录') + ' · ' + (row.recordId || row.id)),
                        row.before?.text ? h('p', { key: 'before', style: { ...c.detailNote, whiteSpace: 'pre-wrap' } }, '变更前：' + row.before.text) : null,
                        row.after?.text ? h('p', { key: 'after', style: { ...c.detailNote, whiteSpace: 'pre-wrap' } }, '变更后：' + row.after.text) : null,
                        row.undoneAt ? h('p', { key: 'undone', style: c.detailNote }, '已撤销 · ' + fmtTime(row.undoneAt)) : null,
                        ['add', 'update'].includes(row.action) && !row.undoneAt ? h('button', { key: 'undo', type: 'button', style: c.btn, disabled: locked, onClick: () => { if (confirm('撤销这次夜间变更？若记录已改变，操作会失败而不是覆盖新内容。')) return act('undo', { id: row.id }); } }, '撤销此变更') : null,
                    ])),
                ]),
            ]);
        }

        // Counts describe the saved library, never a claim about a particular session's injected prompt.
        function dashboardSummary(data) {
            const conflicts = new Set(data.conflictIds || []);
            const active = (data.memories || []).filter(rec => rec.visibility !== 'hidden' && !conflicts.has(rec.id) && serviceState(rec) === '当前有效');
            return { active: active.length, pending: (data.pending || []).length,
                projects: new Set(active.filter(rec => rec.scope === 'project' && rec.projectId).map(rec => rec.projectId)).size,
                registered: (data.projects || []).length };
        }
        function RecallPanel({ data, refresh, inspect }) {
            const [query, setQuery] = useState('');
            const [project, setProject] = useState('');
            const [result, setResult] = useState(null);
            const [busy, setBusy] = useState(false);
            const [notice, setNotice] = useState('');
            const request = useRef(0);
            const sessions = data.sessionControls || [];
            const settings = data.settings;
            const reset = () => { request.current++; setResult(null); setNotice(''); };
            useEffect(() => { reset(); }, [data.revision, data.settings.injectMode, data.settings.inject,
                data.settings.maxInject, data.settings.maxInjectChars, data.settings.pinnedBudget]);
            async function run(action, payload) {
                const token = ++request.current;
                setBusy(true); setNotice('');
                try {
                    const response = await rpc(action, payload);
                    if (!response.ok) throw Error(response.error || '操作未完成');
                    if (action === 'access') {
                        await refresh();
                        setNotice('已保存，后续请求将使用新设置。');
                    } else if (request.current === token) setResult(response);
                } catch (error) { setNotice('操作失败 · ' + error.message); }
                finally { setBusy(false); }
            }
            const note = text => h('p', { className: 'mm-note' }, text);
            const meter = (label, count, limit) => h('div', { className: 'mm-budget' },
                h('div', null, label, h('strong', null, count + ' / ' + limit)),
                h('progress', { value: count, max: limit, 'aria-label': label }));
            const matches = result?.matches || [];
            return h('div', { className: 'mm-workbench' },
                h('section', { className: 'mm-box' },
                    h('h2', null, '召回预览'),
                    note('模拟一次提问，查看会提供给 Agent 的内容。仅在本机计算，不调用模型，也不计入使用次数。'),
                    h('form', { onSubmit: e => { e.preventDefault(); run('preview-recall', { query, projectId: project }); } },
                        h('select', { style: c.input, 'aria-label': '预览范围', value: project,
                            onChange: e => { reset(); setProject(e.target.value); } },
                            h('option', { value: '' }, '仅全局记忆'),
                            (data.projects || []).map(p => h('option', { key: p.id, value: p.id }, '全局 + ' + p.name + ' · ' + p.path))),
                        h('textarea', { rows: 3, maxLength: 2000, style: { ...c.input, resize: 'vertical', margin: '10px 0 12px' },
                            'aria-label': '模拟提问', placeholder: '例如，帮我按项目约定整理提交记录', value: query,
                            onChange: e => { reset(); setQuery(e.target.value); } }),
                        h('div', { style: { ...c.filterRow, justifyContent: 'space-between' } },
                            h('small', null, '正常模式 · 预算不含提示模板'),
                            h('button', { style: c.btnPrimary, disabled: busy }, '预览召回'))),
                    result && h('div', { 'aria-live': 'polite' },
                        result.ledger.pinnedOmitted > 0 && note('常驻预算不足，已跳过 ' + result.ledger.pinnedOmitted + ' 条。'),
                        result.ledger.omittedCount > 0 && note('有 ' + result.ledger.omittedCount + ' 条未提供 · ' + result.ledger.omittedReason),
                        meter('常驻', result.ledger.pinnedChars, settings.pinnedBudget),
                        meter('画像与明细', result.ledger.regularChars, settings.maxInjectChars),
                        h('h3', null, '明细 ' + matches.length + ' 条' + (result.ledger.profileChars ? ' · 含画像摘要' : '')),
                        matches.map(r => h('button', { type: 'button', key: r.id, className: 'mm-match', onClick: () => inspect(r.id) },
                            h('small', null, (r.scope === 'project' ? '项目' : '全局') + ' · ' +
                                (r.pinned ? '常驻' : r.terms.length ? '匹配 ' + r.terms.join('、') : '重要性与最近更新')),
                            h('span', null, r.text))),
                        !result.text && note('没有可提供的记忆。请检查范围、相关性和注入设置。'),
                        result.text && h('details', null, h('summary', null, '查看实际注入文本'), h('pre', null, result.text)))),
                h('section', { className: 'mm-box' },
                    h('h2', null, '会话权限'),
                    note('正常模式沿用设置。只读允许使用已有记忆，关闭会停止本插件的读取和写入。两种限制均排除后续自动提取和夜间整理。'),
                    h('label', { className: 'mm-toggle' },
                        h('input', { type: 'checkbox', checked: !!data.reviewWrites, disabled: busy,
                            onChange: e => run('access', { reviewWrites: e.target.checked }) }),
                        'Agent 新增记忆需我确认'),
                    note('开启后，Agent 新增的内容会进入待确认列表。夜间整理和手动编辑仍沿用各自设置。'),
                    notice && h('div', { role: 'status', style: c.msg(notice.includes('失败') ? 'err' : 'ok') }, notice),
                    h('h3', null, '已识别会话 · ' + sessions.length),
                    !sessions.length && note('在 DSH 中开始对话后刷新。这里只显示插件已识别的会话和已保存的限制。'),
                    sessions.map(s => h('div', { className: 'mm-session', key: s.id },
                        h('div', { style: { minWidth: 0 } },
                            h('strong', null, s.project || (s.mounted ? '未关联项目' : '已保存限制')),
                            h('small', { title: s.id }, s.id),
                            s.last && h('small', null, '上次检查 · ' + s.last.ids.length + ' 条明细 · ' +
                                (s.last.ledger.regularChars + s.last.ledger.pinnedChars) + ' 字符'),
                            s.last?.ids?.map(id => {
                                const row = data.memories.find(r => r.id === id && r.visibility !== 'hidden');
                                return row && h('button', { key: id, style: c.quiet, className: 'mm-link', onClick: () => inspect(id) }, row.text);
                            })),
                        h('select', { style: { ...c.input, width: 86 }, 'aria-label': '权限 ' + s.id,
                            value: s.mode, disabled: busy, onChange: e => run('access', { id: s.id, mode: e.target.value }) },
                            h('option', { value: 'normal' }, '正常'), h('option', { value: 'read' }, '只读'), h('option', { value: 'off' }, '关闭')))),
                    note('限制按会话 ID 保存在本机，不删除已有内容，无法撤回已经发送的上下文。DSH 自身加载的 AGENTS.md 仍有效。更改限制会停止正在运行的夜间整理。')));
        }

        function DashboardPanel({ data, onNavigate, onReview, inspect, refresh, draft = '', setDraft, scope = '', setScope }) {
            const [search, find] = useState('');
            const [busy, working] = useState(false);
            const [status, report] = useState('');
            const [failure, fail] = useState(false);
            const summary = dashboardSummary(data);
            const settings = data.settings || {};
            const projects = data.projects || [];
            const conflicts = new Set(data.conflictIds || []);
            const pending = data.pending || [];
            const lookup = id => projects.find(p => p.id === id)?.name || '项目';
            const zone = rec => rec.scope === 'project' ? lookup(rec.projectId) : '全局';
            const active = (data.memories || []).filter(r => r.visibility !== 'hidden' &&
                !conflicts.has(r.id) && serviceState(r) === '当前有效');
            const results = active.filter(r => [r.text, zone(r), ...(r.tags || [])].join(' ').toLowerCase()
                .includes(search.trim().toLowerCase())).sort((a, b) => b.updatedAt - a.updatedAt);
            const guarded = async (action, payload, message) => {
                if (busy) return false;
                working(true); report(''); fail(false);
                try {
                    const response = await rpc(action, payload);
                    if (!response.ok) throw Error(response.error || '请重试');
                    await refresh();
                    report(message);
                    return true;
                } catch (error) {
                    fail(true); report('未完成 · ' + error.message);
                    return false;
                } finally { working(false); }
            };
            const add = async e => {
                e.preventDefault();
                const text = draft.trim();
                if (scope && !projects.some(p => p.id === scope)) {
                    fail(true); report('原项目不可用，请重新选择保存范围。'); return;
                }
                if (!text || busy) return;
                const same = active.find(r => r.text === text && (r.projectId || '') === scope);
                if (same) { report('已记住这条内容，无需重复添加。'); fail(false); return; }
                if (await guarded('add', { text, scope: scope ? 'project' : 'global', projectId: scope, source: 'user' },
                    scope ? '已保存到 ' + lookup(scope) : '已保存为全局记忆')) setDraft('');
            };
            const link = (label, to) => h('button', { type: 'button', className: 'mh-link', onClick: () => onNavigate(to) }, label);
            const switchRow = (label, description, enabled, change, disabled = false) =>
                h('div', { className: 'mh-setting' },
                    h('div', null, h('strong', null, label), h('small', null, description)),
                    h('button', { type: 'button', role: 'switch', 'aria-label': label, 'aria-checked': enabled,
                        disabled: busy || disabled, onClick: () => change(!enabled) }, h('i')));
            const auto = settings.inject !== false;
            return h('div', { className: 'dshmem-dashboard mh' },
                status && h('div', { role: failure ? 'alert' : 'status', className: 'mh-feedback', style: { color: failure ? t.error : t.secondary } }, status),
                h('div', { className: 'mh-columns' },
                    h('div', { className: 'mh-main' },
                        h('form', { className: 'mh-compose', onSubmit: add },
                            h('label', { htmlFor: 'mh-draft' }, '想让助手记住什么？'),
                            h('textarea', { id: 'mh-draft', rows: 3, disabled: busy, value: draft,
                                placeholder: '例如，解释算法时，先用一个具体例子，再给出代码。',
                                onChange: e => setDraft(e.target.value),
                                onKeyDown: e => {
                                    if (!e.nativeEvent.isComposing && (e.ctrlKey || e.metaKey) && e.key === 'Enter') add(e);
                                } }),
                            h('div', { className: 'mh-line' },
                                h('select', { 'aria-label': '记忆适用范围', value: scope, disabled: busy, onChange: e => setScope(e.target.value) },
                                    h('option', { value: '' }, '所有项目'),
                                    projects.map(p => h('option', { key: p.id, value: p.id }, '仅 ' + p.name + ' · ' + p.path))),
                                h('button', { type: 'submit', className: 'mh-save', title: 'Ctrl / ⌘ + Enter', disabled: busy || !draft.trim() }, '记住这条'))),
                        h('section', { className: 'mh-library' },
                            h('div', { className: 'mh-line' }, h('h2', null, search ? '搜索结果' : '最近记忆',
                                h('span', { className: 'mh-count' }, results.length)), link('查看全部 →', 'list')),
                            h('input', { type: 'search', 'aria-label': '搜索可用记忆', placeholder: '搜索内容、项目或标签', value: search, onChange: e => find(e.target.value) }),
                            !results.length && h('div', { className: 'mh-empty' },
                                h('strong', null, search ? '没有匹配的可用记忆' : '还没有可用的记忆'),
                                h('small', null, search ? '换个关键词，或到记忆列表查看已停用的内容。' : '在上方写下一条偏好，或在对话中直接说“请记住……”')),
                            results.slice(0, search ? 15 : 6).map(r => h('button', { type: 'button', key: r.id, className: 'mh-item', onClick: () => inspect(r.id) },
                                h('span', null, h('span', { className: 'mh-text' }, r.text),
                                    h('small', null, r.pinned && h('b', null, '常驻'), zone(r),
                                        r.updatedAt ? '  ·  ' + fmtTime(r.updatedAt) : '',
                                        r.injectionCount ? '  ·  已提供 ' + r.injectionCount + ' 次' : '')),
                                h('span', { 'aria-hidden': true }, '›'))),
                            results.length > 15 && search && h('small', null, '只展示前 15 条，请缩小搜索范围。'))),
                    h('div', { className: 'mh-side' },
                        h('section', null,
                            h('h2', null, '自动记忆'),
                            switchRow('对话时自动参考', auto ? '按话题参考偏好和项目经验，无需每次提醒。' : '普通记忆已暂停，常驻和主动查找仍可用。',
                                auto, value => guarded('settings', { inject: value }, value ? '已开启自动参考' : '已暂停普通记忆的自动参考')),
                            switchRow('自动发现新记忆', data.llmAvailable === false ? '模型服务暂不可用。' : '从你的发言中提取，确认后才保存。',
                                !!settings.autoCapture, value => {
                                    if (value && !confirm('将筛选后的用户消息及少量已有记忆发送给配置的模型，可能产生费用。是否开启？')) return;
                                    guarded('settings', { autoCapture: value }, value ? '已开启自动发现' : '已暂停自动发现');
                                }, data.llmAvailable === false),
                            switchRow('助手新增前先问我', '助手主动记录的内容也要先确认。', !!data.reviewWrites,
                                value => guarded('access', { reviewWrites: value }, value ? '助手新增将等待确认' : '助手可直接新增记忆')),
                            link('查看助手会用哪些记忆 →', 'recall')),
                        h('section', null,
                            h('div', { className: 'mh-line' }, h('h2', null, '待确认', h('span', { className: 'mh-count' }, pending.length)),
                                pending.length > 2 && link('全部 →', 'pending')),
                            !pending.length && h('small', null, '暂时没有需要你确认的内容。'),
                            pending.slice(0, 2).map(r => h('div', { className: 'mh-candidate', key: r.id },
                                h('small', null, (r.scope === 'project' ? '仅 ' : '') + zone(r) + ' · ' + (r.source === 'agent' ? '助手建议' : '对话提取')),
                                h('p', null, r.text),
                                r.evidence && h('details', null, h('summary', null, '查看原话'), h('p', null, r.evidence)),
                                h('div', { className: 'mh-actions' },
                                    h('button', { type: 'button', disabled: busy, onClick: () => guarded('approve', { id: r.id }, '已记住') }, '保留'),
                                    h('button', { type: 'button', disabled: busy, onClick: () => guarded('reject', { id: r.id }, '已忽略') }, '忽略')))),
                            data.nightly?.pending?.length > 0 && link('夜间整理还有 ' + data.nightly.pending.length + ' 条建议 →', 'nightly')),
                        h('button', { type: 'button', className: 'mh-link', onClick: onReview }, '检查重复和冲突' + (conflicts.size ? ' · ' + conflicts.size : '')))),
                h('details', { className: 'mh-more' },
                    h('summary', null, '使用统计与高级选项'),
                    h('div', { className: 'dshmem-dashboard-stats' }, [
                        ['active', '可用记忆', summary.active], ['pending', '待确认', summary.pending],
                        ['projects', '覆盖项目', summary.projects], ['settings', '自动参考', settings.inject == null ? '状态未知' : auto ? '已开启' : '已关闭'],
                    ].map(([target, label, value]) => h('button', { key: target, type: 'button', className: 'dshmem-dashboard-stat', onClick: () => onNavigate(target) },
                        label, h('strong', { style: { display: 'block', marginTop: 6 } }, value)))),
                    h('small', null, '以上是记忆库统计，不显示会话级注入结果。'),
                    data.nightly && h('p', null, '夜间整理 · ' + (data.nightly.running ? '正在运行' : data.nightly.settings?.enabled ? '已启用' : '未启用'),
                        data.nightly.settings && ' · ' + data.nightly.settings.time + ' · ' + data.nightly.settings.timeZone, ' ', link('管理夜间整理 ›', 'nightly')),
                    link('编辑全局规则', 'agents'), '　', link('备份与导入', 'settings'), '　', link('使用说明', 'help')));
        }

		function MemoryPage() {
			// Keep a quick-entry draft across tab changes.
            const { data, setData, error, refresh } = useStore();
			const [tab, setTab] = useState("dashboard");
            const [draft, setDraft] = useState('');
            const [scope, setScope] = useState('');
            const [more, expandTabs] = useState(false);
			const [adding, setAdding] = useState(false);
            const [draftId, setDraftId] = useState(0);
            const [dirty, setDirty] = useState(false);
            const [reviewOpen, setReviewOpen] = useState(false);
            const leaveEdit = () => !dirty || confirm("有未保存的编辑，确定离开？");
            const closeEditor = () => { if (!leaveEdit()) return; setDirty(false); setEditing(null); setAdding(false); };
            const changeTab = next => {
                if (next === tab) return true;
                if (!leaveEdit()) { if (typeof document !== 'undefined') document.getElementById('dshmem-tab-' + tab)?.focus(); return false; }
                setDirty(false); setEditing(null); setAdding(false); setTab(next); return true;
            };
            useEffect(() => {
                let active = true, fetching = false;
                const signature = (j) => JSON.stringify([j.memories.length, j.memories.reduce((max, r) => Math.max(max, r.updatedAt || 0), 0), j.profile, j.profiles, j.projects, j.profileCounts, j.conflictIds, j.settings, j.nightly, j.pending, j.reviewWrites, j.sessionControls]);
                const timer = setInterval(async () => {
                    if (fetching || (typeof document !== 'undefined' && document.hidden)) return;
                    fetching = true;
                    try {
                        const response = await fetch("/api/memory/state", { credentials: "same-origin" });
                        const j = await response.json();
                        if (active && response.ok && j.ok) setData(prev => !prev || signature(prev) !== signature(j) ? j : prev);
                    } catch { /* retry on next poll */ }
                    finally { fetching = false; }
                }, 10000);
                return () => { active = false; clearInterval(timer); };
            }, [setData]);
			const [query, setQuery] = useState("");
			const [editing, setEditing] = useState(null);
			const [notice, setNotice] = useState("");
			const [kindFilter, setKindFilter] = useState("all");
			const [scopeFilter, setScopeFilter] = useState("all");
			const [pinnedOnly, setPinnedOnly] = useState(false);
			const [visibilityFilter, setVisibilityFilter] = useState("all");
			const [tagFilter, setTagFilter] = useState("");
			const [sortBy, setSortBy] = useState("updated");
			const narrow = useNarrow();
			const [filtersOpen, setFiltersOpen] = useState(false);
			const [groupBy, setGroupBy] = useState("none");
            const [projectFilter, setProjectFilter] = useState('all');
            const [statusFilter, setStatusFilter] = useState('all');
            const [attentionOnly, setAttentionOnly] = useState(false);
            const [detailId, setDetailId] = useState(null);
            useEffect(() => { if (detailId && data && !(data.memories || []).some(rec => rec.id === detailId)) setDetailId(null); }, [detailId, data?.memories]);

			if (error) return h("div", { className: "dshmem-root", style: c.page }, [h("style", { key: "css" }, css), h("div", { key: "content", className: "dshmem-content", style: c.content }, [
				h("div", { key: "h", style: c.head }, h("h1", { key: "t", style: c.title }, "记忆")),
				h("div", { key: "err", style: { ...c.card, marginTop: 16 } }, [
					h("div", { key: "t", style: { fontSize: 14, fontWeight: 600, marginBottom: 6 } }, "加载失败"),
					h("div", { key: "d", style: { fontSize: 13, color: t.secondary, lineHeight: 1.7 } }, "无法读取记忆：" + error + "（插件宿主端是否已启用？）"),
					h("button", { key: "r", type: "button", style: { ...c.btnPrimary, marginTop: 12 }, onClick: refresh }, "重试"),
				]),
			])]);
			if (!data) return h("div", { className: "dshmem-root", style: c.page }, [h("style", { key: "css" }, css), h("div", { key: "content", className: "dshmem-content", style: c.content }, [
				h("div", { key: "h", style: c.head }, h("h1", { key: "t", style: c.title }, "记忆")),
				h("div", { key: "sk", "aria-busy": "true", "aria-label": "加载中", style: { display: "flex", flexDirection: "column", gap: 12 } }, [0, 1, 2].map((i) => h("div", { key: i, className: "dshmem-skeleton", style: { height: i === 0 ? 64 : 80 } }))),
			])]);

			const strategy = data.settings.strategy;
			const profilePanel = h(ProfileScopePanel, { key: 'profile', data });
			const rules = data.settings.strategyRules || [];
			const memories = data.memories || [];
			const hiddenCount = memories.filter((r) => r.visibility === "hidden").length;
            const decorate = rec => ({ ...rec, serviceStatus: (data.conflictIds || []).includes(rec.id) ? '待确认冲突' : '' });
            const needsAttention = rec => ['项目未归属', '待确认冲突', '已过期'].includes(serviceState(decorate(rec)));
            const activeView = attentionOnly ? 'attention' : pinnedOnly ? '' : visibilityFilter === 'hidden' ? 'hidden' : visibilityFilter === 'all' ? 'all' : '';
            const chooseView = view => { setPinnedOnly(false); setVisibilityFilter(view === 'hidden' ? 'hidden' : 'all'); setAttentionOnly(view === 'attention'); };
            const detailRecord = memories.find(rec => rec.id === detailId);
			const q = query.trim().toLowerCase();
			const allTags = [...new Set(memories.flatMap((r) => r.tags || []))].sort((a, b) => a.localeCompare(b, "zh"));
			const filtered = memories.filter((r) => {
                if (attentionOnly && !needsAttention(r)) return false;
                if (projectFilter === 'unassigned' && !(r.scope === 'project' && !r.projectId)) return false;
                if (!['all', 'unassigned'].includes(projectFilter) && r.projectId !== projectFilter) return false;
                const inferredConflict = (data.conflictIds || []).includes(r.id);
                if (statusFilter === 'active' && serviceState({ ...r, serviceStatus: inferredConflict ? '待确认冲突' : '' }) !== '当前有效') return false;
                if (statusFilter === 'conflict' && !inferredConflict && r.status !== 'conflict') return false;
                if (!['all', 'active', 'conflict'].includes(statusFilter) && (r.status || 'active') !== statusFilter) return false;
				if (pinnedOnly && !r.pinned) return false;
				if (visibilityFilter === "visible" && r.visibility === "hidden") return false;
				if (visibilityFilter === "hidden" && r.visibility !== "hidden") return false;
				if (kindFilter !== "all" && r.kind !== kindFilter) return false;
				if (scopeFilter !== "all" && (r.scope || "global") !== scopeFilter) return false;
				if (tagFilter && !(r.tags || []).includes(tagFilter)) return false;
				if (!q) return true;
				const hay = [r.id, r.projectId, (data.projects || []).find(p => p.id === r.projectId)?.name, r.conditions, renderLine(r, effectiveStrategy(r, strategy, rules)), r.category, r.subcategory, r.key, r.value, r.person, r.relationship, ...(r.tags || [])].filter(Boolean).join(" ").toLowerCase();
				return hay.includes(q);
			});
			const sorted = [...filtered].sort((a, b) => {
				if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
				if (sortBy === "importance") return (b.importance || 3) - (a.importance || 3) || (b.updatedAt || 0) - (a.updatedAt || 0);
				if (sortBy === "created") return (b.createdAt || 0) - (a.createdAt || 0);
				if (sortBy === "usage") return (b.useCount || 0) - (a.useCount || 0) || (b.updatedAt || 0) - (a.updatedAt || 0);
				return (b.updatedAt || 0) - (a.updatedAt || 0);
			});
			const regularSorted = sorted.filter((r) => !r.pinned);
			const groups = groupRecords(regularSorted, groupBy);
			const hasFilters = groupBy !== 'none' || attentionOnly || projectFilter !== 'all' || statusFilter !== 'all' || pinnedOnly || visibilityFilter !== "all" || Boolean(q) || kindFilter !== "all" || scopeFilter !== "all" || Boolean(tagFilter) || sortBy !== "updated";
			const clearFilters = () => { setQuery(""); setKindFilter("all"); setScopeFilter("all"); setTagFilter(""); setSortBy("updated"); setPinnedOnly(false); setVisibilityFilter("all"); setProjectFilter('all'); setStatusFilter('all'); setAttentionOnly(false); setGroupBy('none'); };
            const filterTokens = [
                kindFilter !== 'all' && ['类型：' + (KINDS.find(k => k.id === kindFilter)?.name || kindFilter), () => setKindFilter('all')],
                scopeFilter !== 'all' && ['范围：' + (scopeFilter === 'global' ? '全局' : '项目'), () => setScopeFilter('all')],
                projectFilter !== 'all' && ['项目：' + (projectFilter === 'unassigned' ? '待认领' : (data.projects || []).find(p => p.id === projectFilter)?.name || projectFilter), () => setProjectFilter('all')],
                statusFilter !== 'all' && ['状态：' + (STATUS_LABELS[statusFilter] || statusFilter), () => setStatusFilter('all')],
                tagFilter && ['标签：' + tagFilter, () => setTagFilter('')],
                visibilityFilter === 'visible' && ['未隐藏', () => setVisibilityFilter('all')],
                visibilityFilter === 'hidden' && activeView !== 'hidden' && ['已隐藏', () => setVisibilityFilter('all')],
                pinnedOnly && activeView !== 'pinned' && ['常驻', () => setPinnedOnly(false)],
                groupBy !== 'none' && ['分组：' + (groupBy === 'time' ? '时间' : '类型'), () => setGroupBy('none')],
            ].filter(Boolean);
            const activeFilterCount = filterTokens.length;
            const clearButton = hasFilters ? h("button", { key: "clear", type: "button", style: c.linkBtn, onClick: clearFilters }, "清除筛选") : null;
			const countEl = h("span", { key: "count", role: "status", "aria-live": "polite", "aria-atomic": true, style: { ...c.filterMeta, marginLeft: 0, flex: 1 } }, "显示 " + sorted.length + " / " + memories.length + " 条");
			const scopeSelect = h('select', { 'aria-label': '范围筛选', style: c.input, value: scopeFilter, onChange: e => setScopeFilter(e.target.value) }, [['all', '全部范围'], ['global', '全局'], ['project', '项目']].map(([value, label]) => h('option', { key: value, value }, label)));
            const statusSelect = h('select', { 'aria-label': '状态筛选', style: c.input, value: statusFilter, onChange: e => setStatusFilter(e.target.value) }, [h('option', { key: 'all', value: 'all' }, '全部状态'), ...Object.entries(STATUS_LABELS).map(([value, label]) => h('option', { key: value, value }, label))]);
			const visibilityGroup = h("div", { key: "visibility", className: "dshmem-filter-group", style: c.filterGroup }, [
				h("span", { key: "vl", style: c.filterLabel }, "可见性"),
				...[["all", "全部"], ["visible", "Agent 可见"], ["hidden", "已隐藏"]].map(([value, label]) => h("button", { key: "v" + value, type: "button", "aria-label": "可见性：" + label, "aria-pressed": visibilityFilter === value, style: c.filterChip(visibilityFilter === value), onClick: () => setVisibilityFilter(value) }, label)),
			]);

			const saveNew = async (form) => {
				const res = editing ? await rpc("correct", { ...form, id: editing.id }) : await rpc("add", { text: form.text, scope: form.scope, projectId: form.projectId, kind: "semantic", tags: [], source: "user" });
				if (!res.ok) throw new Error(res.error || "保存失败");
                setNotice(editing ? "已更新" : "已添加"); setDirty(false); setEditing(null); setAdding(false); setTab("list"); await refresh();
			};
            const remove = async rec => {
                if (!confirm('删除这条记忆？\n\n' + renderLine(rec, effectiveStrategy(rec, strategy, rules)))) return null;
                try {
                    const result = await rpc('delete', { id: rec.id });
                    if (!result.ok) throw new Error(result.error || '删除失败');
                    await refresh(); setNotice('已删除记忆'); return true;
                } catch (err) { setNotice('删除失败：' + err.message); return false; }
            };

			const togglePin = async (rec) => {
				try {
					const result = await rpc("update", { id: rec.id, patch: { pinned: !rec.pinned } });
					if (!result.ok) throw new Error(result.error || "更新失败");
					await refresh(); return true;
				} catch (error) { setNotice("常驻更新失败：" + error.message); return false; }
			};
			const toggleVisibility = async (rec) => {
				try {
					const result = await rpc("update", { id: rec.id, patch: { visibility: rec.visibility === "hidden" ? "visible" : "hidden" } });
					if (!result.ok) throw new Error(result.error || "更新失败");
					await refresh();
					setNotice(rec.visibility === "hidden" ? "已恢复可见" : "已对 Agent 隐藏"); return true;
				} catch (error) { setNotice("可见性更新失败：" + error.message); return false; }
			};
            const editRecord = rec => { if (!leaveEdit()) return; setDetailId(null); setDirty(false); setEditing(rec); setAdding(true); setTab('list'); };
            const memoryRow = rec => h(MemoryRow, { key: rec.id, rec: decorate(rec), strategy, rules, projects: data.projects || [], onDetails: row => setDetailId(row.id) });
            const detailModal = detailRecord ? h(Modal, { key: 'record-details', title: '记忆详情', onClose: () => setDetailId(null) }, h(MemoryDetails, { key: detailRecord.id, rec: decorate(detailRecord), strategy, rules, records: memories, projects: data.projects || [], onEdit: editRecord, history: data.history || [], onToggleVisibility: toggleVisibility, onPin: togglePin, onDelete: async rec => { const removed = await remove(rec); if (removed === true) setDetailId(null); return removed; } })) : null;
            const mainTabs = [['dashboard', '总览'], ['list', '记忆'], ['recall', '召回与权限'], ['settings', '设置']];
            const extraTabs = [['agents', '全局规则'], ['nightly', '夜间整理'], ['help', '说明']];
            const tabs = [...mainTabs, ...extraTabs.filter(([id]) => more || tab === id)];
            const formModal = adding ? h(Modal, { key: "form-modal", title: editing ? "编辑记忆" : "新增记忆", onClose: closeEditor }, h(MemoryForm, { key: editing?.id || "new-" + draftId, embedded: true, strategy, rules, projects: data.projects || [], initial: editing, onDirty: setDirty, onSubmit: saveNew, onCancel: closeEditor })) : null;
            const reviewModal = reviewOpen ? h(Modal, { key: "review-modal", title: "审阅重复与矛盾", onClose: () => setReviewOpen(false) }, h(QualityPanel, { key: "quality", embedded: true, memories, refresh })) : null;

			return h("div", { className: "dshmem-root", style: c.page }, [h("style", { key: "css" }, css), h("div", { key: "content", className: "dshmem-content", style: c.content }, [
				h("div", { key: "h", style: c.head }, [
					h("h1", { key: "t", style: c.title }, "记忆"),
					h("span", { key: "s", className: "dshmem-sub", style: c.sub }, '偏好、项目经验与使用权限'),
					h("span", { key: "sp", style: { flex: 1 } }),
					h("button", { key: "more", style: c.quiet, 'aria-expanded': more, onClick: () => expandTabs(!more) }, more ? "收起更多" : "更多功能"),
                    h("button", { key: "r", style: c.btn, onClick: refresh }, "刷新"),
				]),
				h("div", { key: "tabs", className: "dshmem-tabs", role: "tablist", "aria-label": "记忆管理", style: c.tabs }, tabs.map(([id, label]) => h("button", { key: id, id: "dshmem-tab-" + id, role: "tab", "aria-selected": tab === id, "aria-controls": "dshmem-panel-" + id, tabIndex: tab === id ? 0 : -1, onKeyDown: (e) => { const keys = ["ArrowRight", "ArrowLeft", "Home", "End"]; if (!keys.includes(e.key)) return; e.preventDefault(); const i = tabs.findIndex((x) => x[0] === id); const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length; if (changeTab(tabs[next][0])) document.getElementById("dshmem-tab-" + tabs[next][0])?.focus(); }, style: c.tab(tab === id), onClick: () => changeTab(id) }, label))),
				data.loadError ? h("div", { key: "load-error", role: "alert", style: c.msg("err") }, "记忆文件加载失败，已进入只读恢复态，原文件不会被覆盖。请修复文件后重启插件：" + data.loadError) : null,
				notice ? h("div", { key: "n", role: notice.includes('失败') ? 'alert' : 'status', style: c.msg(notice.includes('失败') ? 'err' : 'ok') }, notice) : null,

                h("section", { key: "panel", role: "tabpanel", id: "dshmem-panel-" + tab, "aria-labelledby": "dshmem-tab-" + tab }, [
                tab === 'recall' ? h(RecallPanel, { key: 'recall', data, refresh, inspect: setDetailId }) : null,
                tab === 'dashboard' ? h(DashboardPanel, { key: 'dashboard', data, refresh, inspect: setDetailId, draft, setDraft, scope, setScope,
                    onAdd: () => { if (!leaveEdit()) return; setDirty(false); setEditing(null); setDraftId(i => i + 1); setAdding(true); },
                    onReview: () => setReviewOpen(true),
                    onNavigate: target => {
                        const listTarget = ['list', 'active', 'pending', 'projects'].includes(target);
                        if (!changeTab(listTarget ? 'list' : target)) return;
                        if (listTarget) { clearFilters(); if (target === 'active') { setStatusFilter('active'); setVisibilityFilter('visible'); } if (target === 'projects') { setScopeFilter('project'); setStatusFilter('active'); setVisibilityFilter('visible'); } }
                        setTimeout(() => { if (typeof document !== 'undefined') document.getElementById(target === 'pending' ? 'dshmem-pending-entry' : 'dshmem-tab-' + (listTarget ? 'list' : target))?.focus(); }, 0);
                    },
                }) : null,
                // Keep the library mounted between overview and list; hidden removes it from keyboard/AT navigation.
				(tab === "list" || tab === 'dashboard') ? h("div", { key: "list", hidden: tab !== 'list' }, [
                    h('div', { key: 'tools', style: { ...c.filterRow, gap: 12, justifyContent: 'space-between', margin: '4px 0 22px' } }, [
                        h('p', { key: 'intro', style: { flex: '1 1 240px', margin: 0, fontSize: 13, lineHeight: 1.75, color: t.secondary } }, '记下偏好、项目背景与重要经历，需要时交给 Agent 参考。'),
                        h('button', { key: 'quality', type: 'button', style: c.quiet, title: '检查重复与冲突，不会自动修改记忆', 'aria-label': '审阅重复与矛盾', onClick: () => setReviewOpen(true), 'aria-haspopup': 'dialog' }, '整理记忆'),
                        h('button', { key: 'add', type: 'button', style: c.btnPrimary, onClick: () => { if (!leaveEdit()) return; setDirty(false); setEditing(null); setDraftId(i => i + 1); setAdding(true); setTab('list'); } }, '+ 新增记忆'),
                    ]),
                    h('section', { key: 'pending', id: 'dshmem-pending-entry', tabIndex: -1, 'aria-label': '待确认记忆' }, [h(PendingPanel, { key: 'panel', pending: data.pending || [], refresh }), !(data.pending || []).length ? h('p', { key: 'empty', style: c.detailNote }, '目前没有待确认候选。') : null]),
                    h('div', { key: 'filters', className: 'dshmem-filter-bar' + (filtersOpen ? ' dshmem-filters-open' : ''), style: c.filterBar }, [
                        h('div', { key: 'search', className: 'dshmem-search-row' }, [
                            h('input', { key: 'q', type: 'search', 'aria-label': '搜索记忆', style: { ...c.input, width: 'auto', minHeight: 42, fontSize: 14 }, placeholder: '搜索内容或项目…', value: query, onChange: e => setQuery(e.target.value) }),
                            h('button', { key: 'toggle', type: 'button', style: { ...c.btn, minHeight: 42, flexShrink: 0 }, 'aria-expanded': filtersOpen, 'aria-controls': 'dshmem-filter-panel', onClick: () => setFiltersOpen(!filtersOpen) }, '更多筛选' + (activeFilterCount ? ' · ' + activeFilterCount : '') + (filtersOpen ? ' −' : ' +')),
                        ]),
                        h('div', { key: 'views', style: { ...c.filterRow, justifyContent: 'space-between', gap: 12 } }, [
                            h('div', { key: 'quick', className: 'dshmem-view-tabs', role: 'group', 'aria-label': '快速查看' }, [['all', '全部', memories.length], ['hidden', '停止使用', hiddenCount], ['attention', '待整理', memories.filter(needsAttention).length]].map(([id, label, count]) => h('button', { key: id, type: 'button', 'aria-label': '快速查看：' + label, 'aria-pressed': activeView === id, onClick: () => chooseView(id) }, [label, h('span', { key: 'count', style: { fontWeight: 400, fontSize: 11, marginLeft: 5, color: t.secondary } }, count)]))),
                        ]),
                        h('div', { key: 'panel', id: 'dshmem-filter-panel', className: 'dshmem-filter-panel', hidden: !filtersOpen, role: 'region', 'aria-label': '细化筛选' }, filtersOpen ? [
                            h('div', { key: 'head', style: { ...c.filterRow, justifyContent: 'space-between' } }, [h('strong', { key: 'title', style: { fontSize: 13 } }, '按需要细化查找'), clearButton]),
                            h('div', { key: 'fields', className: 'dshmem-filter-fields' }, [
                                h(Field, { key: 'scope', label: '适用范围' }, scopeSelect), h(Field, { key: 'status', label: '记忆状态' }, statusSelect),
                            ]),
                            visibilityGroup,
                            h('p', { key: 'hint', style: { fontSize: 12, lineHeight: 1.7, color: t.secondary, margin: '8px 0 0' } }, '筛选只改变本页列表。未隐藏的记录仍受项目、状态与有效期限制，不等于 Agent 一定会读取。'),
                        ] : null),
                        filterTokens.length ? h('div', { key: 'tokens', style: c.filterRow, 'aria-label': '已选筛选条件' }, filterTokens.map(([label, reset]) => h('button', { key: label, type: 'button', className: 'dshmem-active-filter', 'aria-label': '移除筛选：' + label, onClick: reset }, [label, h('span', { key: 'x', 'aria-hidden': true }, '×')]))) : null,
                    ]),
                    h('div', { key: 'result', style: { ...c.filterRow, marginBottom: 14 } }, [countEl, !filtersOpen ? clearButton : null]),
					sorted.length === 0 ? h("div", { key: "e", style: c.empty }, [
						h(MemoryIcon, { key: "icon" }),
						h("p", { key: "text" }, memories.length === 0 ? "把值得记住的偏好与经历留在这里。" : (visibilityFilter === "hidden" && hiddenCount === 0) ? "还没有停止使用的记忆。停止使用后仍可在这里查看和恢复。" : "没有匹配的记忆，试试调整筛选条件。"),
						memories.length === 0
							? h("button", { key: "add", style: c.btnPrimary, onClick: () => { if (!leaveEdit()) return; setDirty(false); setEditing(null); setDraftId(i => i + 1); setAdding(true); setTab('list'); } }, "新增记忆")
							: (visibilityFilter === "hidden" && hiddenCount === 0)
								? h("button", { key: "showall", style: c.btn, onClick: clearFilters }, "查看全部记忆")
								: (hasFilters ? h("button", { key: "clear2", style: c.btn, onClick: clearFilters }, "清除筛选") : null),
					]) : null,
					groupBy === "none"
						? sorted.map(memoryRow)
						: [...sorted.filter((r) => r.pinned).map(memoryRow), ...groups.map((group, gi) => h("section", { key: group.key, "aria-label": group.label }, [
							h("h2", { key: "h", style: { fontSize: 12, lineHeight: "18px", fontWeight: 600, color: t.secondary, margin: (gi === 0 ? "0" : "24px") + " 0 8px" } }, group.label + " · " + group.items.length),
							...group.items.map(memoryRow),
						]))],
				]) : null,

                tab === 'nightly' ? h(NightlyPanel, { key: 'nightly', nightly: data.nightly, onDirty: setDirty }) : null,
                tab === 'settings' ? h(SettingsHub, { key: 'settings', data, refresh, onDirty: setDirty, onSaved: settings => setData(prev => ({ ...prev, settings })) }) : null,

				tab === "profile" ? profilePanel : null,


				tab === "agents" ? h(AgentsPanel, { key: "agents", onDirty: setDirty }) : null,

				tab === "help" ? h(HelpPanel, { key: "help", dir: data.dir }) : null,
                ]),
			]), formModal, reviewModal, detailModal]);
		}

		function MemoryIcon() {
			return h("span", { style: { display: "inline-flex", width: 18, height: 18, alignItems: "center", justifyContent: "center" } },
				h("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" }, [
					h("path", { key: "a", d: "M9.5 3.5a3 3 0 0 0-3 3v.3A3 3 0 0 0 4.5 12a3 3 0 0 0 2 5.2 3 3 0 0 0 3 3.3 3 3 0 0 0 3-3V6.5a3 3 0 0 0-3-3Z" }),
					h("path", { key: "b", d: "M14.5 3.5a3 3 0 0 1 3 3v.3A3 3 0 0 1 19.5 12a3 3 0 0 1-2 5.2 3 3 0 0 1-3 3.3 3 3 0 0 1-3-3" }),
				]));
		}

		const inject = ["slots"];

		function apply(ctx) {
			let disposers = [];
			let current = null;

			const disposeAll = () => {
				for (const dispose of disposers) { try { dispose(); } catch (e) { /* already disposed */ } }
				disposers = [];
			};

			const mount = (placement) => {
				const next = placement === "settings" || placement === "sidebar" ? placement : "both";
				if (next === current) return;
				current = next;
				disposeAll();
				if (next !== "settings") {
					disposers.push(ctx.slots.inject("main", () => ctx.slots.register({
						name: "main",
						key: "memory",
					}, MemoryPage)));
					disposers.push(ctx.slots.inject("sidebar.panellist", () => ctx.slots.register({
						name: "sidebar.panellist",
						id: "memory",
						order: 5,
						label: () => "记忆",
					}, MemoryIcon)));
				}
				if (next !== "sidebar") {
					disposers.push(ctx.slots.inject("settings.section", () => ctx.slots.register({
						name: "settings.section",
						id: "memory",
						order: 40,
						label: () => "记忆",
					}, MemorySettingsSection)));
				}
			};

			// Mount both entrances immediately so a slow state request cannot hide
			// the sidebar entry; the fetched setting reconciles the placement.
			mount("both");
			fetch("/api/memory/state", { credentials: "same-origin" })
				.then((r) => r.json())
				.then((j) => mount(j?.settings?.entryPlacement))
				.catch(() => { /* keep the optimistic placement */ });

			const onChange = (event) => mount(event?.detail?.placement);
			window.addEventListener("dsh-memory:placement", onChange);
			ctx.effect(() => () => {
				window.removeEventListener("dsh-memory:placement", onChange);
				disposeAll();
			}, "dsh-memory: entry placement");
		}

		exports.MemoryPage = MemoryPage;
		exports.MemoryIcon = MemoryIcon;
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});
