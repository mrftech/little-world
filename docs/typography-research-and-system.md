# LittleWorld typography: research and proposed system

17 November 2026 · Selected Warm + clear direction · Implemented for the English MVP

## Recommendation

Use **Nunito for expressive headings and Andika for every functional word**: object names, controls, short feedback, form inputs, and caregiver reading. The result should feel like a warm, contemporary picture book with a clear, consistent interface. Keep the full-screen playground visually led; typography must not add instructions, information panels, or decoration around the scene.

This is a design judgment grounded in the typefaces' documented characteristics and the app's actual constraints. It is not a claim that this pairing improves literacy, treats dyslexia, or is objectively best for every child. Most children at the younger end of the 2–5 audience will use pictures, movement, and sound before words. Reading remains optional for play.

## What the current application needs

The source audit found Georgia/Times headings alongside Segoe UI/system controls, many independent font-size declarations, and breakpoint overrides. Some secondary text is authored at 7–12px; later overrides improve some, but do not constitute a coherent scale. Current animal names use `clamp(15px, 2vmin, 26px)`, allowing the principal vocabulary label to become small on compact viewports. These are source findings, not a claim that every old declaration remains visible.

The existing warm cream and green direction is worth retaining. Improve consistency, letter differentiation, readable labels, and responsive hierarchy. Remove decorative uppercase eyebrows and captions where their only purpose is filling space. Parent help needs an adult reading rhythm; it should still belong to the same visual family as play.

## Evidence and its limits

| Evidence                                               | What it supports                                                                                              | What it does not establish                                                                     |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| SIL's Andika design documentation                      | A literacy-oriented design with single-storey a/g, differentiated I/l/1, and attention to rn/m and diacritics | Independent proof that Andika outperforms other fonts for this app's toddlers                  |
| Wilkins et al., 2009, four studies with ages 7–9       | Size and typeface choice can affect reading tasks; Verdana outperformed Sassoon Primary in the compared tasks | A winning font or CSS pixel size for ages 2–5, touchscreens, or short object labels            |
| Walker's digital beginner-reader review                | Serif/sans and infant/non-infant letterform preferences do not justify a universal winner                     | That all fonts perform equally, or that handwriting-like shapes guarantee easier reading       |
| W3C contrast, resize, spacing, and reflow requirements | Measurable accessibility constraints for the rendered interface                                               | A prescribed font family, a universal 16px minimum, or a mandated default letter-spacing value |

Prefer distinguishable forms and consistent word shapes. Do not claim that single-storey letters are scientifically superior in every reading context. In this system they are a deliberate consistency choice for functional text. Do not turn every word lowercase: use normal sentence case and conventional names. If an alphabet activity is introduced later, its teaching forms need a separate content and educator review.

