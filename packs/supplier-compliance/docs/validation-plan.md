# Executed qualification and reproduction

## Requalification after the PDF file-policy fix

The earlier archive declared a `document` MIME group, which Core never matches, so PDF supporting files were refused with 415. Both supporting-file attributes now name `application/pdf`; nothing else changed.

Archive SHA-256: `548b490c8fd21495493b1ad7dc9fca3fdb1c5e91d2dd95f1146a55edcc7cab8f` (previously `40cd0bc6…`). Requalified on a **fresh disposable instance** — its own database, object-store bucket, ports and Redis index, with nothing else installed beforehand, on merged Core `45cb18a306756bcbc666f3b2f6917e6201e67907` (API, CLI and web). Reviewed no-sample PLM (`d320c746…`) and Parts (`48c9a236…`) applications were installed first; both archives were rebuilt from their review commits and matched their qualified bytes. The reviewed sample plan `3e357b55-c633-487e-8718-f0e932e7ac98` mapped all eight shared definitions exactly and completed as application `a456bea7-8538-4396-840f-edb1acd9417d`, prefix `compliance`, 40/40.

- 18 offline tests, including a new file-policy regression test that fails against the old declaration.
- Unfiltered **11 domain, 2 permission and 3 write-path** host groups, 9 installation groups and a new host regression suite (`scripts/file-policy-acceptance.mjs`) uploading a real PDF and text file to both supporting-file attributes, downloading the PDF and refusing unsupported bytes.
- All 26 setup checks; composed English coverage 227/227 in the fresh workspace.
- Scheduled rule runs were not repeated for the fixed archive: the disposable hosts were stopped at the maintainer's request before the next hourly run. Rule definitions are unchanged from the original qualification, whose real scheduled runs completed.

[Requalification receipt](evidence/requalification.json). The screenshots below come from the original qualification; the file-policy change does not affect them.

## Original qualification (superseded archive)

Qualified on 2026-10-05 against Core API
`683d80b1178e6215a0e44b32f47e6b1e9e5370c2`, web `07eadd5` (Core PR #378),
Node 25.0.0 and pnpm 11.25.0. Dedicated disposable PostgreSQL, object storage,
API and file worker; no production changes, merges or release publication.

Final archive SHA-256:
`40cd0bc6956a655ebb92d26a584e2297e210821058e5e44a19de24a9c376eb3e`.

## Evidence

- **17 offline tests**: deterministic declared-file archive/digests; strict
  packaging contract; pinned canonical shared bytes; 13-record DAG, typed target
  membership, initial status edges, schemas, bundled text file, review controls,
  bounded event workflow, findings/search declarations and complete labels.
- Authoritative inspection; missing-prerequisite plan blocks; final artifact
  planned ready in a **fresh composition workspace**, following reviewed
  no-sample PLM and Parts applications. Eight exact prerequisite maps, five local
  blueprint creates; sample application completed with 13 records and files.
- **11 real-host domain groups**: current/expired/missing-file activation,
  ordered dates, normalized/concurrent identity conflicts, supplier/facility/
  requirement/subject agreement, type restrictions, membership and permission
  gates, conditional/stale transitions, independent finalization, file/content
  locks, approvals and actual retention holds, explicit correction, source
  update/append/restore re-review and real expiry findings on both evidence and
  linked assessments. Historical outcome remains distinct from live findings.
- **2 read-only permission groups**: write-only credentials denied record,
  related-label, search, file metadata and original-download reads; ordinary
  reader allowed record read but denied writes and seed administration.
- **3 alternate-write-path groups**: reversed date rejected on scalar append;
  archived date restore revalidated against current facts; status clearing,
  active initialization and multiple-edge traversal rejected without mutation.
- Installation suite: no samples by default, exact local and prerequisite reuse,
  prohibited prerequisite override, incompatible maps, collisions, original-plan
  retry, client-disconnect recovery, concurrent convergence, stale target
  rejection and preservation of unrelated navigation/workspace lexicon entries.
- **26/26 post-apply setup checks**, zero failures. English report: 118/118
  references, no untranslated entries or missing plural categories.
- Chromium light/dark: native assessment/status/principal/approval history,
  evidence file and retention holds, Sample markers and live expired-evidence
  findings. No page errors. `evidence/` includes both modes; Workspace label is
  a deliberate override test, and shown actors are local synthetic reviewers.

Initial candidates were exercised in other disposable databases. Final business
qualification ran unfiltered against this exact artifact in a fresh database.
Installation robustness ran afterward and intentionally added active workflow
copies; do not casually repeat those operations in a real workspace.

## Reproduce

Build and inspect. In a fresh disposable workspace, install published compatible
PLM and Parts prerequisites without samples, then review and apply the sample
Supplier plan. Save its immutable plan JSON privately. Supply independent owner
and reviewer credentials through private files or token environment variables:

```sh
export ALLOW_DISPOSABLE_PACK_TEST=1
export ATTRICAT_SERVER=http://127.0.0.1:<dedicated-api-port>
# ATTRICAT_TOKEN or ATTRICAT_SESSION_FILE, and independently
# REVIEWER_TOKEN or REVIEWER_SESSION_FILE. Never commit these.
node scripts/acceptance.mjs /private/reviewed-plan.json
node scripts/permissions-acceptance.mjs /private/reviewed-plan.json
node scripts/write-path-acceptance.mjs /private/reviewed-plan.json
node scripts/file-policy-acceptance.mjs /private/reviewed-plan.json
node scripts/install-acceptance.mjs /private/reviewed-plan.json \
  dist/attricat.supplier-compliance-0.1.0.tar.zst
```

`ACLI` can point to the tested CLI; otherwise it is read from PATH. Business
acceptance mutates examples and runs once per fresh sample set. A functioning
file/background worker is needed. Fixed sample validity assumes the host is in
2026–2027; dates are deliberately not rewritten during builds. `ACCEPTANCE_FILTER`
is a debugging regular expression, not proof of full qualification.

No jurisdiction solver, absent-assessment detector, arbitrary transitive
propagation, field-level confidentiality, immutable linked-content snapshot,
channel publication, upgrade or uninstall is claimed. The capability matrix
states where operator review remains necessary.
