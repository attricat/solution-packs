// Mutates fresh fictional document-control fixtures on an explicitly disposable host.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fixtures } from "./fixtures.mjs";
import { host } from "./host.mjs";
const {
  plan,
  auth,
  id,
  code,
  mapping,
  api,
  scalar,
  get,
  update,
  create,
  replace,
  test,
  until,
  finish,
} = await host("attricat.engineering-document-control");
console.log(JSON.stringify({ build: (await api("/system/health")).build }));
const member = await api("/auth/session"),
  me = `user:${member.user_id}`;
const reviewerSession = JSON.parse(
  await readFile(process.env.REVIEWER_SESSION_FILE, "utf8"),
);
const reviewer = {
  cookie: `attricat_session=${reviewerSession.session}; attricat_csrf=${reviewerSession.csrf}`,
  "x-attricat-csrf": reviewerSession.csrf,
};
const h = { code, mapping, api, get, update, create, replace, until };
const {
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
} = fixtures(h, me, { auth, reviewer });
const rejects = (promise, code) =>
  promise.then(
    () => assert.fail(`expected ${code}`),
    (e) => assert.match(e.message, new RegExp(code)),
  );
let editor, editorToken;

try {
  editorToken = await api(
    "/personal-access-tokens",
    "POST",
    {
      label: "Document control ordinary editor",
      permissions: ["records.read", "records.write"],
    },
    201,
  );
  editor = { authorization: `Bearer ${editorToken.secret}` };

  await test("five standalone models install with seven initial-state samples and two sample PDFs", async () => {
    assert.deepEqual(
      plan.actions
        .filter((a) => a.resource_kind === "blueprint")
        .map((a) => [a.logical_key, a.action])
        .sort(),
      [
        ["blueprints/approval", "create"],
        ["blueprints/change-request", "create"],
        ["blueprints/document", "create"],
        ["blueprints/document-revision", "create"],
        ["blueprints/transmittal", "create"],
      ],
    );
    assert.equal(plan.sample_record_count, 7);
    for (const key of [
      "pump-guard",
      "revision-a",
      "revision-b",
      "change-100",
      "review-technical",
      "review-approval",
      "transmittal-100",
    ])
      assert.equal((await get(id(key))).is_sample, true);
    for (const key of ["revision-a", "revision-b"]) {
      assert.equal((await facts(id(key))).revision_state, "draft");
      const form = await api(`/v1/records/${id(key)}`);
      const file = form.values.find(
        (v) => v.kind === "file" && v.attribute_code === "principal_file",
      );
      assert.equal(file.files.length, 1);
      assert.equal(file.files[0].mime_type, "application/pdf");
    }
    assert.equal((await facts(id("change-100"))).cr_state, "open");
    for (const key of ["review-technical", "review-approval"]) {
      assert.equal((await facts(id(key))).decision, "pending");
      assert.equal((await facts(id(key))).reviewer, undefined);
    }
    assert.equal(
      (await facts(id("transmittal-100"))).transmittal_state,
      "draft",
    );
  });

  await test("document, revision, request, record and transmittal numbers are normalized and race-safe", async () => {
    const doc = await document();
    const n = (await facts(doc.id)).document_number;
    await rejects(
      create("document", {
        document_number: ` ${n.toLowerCase()} `,
        title: "Sample duplicate",
        document_type: "drawing",
        discipline: "mechanical",
      }),
      "unique_key_conflict",
    );
    await revision(doc, "A", {}, false);
    await rejects(revision(doc, " a ", {}, false), "unique_key_conflict");
    await revision(await document(), "A", {}, false);
    const raced = await Promise.allSettled(
      ["B", " b "].map((label) => revision(doc, label, {}, false)),
    );
    assert.equal(raced.filter((r) => r.status === "fulfilled").length, 1);
    assert.match(
      raced.find((r) => r.status === "rejected").reason.message,
      /unique_key_conflict/,
    );
    const cr = await changeRequest(doc);
    await rejects(
      changeRequest(doc, [], {
        request_number: (await facts(cr.id)).request_number.toLowerCase(),
      }),
      "unique_key_conflict",
    );
  });

  await test("revisions keep predecessor and change-request scope, acyclic history and one PDF", async () => {
    const doc = await document(),
      other = await document();
    const a = await revision(doc, "A");
    const foreign = await revision(other, "A");
    await rejects(
      revision(doc, "B", { predecessor: foreign.id }, false),
      "record_check_failed",
    );
    const otherCr = await changeRequest(other);
    await rejects(
      revision(doc, "B", { change_request: otherCr.id }, false),
      "record_check_failed",
    );
    const b = await revision(doc, "B", { predecessor: a.id }, false);
    await update(a.id, {}, 409, "relationship_cycle", auth, true, [
      replace("predecessor", b.id),
    ]);
    await upload(b.id, 415, auth, {
      bytes: Buffer.from("Fictional text"),
      type: "text/plain",
      filename: "Sample note.txt",
    });
    await upload(b.id);
    await rejects(
      create(
        "document-revision",
        { revision_label: "C", title: "Sample", revision_state: "released" },
        { document: doc.id },
      ),
      "attribute_value_schema_mismatch",
    );
    await rejects(
      create("document-revision", { revision_label: "C", title: "Sample" }),
      "record_schema_mismatch",
    );
  });

  await test("submission needs a file, summary and accepted change; In Review freezes content", async () => {
    const doc = await document();
    const bare = await revision(doc, "A", {}, false);
    await update(
      bare.id,
      { revision_state: "in_review" },
      422,
      "transition_conditions_unmet",
    );
    const open = await changeRequest(doc);
    const linked = await revision(doc, "B", { change_request: open.id });
    await update(
      linked.id,
      { revision_state: "in_review" },
      422,
      "transition_conditions_unmet",
    );
    await update(open.id, { cr_state: "under_review" });
    await update(
      open.id,
      { decision_notes: "Sample acceptance", cr_state: "accepted" },
      200,
      undefined,
      reviewer,
    );
    await update(
      linked.id,
      { revision_state: "in_review" },
      200,
      undefined,
      editor,
    );
    await update(linked.id, { title: "Changed" }, 409, "record_locked");
    await upload(linked.id, 409);
    await update(
      linked.id,
      { revision_state: "approved" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(
      linked.id,
      { revision_state: "draft" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(linked.id, { revision_state: "draft" });
    await update(
      linked.id,
      { title: "Sample reworked title" },
      200,
      undefined,
      editor,
    );
  });

  await test("review records decide only In Review revisions with reviewer, date and rejection comments", async () => {
    const doc = await document();
    const rev = await revision(doc, "A");
    const early = await review(rev);
    await update(
      early.id,
      { reviewer: me, decided_on: today, decision: "approved" },
      422,
      "transition_conditions_unmet",
    );
    await submit(rev);
    await update(
      early.id,
      { decided_on: today, decision: "approved" },
      422,
      "transition_conditions_unmet",
    );
    await update(
      early.id,
      { reviewer: me, decided_on: tomorrow, decision: "approved" },
      422,
      "transition_conditions_unmet",
    );
    await update(
      early.id,
      { reviewer: me, decided_on: today, decision: "rejected" },
      422,
      "transition_conditions_unmet",
    );
    await update(
      early.id,
      { reviewer: me, decided_on: today, decision: "approved" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(
      early.id,
      { reviewer: "Sample review board" },
      422,
      "attribute_value_schema_mismatch",
    );
    await decide(early, "rejected");
    await update(early.id, { comments: "Changed" }, 409, "record_locked");
    await update(
      early.id,
      { decision: "pending" },
      422,
      "attribute_value_schema_mismatch",
    );
  });

  await test("approval needs another publisher, an approved review and no pending review", async () => {
    const doc = await document();
    const rev = await revision(doc, "A");
    await submit(rev);
    await update(
      rev.id,
      { revision_state: "approved" },
      422,
      "transition_conditions_unmet",
      reviewer,
    );
    const first = await review(rev, "technical_review"),
      second = await review(rev);
    await decide(first);
    await update(
      rev.id,
      { revision_state: "approved" },
      422,
      "transition_conditions_unmet",
      reviewer,
    );
    await decide(second);
    await update(
      rev.id,
      { revision_state: "approved" },
      403,
      "status_separation_of_duties",
    );
    await update(
      rev.id,
      { revision_state: "approved" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(
      rev.id,
      { revision_state: "approved" },
      200,
      undefined,
      reviewer,
    );
    const approvals = (await api(`/v1/records/${rev.id}/approvals`)).items;
    const active = approvals.find(
      (a) => !a.end_reason && a.attribute_code === "revision_state",
    );
    assert.ok(active, JSON.stringify(approvals[0]));
    assert.deepEqual([...active.covered_attributes].sort(), [
      "change_request",
      "change_summary",
      "document",
      "predecessor",
      "principal_file",
      "revision_label",
      "title",
    ]);
  });

  await test("a covered edit or new file voids the content-bound approval back to Draft", async () => {
    const doc = await document();
    const rev = await approved(doc, "A");
    await update(
      rev.id,
      { change_summary: "Sample late edit" },
      200,
      undefined,
      editor,
    );
    assert.equal((await facts(rev.id)).revision_state, "draft");
    assert.ok(
      (await api(`/v1/records/${rev.id}/approvals`)).items.some(
        (a) => a.end_reason === "content_changed",
      ),
    );
    const again = await approved(doc, "B");
    await upload(again.id, 201, editor);
    assert.equal((await facts(again.id)).revision_state, "draft");
    const fresh = await approved(doc, "C");
    await update(fresh.id, { released_on: today });
    assert.equal(
      (await facts(fresh.id)).revision_state,
      "approved",
      "The release date is not covered content",
    );
  });

  await test("release records a current, non-future release; one current revision per document", async () => {
    const doc = await document(),
      other = await document();
    const a = await approved(doc, "A");
    await update(
      a.id,
      { released_on: today, revision_state: "released" },
      422,
      "record_schema_mismatch",
      reviewer,
    );
    await update(
      a.id,
      { released_on: tomorrow, revision_state: "released" },
      422,
      "transition_conditions_unmet",
      reviewer,
      true,
      [replace("current_release_of", doc.id)],
    );
    await update(
      a.id,
      { released_on: today, revision_state: "released" },
      422,
      "record_check_failed",
      reviewer,
      true,
      [replace("current_release_of", other.id)],
    );
    await update(a.id, {}, 422, "record_schema_mismatch", auth, true, [
      replace("current_release_of", doc.id),
    ]);
    await update(
      a.id,
      { released_on: today, revision_state: "released" },
      403,
      "status_transition_forbidden",
      editor,
      true,
      [replace("current_release_of", doc.id)],
    );
    await release(a, doc);
    await update(a.id, { title: "Changed" }, 409, "record_locked");
    await api(`/records/${a.id}`, "DELETE", undefined, 409, "record_locked");
    await update(
      a.id,
      { revision_state: "approved" },
      422,
      "attribute_value_schema_mismatch",
      reviewer,
    );
    const b = await approved(doc, "B", { predecessor: a.id });
    await rejects(release(b, doc), "unique_key_conflict");
    const c = await approved(doc, "C", { predecessor: a.id });
    await update(
      a.id,
      { revision_state: "superseded" },
      200,
      undefined,
      reviewer,
      true,
      [replace("current_release_of", [])],
    );
    const raced = await Promise.allSettled([release(b, doc), release(c, doc)]);
    assert.equal(raced.filter((r) => r.status === "fulfilled").length, 1);
    assert.match(
      raced.find((r) => r.status === "rejected").reason.message,
      /unique_key_conflict/,
    );
    const current = await search("document-revision", {
      relationship_filters: [
        { field: "current_release_of", selected_target_ids: [doc.id] },
      ],
    });
    assert.equal(current.items.length, 1);
  });

  await test("supersession and successor release commit together in one atomic batch", async () => {
    const doc = await document();
    const a = await approved(doc, "A");
    await release(a, doc);
    const b = await approved(doc, "B", { predecessor: a.id });
    const bBefore = await get(b.id);
    const wrongOrder = await api(
      "/v1/records/batch",
      "POST",
      {
        operations: [
          {
            op: "update",
            record_id: b.id,
            expected_updated_at: bBefore.updated_at,
            values: [
              scalar("released_on", today),
              scalar("revision_state", "released"),
            ],
            relationships: [replace("current_release_of", doc.id)],
          },
          {
            op: "update",
            record_id: a.id,
            expected_updated_at: (await get(a.id)).updated_at,
            values: [scalar("revision_state", "superseded")],
            relationships: [replace("current_release_of", [])],
          },
        ],
      },
      409,
      "unique_key_conflict",
      reviewer,
    );
    assert.equal(wrongOrder.error.details.operation_index, 0);
    assert.equal((await facts(a.id)).revision_state, "released");
    assert.equal((await get(b.id)).updated_at, bBefore.updated_at);
    await supersedeAndRelease(a, b, doc);
    assert.equal((await facts(a.id)).revision_state, "superseded");
    assert.equal((await facts(b.id)).revision_state, "released");
    await update(a.id, { title: "Changed" }, 409, "record_locked");
    await update(
      a.id,
      { revision_state: "released" },
      422,
      "attribute_value_schema_mismatch",
      reviewer,
    );
  });

  await test("change requests need independent decisions and a released implementation", async () => {
    const doc = await document();
    const a = await revision(doc, "A", {}, false);
    const cr = await changeRequest(doc, [a.id]);
    const other = await document();
    await rejects(
      changeRequest(doc, [(await revision(other, "A", {}, false)).id]),
      "record_check_failed",
    );
    await rejects(
      changeRequest(doc, [], { requested_on: tomorrow }),
      "record_check_failed",
    );
    await update(
      cr.id,
      { cr_state: "accepted" },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(cr.id, { cr_state: "under_review" }, 200, undefined, editor);
    await update(
      cr.id,
      { cr_state: "accepted" },
      422,
      "transition_conditions_unmet",
      reviewer,
    );
    await update(
      cr.id,
      { decision_notes: "Sample", cr_state: "accepted" },
      403,
      "status_transition_forbidden",
      editor,
    );
    const token = await api(
      "/personal-access-tokens",
      "POST",
      {
        label: "Document control self decision",
        permissions: ["records.read", "records.write", "records.publish"],
      },
      201,
    );
    try {
      const selfDecider = await changeRequest(doc);
      await update(selfDecider.id, { cr_state: "under_review" });
      await update(
        selfDecider.id,
        { decision_notes: "Sample", cr_state: "accepted" },
        403,
        "status_separation_of_duties",
        { authorization: `Bearer ${token.secret}` },
      );
    } finally {
      await api(
        `/personal-access-tokens/${token.id ?? token.token.id}`,
        "DELETE",
        undefined,
        204,
      );
    }
    await update(
      cr.id,
      { decision_notes: "Sample acceptance", cr_state: "accepted" },
      200,
      undefined,
      reviewer,
    );
    await update(cr.id, { rationale: "Changed" }, 409, "record_locked");
    await update(
      cr.id,
      { cr_state: "implemented" },
      422,
      "transition_conditions_unmet",
      reviewer,
    );
    const b = await approved(doc, "B", { change_request: cr.id });
    await release(b, doc);
    await update(cr.id, { cr_state: "implemented" }, 200, undefined, reviewer);
    await update(cr.id, { decision_notes: "Changed" }, 409, "record_locked");
    const rejected = await changeRequest(doc);
    await update(rejected.id, { cr_state: "under_review" });
    await update(
      rejected.id,
      { decision_notes: "Sample duplicate request", cr_state: "rejected" },
      200,
      undefined,
      reviewer,
    );
    await update(
      rejected.id,
      { cr_state: "accepted" },
      422,
      "attribute_value_schema_mismatch",
      reviewer,
    );
  });

  await test("transmittals send exactly one Released revision and lock the sent record", async () => {
    const doc = await document();
    const a = await approved(doc, "A");
    const early = await transmittal(a);
    await update(
      early.id,
      { sent_on: today, transmittal_state: "sent" },
      422,
      "transition_conditions_unmet",
    );
    await release(a, doc);
    await update(
      early.id,
      { sent_on: tomorrow, transmittal_state: "sent" },
      422,
      "transition_conditions_unmet",
    );
    await update(
      early.id,
      { sent_on: today, transmittal_state: "sent" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(early.id, { sent_on: today, transmittal_state: "sent" });
    await update(early.id, { recipient: "Changed" }, 409, "record_locked");
    await update(early.id, {}, 409, "record_locked", auth, true, [
      replace("revision", (await approved(doc, "B", { predecessor: a.id })).id),
    ]);
    const cancelled = await transmittal(a);
    await update(
      cancelled.id,
      { transmittal_state: "cancelled" },
      422,
      "transition_conditions_unmet",
      editor,
    );
    await update(
      cancelled.id,
      {
        cancellation_reason: "Sample duplicate",
        transmittal_state: "cancelled",
      },
      200,
      undefined,
      editor,
    );
    await update(
      cancelled.id,
      { transmittal_state: "sent" },
      422,
      "attribute_value_schema_mismatch",
    );
    await rejects(
      create("transmittal", {
        transmittal_number: unique("TR-T"),
        purpose: "for_construction",
        recipient: "Sample",
      }),
      "record_schema_mismatch",
    );
  });

  await test("status changes require optimistic preconditions; stale decisions are rejected atomically", async () => {
    const doc = await document();
    const rev = await revision(doc, "A");
    await update(
      rev.id,
      { revision_state: "in_review" },
      428,
      "status_precondition_required",
      auth,
      false,
    );
    const before = await get(rev.id);
    await update(rev.id, { title: "Sample stale-making edit" });
    await api(
      `/v1/records/${rev.id}`,
      "PUT",
      {
        expected_updated_at: before.updated_at,
        values: [scalar("revision_state", "in_review")],
      },
      409,
      "stale_record",
    );
    assert.equal((await facts(rev.id)).revision_state, "draft");
  });

  await test("the full document-control scenario releases A, changes to B and transmits exactly B", async () => {
    const doc = await document();
    const a = await approved(doc, "A");
    await release(a, doc);
    const cr = await acceptedChange(doc, [a.id]);
    const b = await approved(doc, "B", {
      predecessor: a.id,
      change_request: cr.id,
    });
    await supersedeAndRelease(a, b, doc);
    await update(cr.id, { cr_state: "implemented" }, 200, undefined, reviewer);
    const t = await transmittal(b);
    await update(t.id, { sent_on: today, transmittal_state: "sent" });
    const history = await search("document-revision", {
      relationship_filters: [
        { field: "document", selected_target_ids: [doc.id] },
      ],
    });
    assert.deepEqual(
      history.items.map((e) => e.id).sort(),
      [a.id, b.id].sort(),
    );
    const successors = await search("document-revision", {
      relationship_filters: [
        { field: "predecessor", selected_target_ids: [a.id] },
      ],
    });
    assert.deepEqual(
      successors.items.map((e) => e.id),
      [b.id],
    );
    const sent = await search("transmittal", {
      relationship_filters: [
        { field: "revision", selected_target_ids: [b.id] },
      ],
    });
    assert.deepEqual(
      sent.items.map((e) => e.id),
      [t.id],
    );
  });

  await test("queues find pending, unassigned and caller-assigned reviews", async () => {
    const doc = await document();
    const rev = await revision(doc, "A");
    await submit(rev);
    const unassigned = await review(rev),
      mine = await review(rev, "technical_review");
    await update(mine.id, { reviewer: me });
    const missing = await search("approval", {
      filters: [
        { field: "reviewer", operator: "is_set", value: false },
        { field: "decision", operator: "eq", value: "pending" },
      ],
    });
    assert.ok(missing.items.some((e) => e.id === unassigned.id));
    assert.ok(!missing.items.some((e) => e.id === mine.id));
    const current = await search("approval", {
      filters: [
        { field: "reviewer", operator: "eq", value: "@me" },
        { field: "decision", operator: "eq", value: "pending" },
      ],
    });
    assert.ok(current.items.some((e) => e.id === mine.id));
    assert.ok(
      !(
        await search(
          "approval",
          {
            filters: [{ field: "reviewer", operator: "eq", value: "@me" }],
          },
          reviewer,
        )
      ).items.some((e) => e.id === mine.id),
    );
    for (const key of ["unassigned-reviews", "my-reviews"]) {
      const saved = await api(
        `/saved-views/${mapping(`saved-searches/${key}`).target_id}`,
      );
      assert.equal(saved.state.blueprint, code("approval"));
    }
  });

  await test("warning rules report superseded transmissions, orphaned reviews and unimplemented changes", async () => {
    const doc = await document();
    const a = await approved(doc, "A");
    await release(a, doc);
    const t = await transmittal(a);
    await update(t.id, { sent_on: today, transmittal_state: "sent" });
    const b = await approved(doc, "B", { predecessor: a.id });
    await supersedeAndRelease(a, b, doc);
    await finding("superseded-transmittals", t.id);
    assert.equal((await facts(t.id)).transmittal_state, "sent");
    const draft = await revision(doc, "C");
    const orphan = await review(draft);
    await finding("orphaned-reviews", orphan.id);
    const cr = await acceptedChange(doc);
    await finding("accepted-changes", cr.id);
    const draftT = await transmittal(draft);
    await finding("unreleased-drafts", draftT.id);
  });
} finally {
  if (editorToken)
    await api(
      `/personal-access-tokens/${editorToken.id ?? editorToken.token.id}`,
      "DELETE",
      undefined,
      204,
    );
}
finish();
