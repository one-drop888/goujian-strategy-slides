# Custom profiles

Use a built-in id, a direct JSON path, or directories in `PRESENTATION_PROFILE_DIRS` (OS path delimiter: colon on POSIX, semicolon on Windows). Relative `extends` paths resolve from the child profile; built-in ids are also accepted. Inheritance deep-merges and rejects cycles.

```json
{
  "id": "my-executive",
  "extends": "executive-clean",
  "font": { "cjk": "Noto Sans CJK SC", "body_size": 19 },
  "colors": { "accent": "2457C5", "accent_soft": "EEF3FF" },
  "style": { "margin_x": 0.8, "title_rule": "accent", "table_header": "solid" }
}
```

```bash
node skill/scripts/build_deck.js deck.json out/custom.pptx --profile my-profile.json
```

Real renderer tokens:

| Token | Values / effect |
|---|---|
| `font.latin`, `font.cjk`, `font.preferred`, `fallback_latin`, `fallback_cjk` | Requested/preferred script families and fallback arrays; installed candidates resolve when Fontconfig is available; no embedding |
| `font.title_size`, `font.body_size` | Presentation title/body size; some diagram labels use bounded explicit sizes |
| `style.density` | Default spacing category; explicit `margin_x` takes precedence |
| `style.margin_x` | Horizontal margin in inches |
| `style.title_rule` | `line`, `accent`, `none` |
| `style.table_header` | `soft`, `solid` |
| `style.table_banding` | Boolean, alternating row background |
| `style.table_size`, `style.chart_size` | Table and chart type sizes |
| `style.metric_style` | `open`, `panel` |
| `style.chart_grid` | `light`, `none` |
| `style.cover_treatment` | `editorial`, `band` |
| `style.image_gap`, `image_caption_size`, `image_border` | Image gutter (inches), caption size (pt), `line`/`none` border |
| `colors` | `text`, `muted`, `accent`, `accent_soft`, `panel`, `line`; six-digit hex |

Only `canvas: "wide"` is supported. V1.1 images use real gutter/caption/border tokens. There is no gradient engine. Built-in ids resolve first, followed by the spec directory's `profiles/` and root, configured search directories, then explicit paths. Omitted ids use the default; unknown explicit ids fail. The 15 built-ins form related design families, not 15 unrelated art directions. Test a custom profile with titles, images, tables, charts and mixed Chinese/English text before adopting it.

## Business layouts

Choose a reading task before a style. The optional `ocean-review` profile keeps
a white reading surface, navy table headings and blue emphasis across different
densities. The original default profile remains available. See
[the operating example](../skill/examples/ocean-review.json).

| Reader's task | Compose the page | Keep visible |
|---|---|---|
| Decide whether to proceed | Short decision title, three evidence rows in executive-summary | The request, decisive constraint, consequence of waiting |
| Review operations | kpi with one highlighted measure and up to three peers | Period, denominator, target and signed gap |
| Reconcile a budget | table with actual, proposal and change, all in one unit | Original budget as context, actual as baseline when requested |
| Allocate targets | table with a stable column order across territories | Named baseline, same-period history, signed allocation change, exceptions |
| Compare policy options | One criterion per row, alternatives across columns | Eligibility, cost, disqualifiers, decision condition |
| Explain an operational driver | Single series chart with an optional share_table | Counts, mutually exclusive categories, denominator, decision implication |
| Summarize research | One finding, chart and evidence note | Sample, field dates and sampling limits. Do not sum overlapping answers |
| Present a product or milestone | statement for a short reveal or an image layout for verified product art | One benefit, its verified scope, test conditions |
| Review a project | Timeline for dependencies, summary for decisions and blockers | Status versus commitment, actual owner and next checkpoint when supplied |
| Send a pre-read | Same title and sample order as the spoken review | Dense comparison, evidence and assumptions on the same or adjacent page |

### Authoring and transfer

- Use the supplied template first. For personal adaptation, compare approved pages with
  earlier drafts. Record changes by audience and task in a private brief. A screenshot
  may be a negative example. Preserve direct instructions over frequency counts.
- Use a one-line conclusion and one qualifying line when possible. Give the primary
  evidence roughly two thirds of a split page. Reserve full width for long comparison rows.
  For a product reveal, remove nonessential panels. Avoid putting a giant statistic on a
  page when the reader needs to inspect several exceptions.
- When using the native kpi layout, set exactly one `highlight:true` in one to four
  items. A dashboard, five or more items, or no unique priority retains the peer layout.
  A short `statement` is centered. Longer messages use the regular statement layout.
- For single-series nonnegative integer counts, set `share_table:["原因","占比"]`,
  `chartType:"column"`, a count unit, an `insight` and a `share_total` taken independently
  from the source. The sum must equal this total. Manually check numbers in prose.
  Use up to six distinct categories.
  Only use this if categories are exhaustive and mutually exclusive. Native percentages
  are derived from the plotted sum, rounded independently to 0.1%. Rebuild from the
  original spec after changing a chart. Direct editing in PowerPoint will not sync the table.
  Use sequential encoding with a declared domain for ordered magnitudes. Preserve
  stable category colors where identity matters.
- To opt into red increases, green decreases and amber exceptions, specify
  `row_variance:{"base":2,"actual":3,"change":4,"review":[2]}` on a table.
  Zero-based columns point to the named base, proposed/actual value and signed difference.
  Use counts or same-unit amounts without suffixes, or two percent strings and a change
  in pp or 百分点. Arithmetic is exact on displayed values (up to six decimals).
  Put an explicit review label on every flagged row. Keep signs visible. Flat rows
  stay neutral. The colors denote direction, never good or bad performance.
  Use this only with one controlling comparison. For conflicting directions, multiple
  independent alternatives or uncertain bases, keep the row neutral and show signed cells.
- Compare the old and new render with identical underlying facts. Inspect at thumbnail
  size for the first point noticed, then at full size for notes, row order, units, contrast
  and clipping. Collect choices separately for talk, review and appendix. Record only
  confirmed preferences. Never publish a client deck or feedback with the skill.

### Public references

These are design interpretations, not internal corporate standards.
[Apple WWDC22](https://developer.apple.com/videos/play/wwdc2022/110340/) explains chart
focus and accessibility. [McKinsey's selected exhibits](https://www.mckinsey.com/featured-insights/year-in-review/year-in-charts)
pair claims with quantitative evidence. [BCG's wealth report, exhibit 1](https://web-assets.bcg.com/27/09/094ed67e49ffbd469d130d73842d/2026-gwr-may-2026-n.pdf#page=5)
distinguishes periods and measurement bases within one comparison.

### Agent handoff

For a verified image sequence use the three-frame strip with the Ocean Review profile.
Keep each caption short. Order frames by the encounter, action and outcome.
For a training screenshot use one `document-evidence` page per source region group.
Never substitute illustrations for documentary evidence. Omit unsupported details.
When there are no usable images, a `customer-journey` or `process` slide with two to six
items draws editable steps. Mark one intervention with `highlight:true`. Arrows show
sequence only. For a projection use a line per scenario with shared periods and units.
For an exact comparison use a table, particularly if values have mixed units.

Example using the three synthetic assets in skill/examples/multimodal-integration.json,
with that document's profile set to ocean-review. The data and assets are examples only.

```json
{"type":"image-gallery","title":"用三类证据复核渠道差异","asset_ids":["channel","chart-source","interview"],"source":"项目模拟资料"}
```
