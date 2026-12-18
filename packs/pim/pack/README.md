# Product Information Management

This seed adds localized Product Information and Variant management without duplicating the canonical PLM Product master. Product Information is a one-to-one marketing extension of Product; variants reference that information record once. Brand, Category, Channel and Market are ordinary business records.

## Profiles and contexts

Apparel variants have a size and localized color name. Drinkware variants have positive integer capacity in millilitres and a localized color name. Malformed supplied values and linked profile mismatches are rejected, while incomplete drafts remain editable. Two seeded publication contexts represent Web US in English and Catalogue France in French. Localized title, Markdown description and color name use no fallback; inherited English never counts as French content. Global identities and structural links are editable only in Default. The reserved string “__pim_missing__” cannot be a color name: bounded incoming checks use this impossible value to detect missing strings (empty comparison operands are neutral in Core). Size is a closed enum and capacity is positive, providing equivalent impossible comparison values.

## Readiness and review

Editorial review is global and checks structural variant readiness, not every language. Reviewed is neither current channel readiness nor publication nor a content-bound approval; edits remain ordinary. Native informational findings, saved queues and publication readiness show contextual missing fields. Enabled channel checks reject publishing incomplete product information and evaluate all linked variant content with bounded incoming predicates. Variant gates check their own fields and immediate parent content; the read-only export companion also revalidates the complete selected product graph, including category and master dependencies.

The companion is explicitly invoked outside this archive. It reads ordinary authorized APIs, reports contextual findings, validates a versioned JSON export and writes output atomically only when ready. No external delivery, state-writing workflow, connector or extension is installed. Enabled event rules maintain informational findings; they do not withdraw old publications. Review runtime channel, market and context associations explicitly; business records are not host contexts.

## Installation and samples

Apply compatible published PLM resources first. Inspect and review the immutable plan, exact shared Product mapping, two contexts and enabled channel/rule policies before applying. Fourteen fictional records are separately opt-in: two canonical products, two information records, three variants, one brand, two categories, two channels and two markets. English and French content is seeded; the primary French description is intentionally missing. All editorial states begin Draft. Complete enrichment, inspect live native findings, correct French content and produce validated exports for both mappings.

Samples run ordinary audit and automation. Retry the original plan after interruption; a new prefix does not isolate shared business identities. This is an installation seed, not managed ownership or an upgrade engine. An administrator can undo the installation. No production data or executable utility enters the archive.