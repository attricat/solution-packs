// Shared fictional document-control fixture builders for the disposable-host suites.
import { readFile } from "node:fs/promises";

const PDF = await readFile(
  new URL("../pack/sample-data/files/sample-guard-a.pdf", import.meta.url),
);

export function fixtures(
  { code, mapping, api, get, update, create, replace, until },
  me,
  { auth, reviewer },
) {
  const facts = async (record) =>
    (await get(record)).projections.preview.default;
  const suffix = Date.now().toString(36);
  let serial = 0;
  const unique = (prefix) => `${prefix}-${suffix}-${++serial}`;
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  async function upload(
    record,
    expected = 201,
    credential = auth,
    {
      bytes = PDF,
      type = "application/pdf",
      filename = "Sample drawing.pdf",
    } = {},
  ) {
    const body = new FormData();
    body.append("files", new Blob([bytes], { type }), filename);
    const r = await fetch(
      `${process.env.ATTRICAT_SERVER}/records/${record}/file-attributes/principal_file/uploads`,
      { method: "POST", headers: credential, body },
    );
    const data = await r.json();
    if (r.status !== expected)
      throw new Error(`upload ${r.status}: ${JSON.stringify(data)}`);
    return data;
  }
  const document = () =>
    create("document", {
      document_number: unique("DOC-T"),
      title: "Sample test guard",
      document_type: "drawing",
      discipline: "mechanical",
    });
  async function revision(doc, label = "A", links = {}, withFile = true) {
    const r = await create(
      "document-revision",
      {
        revision_label: label,
        title: `Sample test guard ${label}`,
        change_summary: `Sample change summary for ${label}`,
      },
      { document: doc.id, ...links },
    );
    if (withFile) await upload(r.id);
    return r;
  }
  const review = (rev, stage = "approval") =>
    create(
      "approval",
      { record_number: unique("REV-T"), stage },
      { revision: rev.id },
    );
  const decide = (record, decision = "approved", credential = reviewer) =>
    update(
      record.id,
      {
        reviewer: me,
        decided_on: today,
        decision,
        ...(decision === "rejected"
          ? { comments: "Sample rejection reason" }
          : {}),
      },
      200,
      undefined,
      credential,
    );
  const submit = (rev, credential = auth) =>
    update(rev.id, { revision_state: "in_review" }, 200, undefined, credential);
  // Submitted by the owner, reviewed and approved by the second member.
  async function approved(doc, label = "A", links = {}) {
    const rev = await revision(doc, label, links);
    await submit(rev);
    await decide(await review(rev));
    await update(
      rev.id,
      { revision_state: "approved" },
      200,
      undefined,
      reviewer,
    );
    return rev;
  }
  const release = (rev, doc, credential = reviewer) =>
    update(
      rev.id,
      { released_on: today, revision_state: "released" },
      200,
      undefined,
      credential,
      true,
      [replace("current_release_of", doc.id)],
    );
  async function supersedeAndRelease(previous, next, doc, expected = 200) {
    const a = await get(previous.id),
      b = await get(next.id);
    return api(
      "/v1/records/batch",
      "POST",
      {
        operations: [
          {
            op: "update",
            record_id: a.id,
            expected_updated_at: a.updated_at,
            values: [
              {
                kind: "scalar",
                attribute_code: "revision_state",
                context_id: null,
                value: "superseded",
              },
            ],
            relationships: [replace("current_release_of", [])],
          },
          {
            op: "update",
            record_id: b.id,
            expected_updated_at: b.updated_at,
            values: [
              {
                kind: "scalar",
                attribute_code: "released_on",
                context_id: null,
                value: today,
              },
              {
                kind: "scalar",
                attribute_code: "revision_state",
                context_id: null,
                value: "released",
              },
            ],
            relationships: [replace("current_release_of", doc.id)],
          },
        ],
      },
      expected,
      undefined,
      reviewer,
    );
  }
  const changeRequest = (doc, affected = [], fields = {}) =>
    create(
      "change-request",
      {
        request_number: unique("CR-T"),
        title: "Sample test change",
        rationale: "Sample rationale",
        requested_on: "2026-10-01",
        ...fields,
      },
      {
        document: doc.id,
        ...(affected.length ? { affected_revisions: affected } : {}),
      },
    );
  async function acceptedChange(doc, affected = []) {
    const cr = await changeRequest(doc, affected);
    await update(cr.id, { cr_state: "under_review" });
    await update(
      cr.id,
      { decision_notes: "Sample acceptance", cr_state: "accepted" },
      200,
      undefined,
      reviewer,
    );
    return cr;
  }
  const transmittal = (rev, fields = {}) =>
    create(
      "transmittal",
      {
        transmittal_number: unique("TR-T"),
        purpose: "for_construction",
        recipient: "Sample Assembly Team",
        ...fields,
      },
      { revision: rev.id },
    );
  const finding = async (rule, record, state = "open") => {
    const ruleId = mapping(`rules/${rule}`).target_id;
    await api(
      `/rules/${ruleId}/run-now`,
      "POST",
      {
        dry_run: false,
        record_id: record,
        idempotency_key: `edc-${rule}-${record}-${Date.now()}`,
      },
      202,
    );
    return until(
      `${rule} ${state}`,
      () => api(`/rule-findings?record_id=${record}`),
      (v) => v.some((f) => f.rule_id === ruleId && f.state === state),
    );
  };
  const search = (blueprint, body, credential = auth) =>
    api(
      "/v1/records/search",
      "POST",
      { blueprint: { code: code(blueprint) }, page: { size: 100 }, ...body },
      200,
      undefined,
      credential,
    );
  return {
    PDF,
    facts,
    unique,
    today,
    tomorrow,
    upload,
    document,
    revision,
    review,
    decide,
    submit,
    approved,
    release,
    supersedeAndRelease,
    changeRequest,
    acceptedChange,
    transmittal,
    finding,
    search,
  };
}
