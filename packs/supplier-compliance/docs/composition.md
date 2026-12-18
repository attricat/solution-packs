# Composition with PLM and Parts

The pack requires previously completed `attricat.plm` and
`attricat.parts-compatibility` applications in the same workspace, version
`>=0.1.0, <0.2.0`, with exact compatible published definitions. Planning neither
fetches nor installs them; the web install adds missing ones first. The
reviewed plan must resolve eight shared blueprint keys:

- PLM: Supplier, Product, Product Revision, Material, BOM and BOM Item.
- Parts: Manufacturer and Part.

The two latter PLM resources are the required Product Revision dependency
closure, not a new supplier BOM implementation. All shared YAML bytes are
pinned in `shared-blueprints.json`; offline tests protect against silent drift.

Only five blueprints are newly created. Navigation may append shared resources
not already present but preserves unrelated navigation. Labels merge through
Core's lexicon rules and preserve workspace-authored entries. Samples reference
canonical Supplier/Product directly rather than duplicating those blueprints.

An explicit `--map` may select exact local resources; it cannot override a
prerequisite-resolved blueprint. Incompatible definitions block the plan even
when version strings match. A matching version is not semantic equivalence.
Publish reviewed archives immutably rather than rebuilding different definitions
under one version. Multiple experimental same-version prerequisites in a test
workspace can resolve to an incompatible application: qualify composition in a
fresh disposable workspace containing only the reviewed prerequisite artifacts.

A fresh prefix does not isolate shared sample business keys. Applying another
sample-selected plan against the same canonical masters can conflict, and
reinstalling this pack can add duplicate active workflows. Retry the original
plan for recovery; neither repeated installation nor an application record is
managed ownership or an upgrade mechanism.
