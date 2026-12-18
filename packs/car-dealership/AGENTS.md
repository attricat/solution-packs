# Solution-pack authoring

- Use Node.js (24+) and pnpm; no Python tooling.
- Keep business-specific schemas and behavior in packs; keep Attricat Core generic.
- Read README.md and the authoring guides at the repository root (`docs/solution-packs.md`, `docs/solution-pack-sample-data.md`) before changing contracts.
- Keep exact pack-development instructions and design proposals in the repository's top-level `docs/`; keep this folder to the pack and its tooling. Public Attricat documentation covers installing and operating existing packs only. Do not publish these guides back to the Core repository or public docs site.
- `pack/solution-pack.template.json` is authoring input, not an accepted host manifest. The build generates digests and root `solution-pack.json`.
- Only declared files are packaged. Do not include credentials, customer data, workspace UUIDs, executable installers, or extension binaries.
- Sample data must remain fictional and opt-in. Ordinary audit and automation still run when samples are created.
- Use logical resource keys, not hardcoded workspace blueprint codes or IDs.
- Run `pnpm verify`. Local schema/YAML lint is not authoritative: inspect the built archive with `acli` against the target host before release.
- Do not promise changes to existing contexts or channels, updates to created resources, or managed ownership: these are not shipped capabilities.
- Do not apply packs to a production workspace for testing. Review the immutable plan before applying in a disposable workspace.
- Follow Attricat's design system for UI extensions; do not introduce a separate visual language.

# Fixture generator

- `generator/` is development tooling outside the archive. It writes through the public API against a workspace where the pack is already applied with a known `--prefix`; never bundle it, its images, or its state into `pack/`.
- Keep generated data deterministic for a seed, fictional for people, contact details and VINs, and consistent with the pack's checks and status transitions. `tests/generator.test.mjs` guards distribution and consistency; extend it with new scenarios.
- Add business situations as new modules in `generator/scenarios/` instead of changing the pack.
