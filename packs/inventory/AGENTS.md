# Solution-pack authoring

- Use Node.js (24+) and pnpm; no Python tooling.
- Keep business-specific schemas and behavior in packs; keep Attricat Core generic.
- Read README.md and the authoring guides at the repository root (`docs/solution-packs.md`, `docs/solution-pack-sample-data.md`) before changing contracts.
- Keep exact pack-development instructions and design proposals in the repository's top-level `docs/`; keep this folder to the pack and its tooling. Public Attricat documentation covers installing and operating existing packs only. Do not publish these guides back to the Core repository or public docs site.
- `pack/solution-pack.template.json` is authoring input, not an accepted host manifest. The build generates digests and root `solution-pack.json`.
- Only declared files are packaged. Do not include credentials, customer data, workspace UUIDs, executable installers, or extension binaries.
- Use logical resource keys, not hardcoded workspace blueprint codes or IDs.
- Every `{{…}}` label needs a Polish lexicon entry, and blueprint names need every plural form; `tests/lexicon.test.mjs` enforces it.
- Run `pnpm verify`. Local schema/YAML lint is not authoritative: the host compiles blueprints when a plan is created, so apply the built archive to a running Attricat before release (`pnpm fixtures --size micro` does).
- Do not apply packs to a production workspace for testing.

# Fixture generator

- `generator/` is development tooling outside the archive. It writes through the public API against a workspace where the pack is applied with a known `--prefix`; never bundle it or its state into `pack/`.
- Keep generated data deterministic for a seed and fictional for companies and people. Never let the history take a stock level below zero; `tests/generator.test.mjs` guards it, and the `verify` phase compares stock levels with the simulation.
- Add business situations as new modules in `generator/scenarios/` instead of changing the pack.