Sources: [SIL Andika design](https://software.sil.org/andika/design/), [Wilkins et al. original abstract](https://doi.org/10.1111/j.1467-9817.2009.01402.x), [Walker, Designing digital texts for beginner readers, institutional repository](https://centaur.reading.ac.uk/78226/1/Designing%20digital%20texts.pdf). The repository PDF's indexed text was available during research; opening the PDF returned an access-protection page, so it was not inspected in full. The recommendation does not depend on that review alone.

## Directions considered

| Direction                                    | Strength                                                             | Tradeoff                                                                      | Decision                                                                      |
| -------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Nunito throughout                            | Warm, cohesive, flexible weight range; simplest visual family        | Rounded styling alone does not guarantee distinct learning letterforms        | Strong simpler alternative if one family is a hard requirement                |
| Andika throughout                            | One consistent set of functional letterforms; calm caregiver reading | Less expressive identity in large welcome and chooser headings                | Credible restrained alternative                                               |
| Fraunces headings + Andika text              | Distinctive soft-serif, picture-book character                       | More editorial in tone; adds another set of letter shapes to prominent titles | Keep as a visual alternative; not my first choice for this play-first product |
| **Nunito headings + Andika functional text** | **Warm identity plus deliberately clear everyday text**              | **Two families and additional font delivery work**                            | **Recommended**                                                               |

Nunito's rounded terminals and original display role are documented by its authors. Fraunces is an intentionally expressive soft-serif display design. These descriptions inform aesthetic judgment; they are not reading-performance evidence. [Nunito authors](https://github.com/googlefonts/nunito/blob/main/README.md), [Fraunces authors](https://github.com/undercasetype/Fraunces/blob/master/DESCRIPTION.en_us.html).

## Role-based type scale

Sizes below are product starting points at a 16px browser default, not research-derived age thresholds. Implement in rem; keep the user's root font size intact. Responsive ranges must reflow content, not squeeze it into fixed-height boxes.

| Semantic role        | Family / weight | Size                  | Line height | Tracking | Application                                            |
| -------------------- | --------------- | --------------------- | ----------- | -------- | ------------------------------------------------------ |
| Display              | Nunito 800      | 40–72px / 2.5–4.5rem  | 1.1         | -0.015em | Welcome headline only; never added to active play      |
| Heading              | Nunito 700      | 28–40px / 1.75–2.5rem | 1.2         | 0        | Chooser, parent dialog, pause heading                  |
| Child word           | Andika 700      | 24–32px / 1.5–2rem    | 1.3         | 0        | Cow, Sheep, Duck; stable size within a scene           |
| Child feedback       | Andika 700      | 28–40px / 1.75–2.5rem | 1.3         | 0        | Short, occasional Moo! or Woof! response               |
| Child primary action | Andika 700      | 20–24px / 1.25–1.5rem | 1.3         | 0        | Let's play, Keep exploring, world-card names           |
| Control label        | Andika 700      | 18px / 1.125rem       | 1.35        | 0        | Parents, dock words, settings actions and field labels |
| Reading body         | Andika 400      | 18px / 1.125rem       | 1.6         | 0        | Parent explanations and local help                     |
| Supporting text      | Andika 400      | 16px / 1rem           | 1.5         | 0        | Status, field hints, errors, percentages               |

For a verified compact landscape layout, object names may use a dedicated **22px** compact token. First reduce illustration height or rearrange positions. Do not continuously shrink words with viewport units or reduce essential text to preserve decoration. Control geometry grows with its text: 48px remains a minimum hit area, not a fixed height or a target for font size.

Use actual 400/700 Andika files; do not ask a browser to synthesize intermediate weights. Nunito uses 700/800 for headings. No thin weights, italics, all-caps instructions, alternating letter colors, text outlines, bouncy baselines, or animated letter spacing in functional text. Keep the wordmark a separate brand asset rather than using it as a template for reading text.

## Reading rhythm and color

- Keep child labels to one familiar word where possible; place them close to the object on a quiet, opaque or sufficiently opaque label surface. Meaning must remain clear over every background state.
- For parent prose, target roughly 45–65 characters per line where space permits; on phones allow narrower natural lines. Use left alignment and paragraph spacing of about 0.75–1em. Do not justify text.
- Use sentence case, normal kerning, default word spacing, and zero added tracking for functional Latin text. Never apply the display's negative tracking to child words or parent reading.
- Use ink `#2D4436` on cream `#F8F7EF` as the initial reading pair. Secondary green-gray `#5E6B55` on the same cream is the supporting pair. Verify every actual state, overlay, disabled control, and photo/scene surface independently; color names do not establish contrast.
- Set a product goal of at least 4.5:1 for **all essential text**, including large child words. Prefer around 7:1 for long caregiver reading. WCAG AA permits 3:1 for qualifying large text; our stronger essential-text target is intentional.
- Maintain visible focus, semantic headings, labels, screen-reader names, and text selectable in caregiver help. Use real DOM text, not images or canvas text. Typography must not carry meaning that illustrations, accessible labels, and sound alternatives omit.

W3C requires up to 200% text resizing without lost content/functionality and supports reflow requirements with specific exceptions for essential two-dimensional content. Test caregiver pages at a 320 CSS px equivalent width. Test game controls and labels separately without assuming a game exemption covers all UI. Spacing tests must tolerate user overrides of 1.5 line-height, 2em paragraph spacing, 0.12em letter spacing, and 0.16em word spacing. Those are **override test values, not the recommended default styling**. [Resize text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html), [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), [text spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html), [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

## Shared implementation contract

Use semantic tokens such as `--font-reading`, `--font-display`, `--type-child-word`, `--type-control`, and `--type-body`. One role owns family, weight, size, line-height, and tracking together. Consume roles through a reusable `Text`/`Heading` component with a semantic `as` prop, and through the existing Button, Input, Select, Field, and Dialog primitives. Keep visual role independent of heading level. Never render a button label as a heading just to obtain its size.

Migrate existing typography declarations rather than adding another cascade of overrides at the end of styles.css. Keep the shared UI policy and pnpm-only project workflow. Remove obsolete font-family and font-size rules once each surface is migrated. Do not change routing, fullscreen behavior, audio, or persistence as part of the typography migration.

Typography changes need layout review: all six animals, dock, toolbar, chooser, parent settings, custom dropdown, pause, parent help, error, offline status, and reset confirmation. Preserve full-viewport play. Give overlays room to scroll and controls room to wrap. Hide nonessential decoration before shrinking readable text; never truncate End play, Parents, or an error's meaning.

## Font delivery, versions, and licensing

Use **same-origin, bundled WOFF2** in the application; no Google Fonts stylesheet, runtime font CDN, or network font lookup. Add fonts to the offline inventory and precache checks. Use `font-display: swap`, show fallback text immediately, and measure fallback metrics before setting `size-adjust`/metric overrides. Preload only the most important face for the initial route; preloading every weight competes with the app itself. Avoid `local()` when consistent pinned font metrics matter. [Google's web font guidance](https://web.dev/articles/font-best-practices).

Important finding: SIL's current author release is **Andika 7.000**, while the Google Fonts metadata inspected during research still names a **6.101** source archive. Version 7 adds kerning and changes metrics. Do not mix provider builds or silently replace one with the other. Pin the actual production files, hashes, source, and license; re-proof line wrapping after any update. [SIL download and version notes](https://software.sil.org/andika/download/), [author release notes](https://github.com/silnrsi/font-andika/releases/tag/v7.000), [Google Fonts metadata](https://raw.githubusercontent.com/google/fonts/main/ofl/andika/METADATA.pb).

The comparison uses Andika WOFF2 files from the SIL-maintained fonts repository through the allowed preview CDN. Both were byte-compared with the official Andika 7.000 ZIP during this research: Regular **295,740 bytes**, Bold **299,540 bytes**. That is about **581.3 KiB together**, before adding Nunito. The full Andika character coverage has a real delivery cost.

For the English MVP, evaluate a carefully generated Latin subset retaining punctuation, accents needed by the supported copy, accessible names, and the chosen OpenType behavior. The research delivery goal was **under 150 KiB total for the shipped font files**; the implementation below now measures and enforces that goal. If subsetting is unsuitable, full author fonts remain an option within the existing 8 MiB offline budget, but first-load performance must be measured. Do not use a tiny exact-copy-only subset that breaks edited labels or error messages.

Both families are offered under SIL OFL. Preserve their copyright and OFL files; check reserved-name and modification conditions before creating subsets. Record asset provenance and hashes. No purchased font subscription is needed for this recommendation. [Andika licensing](https://software.sil.org/andika/), [Nunito license](https://github.com/googlefonts/nunito/blob/main/OFL.txt).

English is the current app's content scope. Andika's Latin/Cyrillic coverage is not Bangla, Arabic, or universal-script support. Additional languages need an explicit script-appropriate family, native-reader review, glyph/shaping checks, translated labels, and new line-height/width proofs. Do not stretch Latin fonts or apply Latin tracking rules to connected scripts.

## Validation before adoption

1. Compare the three visual directions using real object names, the actual longest controls, a short parent paragraph, and `a g I l 1 O 0 rn m b d p q`. A glyph row reveals distinctions; it is not a literacy test.
2. Proof exact pinned font files at 360×640, 640×360, 1365×900, and 3840×2160; verify 200% text resizing, user spacing overrides, 320px caregiver reflow, touch targets, and focus states.
3. Verify actual font loading, blocked/slow font fallback, no third-party runtime requests, production headers, offline cold start, and the font/build budgets. Measure layout shifts and initial loading instead of assuming `swap` eliminates them.
4. Observe caregivers reading help and finding Start, Parents, mute, Resume, and End play. With caregiver supervision, observe whether children can locate/revisit the intended objects without reading. Ask emerging readers to identify familiar labels only when age-appropriate; do not turn this into a pressured timed task or collect child profiles.
5. Compare the pairing against Nunito-only if simplicity or visual consistency is a concern. Retain the pairing only if its hierarchy and letter differentiation survive the real screens. Feedback from a small design session is formative, not proof of learning benefit.

The selected direction is now implemented in the live application. The earlier three-direction comparison remains a separate design specimen.

Research verification: the specimen was inspected in the browser at desktop and phone-width layouts, and the preview confirmed the font files loaded. Its script was syntax-checked. The two proposed solid reading pairs were calculated at approximately **9.81:1** (ink on cream) and **5.27:1** (secondary on cream). These are color-pair calculations, not an accessibility certification. At research time integration and testing were still pending; the implementation record below supersedes that status and identifies the remaining physical-device and user research work.

## Implementation record

- Shared `Text` and `Heading` components preserve semantic HTML independently of visual role. Existing controls consume the same type roles; old size/family/weight/spacing declarations were removed from layout styles rather than layered over.
- Shared `ControlLabel` aligns control text with icons using capital-height/baseline trimming. Supported browsers use their own font metrics through CSS text-box trimming, including when a fallback font is rendered. Older browsers use margins derived from Andika 7's actual ascent, descent, and cap height (2500, 800, and 1485 units per 2048 UPM). The fallback retains wrapped-line spacing and scales with font size/line height. It applies to button labels, toolbar/dock labels, select values, and option labels; it does not move individual SVG icons or trim reading paragraphs.
- Nunito's pinned author source supplies a Latin variable subset at weights 700–800. Andika 7.000 supplies static 400/700 Latin subsets, renamed **LittleWorld Reading** in their internal family/PostScript records to respect Reserved Font Names. The original authors' copyright/license notices remain intact.
- The three WOFF2 files total **148.8 KiB** (56,764 + 57,548 + 38,040 bytes). Source URLs, input/output SHA-256 hashes, Unicode ranges, and font notices are in `public/fonts`. The proposed 150 KiB font budget is now measured and enforced.
- The subset retains default Latin kerning, composition, localization, mark placement, hinting, and standard/contextual ligatures. Optional stylistic alternates/small caps are omitted; child-word labels disable standard ligatures in CSS. Future teaching-form variants require revisiting the font assets.
- Font faces are same-origin, use `font-display: swap`, and are precached together with licenses and provenance. Only regular reading is preloaded. No runtime font service is used, and regular builds do not fetch author files. `pnpm run fonts:build` is an explicit, pinned asset-regeneration command.
- Child words are 24px on portrait phones, 28px on medium screens, 32px on larger screens, and 22px in the dedicated compact landscape layout (at the browser's default root size). Parent body is 18px, supporting text 16px, controls 18px. These use rem and do not set a fixed root font size.
- The world dock stacks icon/label pairs on phones; parent controls reflow and grow with text. Animal illustrations are bounded by available scene-row height so the larger words remain above the dock. Decorative uppercase eyebrows and the old serif sign text were removed.

Browser checks cover actual local font loading, correct role families/weights/sizes, blocked-font fallbacks, cold offline font loading, large animal labels clear of the dock, and caregiver layout at 320px with doubled text and user spacing overrides. See [implementation status](implementation-status.md) for final check results. Physical devices, screen readers, first-load/CLS measurements, and child/caregiver observation remain release work; automated checks do not establish educational outcomes.
