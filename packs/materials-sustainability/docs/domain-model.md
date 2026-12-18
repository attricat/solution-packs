# Domain model

| Blueprint | Identity and responsibility |
| --- | --- |
| Material | Exact shared PLM identity, never a competing master |
| Supplier | Exact shared PLM party, never a competing supplier master |
| Substance | Unique substance code and descriptive identity; no regulatory classification |
| Material Specification | Supplier + specification code + revision label; Material, composition mode/basis, reference quantity/unit and provenance |
| Composition | Specification + Substance uniqueness; positive amount, mode/unit/basis, source reference and optional declaration |
| Environmental Declaration | Specification + declaration code + version; methodology/version, boundary, geography/reporting period, declared quantity/unit, validity, provenance, assumptions and uncertainty |
| Material Assessment | Unique review code; specification, selected declarations, intended-use text, dated composition/evidence/comparison findings and limitations |

Keys use host trim/case-fold uniqueness, including concurrent writes. Singular
relationships separately require nonempty values. Default-context technical
facts are explicit. Incoming views expose composition, declaration and assessment
records without redundant reverse links. Logical keys use the implementation
plan's hyphenated names; CLI mapping support is fixed in Core PR #380.

## Quantities and manual totals

Modes are fraction, percentage and quantity. Fractions use unit `1` and
amounts in (0,1]; percentages use `%` and (0,100]; quantities use positive values
in g/kg, ml/l or pcs. Specification basis limits reference units to mass, volume
or count. Lines must agree with their specification's mode and basis; quantity
lines must use its exact reference unit. This seed performs no unit conversions.

A person sums the actual constituent records and records the result and review
note on the assessment. The initial policy uses **zero tolerance**: a complete
recorded fraction total is exactly 1, percentage total 100, and quantity total
the specification reference quantity. These checks validate the *entered total*,
not an automatically calculated sum. A mistaken or fabricated total is not
prevented. Assess incomplete totals as incomplete rather than rounding them into
a completeness claim. Different tolerance policies need explicit domain review.

## Evidence and comparability

Declarations have ordered validity and reporting periods. Optional composition
source declarations and assessment-selected declarations must belong to the
same specification. Current-as-of evidence must be reviewed and cover the
assessment date. Missing evidence names no selected declarations; expired or
not-yet-valid findings require a selected declaration with that date discrepancy.

A compatible comparison requires explicit comparison metadata and exact agreement
from every selected declaration on methodology/version, system boundary,
geography, reporting period and declared quantity/unit. Matching fields are
necessary, not scientific equivalence. Review boundary details, assumptions,
uncertainty and provenance manually, and record a comparison review note.
Incompatible and not-applicable outcomes remain valid review conclusions.

## Technical review and correction

Specification, declaration and assessment states begin Draft, may enter Reviewed,
return to Draft, or become Superseded. A specification review needs constituent
records and provenance; declaration review needs source and explanatory metadata;
assessment review needs completed findings, dated rationale and limitations.
Incomplete drafts remain useful and installable.

Reviewed is intentionally ordinary technical review under `records.write`, not
a special authorization role. The optional local content-digest mechanism records
the actual actor in Core's approval history and returns Reviewed to Draft when
covered local facts change. It does not lock content or freeze a graph of linked
evidence. The descriptive Reviewer reference is not an authenticated assignment;
Core's audit/decision actor is authoritative attribution.

An assessment's writable Review required flag is included in its content digest.
The direct evidence workflow sets it and invalidates reviewed content. Re-review
means checking current sources, recording a fresh rationale/date as appropriate,
clearing the flag and taking the explicit review edge. Superseded records are not
automatically revived. No file retention, channel publication or legal approval
policy is imposed.

## Composition with other packs

Material and Supplier are byte-identical PLM `9d365b7` definitions, protected by
offline digest tests and explicit prerequisite reuse. No Product is duplicated.
Intended-use reference is deliberately text, not a purported PLM/PIM typed
integration. A future typed product-use or BOM-impact model is follow-on scope,
not hidden behavior in this seed.
