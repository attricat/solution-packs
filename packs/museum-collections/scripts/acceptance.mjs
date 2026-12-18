// Mutates fresh fictional collections fixtures on an explicitly disposable host.
import assert from "node:assert/strict";
import { fixtures } from "./fixtures.mjs";
import { host } from "./host.mjs";
const {
  plan,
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
} = await host("attricat.museum-collections");
console.log(JSON.stringify({ build: (await api("/system/health")).build }));
const {
  facts,
  unique,
  today,
  day,
  party,
  location,
  accession,
  object,
  world,
  exhibition,
  loan,
  report,
  movement,
  completeMovement,
  moveAtomically,
  finding,
  search,
} = fixtures({ code, mapping, api, get, update, create, until });
const rejects = (promise, error) =>
  promise.then(
    () => assert.fail(`expected ${error}`),
    (e) => assert.match(e.message, new RegExp(error)),
  );
let editor, editorToken;

try {
  editorToken = await api(
    "/personal-access-tokens",
    "POST",
    {
      label: "Collections ordinary editor",
      permissions: ["records.read", "records.write"],
    },
    201,
  );
  editor = { authorization: `Bearer ${editorToken.secret}` };

  await test("twelve standalone models install with nineteen initial-state samples", async () => {
    assert.equal(
      plan.actions.filter(
        (a) => a.resource_kind === "blueprint" && a.action === "create",
      ).length,
      12,
    );
    assert.equal(plan.sample_record_count, 19);
    for (const m of plan.mappings.filter(
      (m) => m.resource_kind === "sample_record",
    ))
      assert.equal((await get(m.target_id)).is_sample, true);
    assert.equal((await facts(id("accession"))).accession_state, "draft");
    assert.equal((await facts(id("vase"))).object_state, "registered");
    assert.equal((await facts(id("bowl"))).custody, "borrowed");
    for (const key of ["attribution-workshop", "attribution-potter"])
      assert.equal((await facts(id(key))).assessment, "possible");
    assert.equal((await facts(id("loan"))).loan_state, "draft");
    assert.equal((await facts(id("incoming-loan"))).direction, "incoming");
    assert.equal((await facts(id("report"))).report_state, "draft");
    assert.equal((await facts(id("exhibition"))).exhibition_state, "draft");
  });

  await test("object, accession, location, term, exhibition, loan and report numbers are normalized and race-safe", async () => {
    const w = await world();
    const n = (await facts(w.item.id)).object_number;
    await rejects(
      object({}, { object_number: ` ${n.toLowerCase()} ` }),
      "unique_key_conflict",
    );
    const code = (await facts(w.store.id)).location_code;
    await rejects(
      create("collection-location", {
        location_code: code.toLowerCase(),
        name: "Dup",
        location_kind: "storage",
      }),
      "unique_key_conflict",
    );
    const l = await loan(w);
    await rejects(
      loan(w, {
        loan_number: ` ${(await facts(l.id)).loan_number.toUpperCase()}`,
      }),
      "unique_key_conflict",
    );
    const term = unique("TERM");
    const raced = await Promise.allSettled(
      [term, ` ${term.toLowerCase()} `].map((term_code) =>
        create("classification", { term_code, term: "Sample term" }),
      ),
    );
    assert.equal(raced.filter((r) => r.status === "fulfilled").length, 1);
    assert.match(
      raced.find((r) => r.status === "rejected").reason.message,
      /unique_key_conflict/,
    );
  });

  await test("accessions record legal basis, evidence and parties by a publisher, then lock", async () => {
    const w = await world();
    const bare = await create("accession", {
      accession_number: unique("ACC-T"),
      acquisition_method: "purchase",
    });
    await update(
      bare.id,
      { accession_state: "recorded" },
      422,
      "transition_conditions_unmet",
    );
    const a = await accession(w.museum, w.museum);
    await update(a.id, { acquisition_date: day(2) });
    await update(
      a.id,
      { accession_state: "recorded" },
      422,
      "transition_conditions_unmet",
    );
    await update(a.id, { acquisition_date: "2026-09-01" });
    await update(
      a.id,
      { accession_state: "recorded" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(a.id, { accession_state: "recorded" });
    await update(a.id, { legal_basis: "Changed" }, 409, "record_locked");
    await update(
      a.id,
      { accession_state: "draft" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(a.id, { accession_state: "draft" });
    await update(
      a.id,
      { correction_note: "Sample corrected deed reference" },
      200,
      undefined,
      editor,
    );
    const dropped = await accession(w.museum, w.museum);
    await update(
      dropped.id,
      { accession_state: "cancelled" },
      422,
      "transition_conditions_unmet",
      editor,
    );
    await update(
      dropped.id,
      { correction_note: "Sample duplicate", accession_state: "cancelled" },
      200,
      undefined,
      editor,
    );
    await create(
      "accession",
      {
        accession_number: unique("ACC-T"),
        acquisition_method: "gift",
        accession_state: "recorded",
      },
      {},
      422,
      "attribute_value_schema_mismatch",
    );
  });

  await test("only owned objects with a recorded accession are accessioned; borrowed objects carry none", async () => {
    const w = await world();
    const a = await accession(w.museum, w.museum);
    await update(w.item.id, {}, 200, undefined, undefined, true, [
      replace("accession", a.id),
    ]);
    await update(
      w.item.id,
      { object_state: "accessioned" },
      422,
      "transition_conditions_unmet",
    );
    await update(a.id, { accession_state: "recorded" });
    await update(
      w.item.id,
      { object_state: "accessioned" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(w.item.id, { object_state: "accessioned" });
    await rejects(
      object({ accession: a.id }, { custody: "borrowed" }),
      "record_schema_mismatch",
    );
    const lent = await object({}, { custody: "borrowed" });
    await update(
      lent.id,
      { object_state: "accessioned" },
      422,
      "transition_conditions_unmet",
    );
    await update(
      w.item.id,
      { object_state: "deaccessioned" },
      422,
      "record_schema_mismatch",
    );
    await update(w.item.id, {
      deaccession_reason: "Sample transfer to another museum",
      object_state: "deaccessioned",
    });
    await update(w.item.id, { object_number: "Changed" }, 409, "record_locked");
    await update(
      w.item.id,
      { title: "Sample title after deaccession" },
      200,
      undefined,
      editor,
    );
    await update(
      w.item.id,
      { object_state: "accessioned" },
      422,
      "attribute_value_schema_mismatch",
    );
  });

  await test("competing attributions remain separate; firm or disputed assessments need rationale, date and assessor", async () => {
    const w = await world();
    const c1 = await create("creator", {
      name: "Sample creator A",
      creator_type: "person",
    });
    const c2 = await create("creator", {
      name: "Sample creator B",
      creator_type: "workshop",
    });
    const a1 = await create(
      "attribution",
      { role: "maker" },
      { object: w.item.id, creator: c1.id },
    );
    const a2 = await create(
      "attribution",
      { role: "attributed_to" },
      { object: w.item.id, creator: c2.id },
    );
    await update(
      a1.id,
      { assessment: "established" },
      422,
      "record_schema_mismatch",
      editor,
    );
    await update(
      a1.id,
      {
        assessment: "disputed",
        rationale: "Sample conflicting marks",
        assessed_on: day(1),
      },
      422,
      "record_check_failed",
      editor,
      true,
      [replace("assessor", w.museum.id)],
    );
    await update(
      a1.id,
      {
        assessment: "disputed",
        rationale: "Sample conflicting marks",
        assessed_on: today,
      },
      200,
      undefined,
      editor,
      true,
      [replace("assessor", w.museum.id)],
    );
    await update(a2.id, { assessment: "probable" }, 200, undefined, editor);
    await update(a1.id, { assessment: "possible" }, 200, undefined, editor);
    const both = await search("attribution", {
      relationship_filters: [
        { field: "object", selected_target_ids: [w.item.id] },
      ],
    });
    assert.deepEqual(both.items.map((e) => e.id).sort(), [a1.id, a2.id].sort());
  });

  await test("provenance keeps explicit uncertainty, ordered ranges and distinct parties; verification locks", async () => {
    const w = await world();
    const base = { event_type: "sale", narrative: "Sample sale narrative" };
    await rejects(
      create(
        "provenance-event",
        { ...base, earliest_date: "1900-01-01", latest_date: "1899-12-31" },
        { object: w.item.id },
      ),
      "record_check_failed",
    );
    await rejects(
      create("provenance-event", base, {
        object: w.item.id,
        from_party: w.museum.id,
        to_party: w.museum.id,
      }),
      "record_check_failed",
    );
    const e = await create(
      "provenance-event",
      {
        ...base,
        date_text: "circa 1900",
        earliest_date: "1895-01-01",
        latest_date: "1905-12-31",
      },
      { object: w.item.id, from_party: w.borrower.id, to_party: w.museum.id },
    );
    await update(
      e.id,
      { event_state: "verified" },
      422,
      "transition_conditions_unmet",
    );
    await update(
      e.id,
      {
        evidence: "Sample dealer ledger",
        date_precision: "circa",
        certainty: "probable",
        event_state: "verified",
      },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(e.id, {
      evidence: "Sample dealer ledger",
      date_precision: "circa",
      certainty: "probable",
      event_state: "verified",
    });
    await update(e.id, { narrative: "Changed" }, 409, "record_locked");
    await update(e.id, { event_state: "draft" });
    await update(e.id, { certainty: "documented" }, 200, undefined, editor);
  });

  await test("exhibitions schedule with dates, venue and organizer and cannot open before they start", async () => {
    const w = await world();
    await rejects(
      exhibition(w, { start_date: day(20), end_date: day(10) }),
      "record_check_failed",
    );
    const ex = await exhibition(w);
    await update(
      ex.id,
      { exhibition_state: "open" },
      422,
      "attribute_value_schema_mismatch",
      editor,
    );
    await update(
      ex.id,
      { exhibition_state: "scheduled" },
      200,
      undefined,
      editor,
    );
    await update(
      ex.id,
      { exhibition_state: "open" },
      422,
      "transition_conditions_unmet",
      editor,
    );
    await update(ex.id, { start_date: today });
    await update(ex.id, { exhibition_state: "open" }, 200, undefined, editor);
    await update(ex.id, { exhibition_state: "closed" }, 200, undefined, editor);
    await update(ex.id, { title: "Changed" }, 409, "record_locked");
    const cancelled = await exhibition(w);
    await update(
      cancelled.id,
      { exhibition_state: "cancelled" },
      200,
      undefined,
      editor,
    );
  });

  await test("loans keep ordered periods, distinct parties and an exhibition inside the loan period", async () => {
    const w = await world();
    await rejects(
      loan(w, { expected_start: day(30), expected_end: day(5) }),
      "record_check_failed",
    );
    await rejects(
      loan(w, {}, { borrower: w.museum.id }),
      "record_check_failed",
    );
    const ex = await exhibition(w);
    await rejects(
      loan(w, { expected_start: day(15) }, { exhibition: ex.id }),
      "record_check_failed",
    );
    await rejects(
      create(
        "loan",
        { loan_number: unique("LN-T"), direction: "outgoing" },
        { lender: w.museum.id },
      ),
      "record_schema_mismatch",
    );
    const l = await loan(w, {}, { exhibition: ex.id });
    await update(
      l.id,
      { loan_state: "active" },
      422,
      "attribute_value_schema_mismatch",
    );
    await update(l.id, { loan_state: "scheduled" }, 200, undefined, editor);
    await update(l.id, {}, 409, "record_locked", undefined, true, [
      replace("borrower", (await party()).id),
    ]);
    await update(l.id, { expected_end: day(55) }, 200, undefined, editor);
  });

  await test("condition reports and movements must concern an object in their loan", async () => {
    const w = await world();
    const other = await object({ current_location: w.store.id });
    const l = await loan(w);
    await rejects(
      create(
        "condition-report",
        { report_number: unique("CND-T") },
        { object: other.id, loan: l.id },
      ),
      "record_check_failed",
    );
    await rejects(
      create(
        "movement",
        { reason: "loan_dispatch" },
        {
          object: other.id,
          destination: w.gallery.id,
          origin: w.store.id,
          loan: l.id,
        },
      ),
      "record_check_failed",
    );
    await rejects(movement(w, w.store, w.store), "record_check_failed");
    const r = await report(w, { loan: l.id }, false);
    await update(
      r.id,
      { report_state: "completed" },
      422,
      "transition_conditions_unmet",
      editor,
    );
    await update(
      r.id,
      { assessed_on: day(1), findings: "Sample", report_state: "completed" },
      422,
      "transition_conditions_unmet",
      editor,
      true,
      [replace("assessor", w.museum.id)],
    );
    await update(
      r.id,
      {
        assessed_on: today,
        findings: "Sample stable",
        report_state: "completed",
      },
      200,
      undefined,
      editor,
      true,
      [replace("assessor", w.museum.id)],
    );
    await update(r.id, { findings: "Changed" }, 409, "record_locked");
    await update(
      r.id,
      { report_state: "draft" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(r.id, { report_state: "draft" });
  });

  await test("outgoing activation needs a completed report; closure needs return evidence and finished movements", async () => {
    const w = await world();
    const l = await loan(w);
    await update(l.id, { loan_state: "scheduled" });
    await update(
      l.id,
      { loan_state: "active" },
      422,
      "transition_conditions_unmet",
    );
    await report(w, { loan: l.id });
    await update(
      l.id,
      { loan_state: "active" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(l.id, { loan_state: "active" });
    const out = await movement(
      w,
      w.store,
      w.gallery,
      { loan: l.id },
      "loan_dispatch",
    );
    await update(
      l.id,
      { loan_state: "returned" },
      422,
      "transition_conditions_unmet",
      editor,
    );
    await update(
      l.id,
      { actual_return: day(6), loan_state: "returned" },
      422,
      "transition_conditions_unmet",
      editor,
    );
    await update(
      l.id,
      { actual_return: today, loan_state: "returned" },
      422,
      "record_check_failed",
      editor,
    );
    await update(l.id, { expected_start: day(-1) }, 409, "record_locked");
    const inc = await loan(
      w,
      { direction: "incoming", expected_start: day(-10) },
      { lender: w.borrower.id, borrower: w.museum.id, destination: w.store.id },
    );
    await update(inc.id, { loan_state: "scheduled" });
    await update(inc.id, { loan_state: "active" });
    await update(
      inc.id,
      { actual_return: today, loan_state: "returned" },
      200,
      undefined,
      editor,
    );
    await update(
      inc.id,
      { loan_state: "closed" },
      422,
      "transition_conditions_unmet",
    );
    await report(w, { loan: inc.id });
    await report(w, { loan: inc.id });
    await update(
      inc.id,
      { loan_state: "closed" },
      403,
      "status_transition_forbidden",
      editor,
    );
    await update(inc.id, { loan_state: "closed" });
    await update(inc.id, { notes: "Changed" }, 409, "record_locked");
    await completeMovement(out);
    await update(out.id, { reason: "storage" }, 409, "record_locked");
  });

  await test("a movement and the object's current location commit together or not at all", async () => {
    const w = await world();
    const m = await movement(w, w.store, w.gallery);
    await moveAtomically(w, m, w.gallery);
    assert.equal((await facts(m.id)).movement_state, "completed");
    const located = (await api(`/v1/records/${w.item.id}`)).values.find(
      (v) => v.attribute_code === "current_location",
    );
    assert.equal(
      located.target_record_id ?? located.target_record_ids?.[0],
      w.gallery.id,
    );
    const m2 = await movement(w, w.gallery, w.store);
    const obj = await get(w.item.id),
      mv = await get(m2.id);
    const failed = await api(
      "/v1/records/batch",
      "POST",
      {
        operations: [
          {
            op: "update",
            record_id: obj.id,
            expected_updated_at: obj.updated_at,
            relationships: [replace("current_location", w.store.id)],
          },
          {
            op: "update",
            record_id: mv.id,
            expected_updated_at: mv.updated_at,
            values: [scalar("movement_state", "completed")],
          },
        ],
      },
      422,
      "transition_conditions_unmet",
    );
    assert.equal(failed.error.details.operation_index, 1);
    assert.equal((await get(w.item.id)).updated_at, obj.updated_at);
  });

  await test("status changes require optimistic preconditions; stale decisions are rejected atomically", async () => {
    const w = await world();
    const l = await loan(w);
    await update(
      l.id,
      { loan_state: "scheduled" },
      428,
      "status_precondition_required",
      undefined,
      false,
    );
    const before = await get(l.id);
    await update(l.id, { notes: "Sample stale-making note" });
    await api(
      `/v1/records/${l.id}`,
      "PUT",
      {
        expected_updated_at: before.updated_at,
        values: [scalar("loan_state", "scheduled")],
      },
      409,
      "stale_record",
    );
    assert.equal((await facts(l.id)).loan_state, "draft");
  });

  await test("the full scenario accessions, documents, lends for an exhibition, dispatches and returns an object", async () => {
    const w = await world();
    const a = await accession(w.borrower, w.museum, true);
    await update(w.item.id, {}, 200, undefined, undefined, true, [
      replace("accession", a.id),
    ]);
    await update(w.item.id, { object_state: "accessioned" });
    await create(
      "provenance-event",
      {
        event_type: "gift",
        narrative: "Sample gift",
        date_text: "2026",
        date_precision: "year",
        certainty: "documented",
        evidence: "Sample deed",
      },
      { object: w.item.id, from_party: w.borrower.id, to_party: w.museum.id },
    );
    const ex = await exhibition(w, { start_date: day(-5), end_date: day(20) });
    const l = await loan(
      w,
      { expected_start: day(-6), expected_end: day(25) },
      { exhibition: ex.id },
    );
    await update(l.id, { loan_state: "scheduled" });
    await report(w, { loan: l.id });
    await update(l.id, { loan_state: "active" });
    const out = await movement(
      w,
      w.store,
      w.gallery,
      { loan: l.id },
      "loan_dispatch",
    );
    await moveAtomically(w, out, w.gallery);
    await update(ex.id, { exhibition_state: "scheduled" });
    await update(ex.id, { exhibition_state: "open" });
    await update(ex.id, { exhibition_state: "closed" });
    const back = await movement(
      w,
      w.gallery,
      w.store,
      { loan: l.id },
      "loan_return",
    );
    await moveAtomically(w, back, w.store);
    await report(w, { loan: l.id, location: w.store.id });
    await update(l.id, { actual_return: today, loan_state: "returned" });
    await update(l.id, { loan_state: "closed" });
    const moves = await search("movement", {
      relationship_filters: [{ field: "loan", selected_target_ids: [l.id] }],
    });
    assert.deepEqual(
      moves.items.map((e) => e.id).sort(),
      [out.id, back.id].sort(),
    );
    const reports = await search("condition-report", {
      relationship_filters: [
        { field: "object", selected_target_ids: [w.item.id] },
      ],
    });
    assert.equal(reports.items.length, 2);
  });

  await test("queues and warning findings cover active and overdue loans, accessions, locations and disputes", async () => {
    const w = await world();
    const l = await loan(w, {
      expected_start: day(-20),
      expected_end: day(-2),
    });
    await update(l.id, { loan_state: "scheduled" });
    await report(w, { loan: l.id });
    await update(l.id, { loan_state: "active" });
    await finding("overdue-loans", l.id);
    const active = await search("loan", {
      filters: [{ field: "loan_state", operator: "eq", value: "active" }],
    });
    assert.ok(active.items.some((e) => e.id === l.id));
    await finding("owned-without-accession", w.item.id);
    const lost = await object({}, { custody: "borrowed" });
    await finding("unlocated-objects", lost.id);
    await update(lost.id, {}, 200, undefined, undefined, true, [
      replace("current_location", w.store.id),
    ]);
    await finding("unlocated-objects", lost.id, "resolved");
    const c = await create("creator", {
      name: "Sample disputed creator",
      creator_type: "person",
    });
    const a = await create(
      "attribution",
      {
        role: "maker",
        assessment: "disputed",
        rationale: "Sample",
        assessed_on: today,
      },
      { object: w.item.id, creator: c.id, assessor: w.museum.id },
    );
    await finding("disputed-attributions", a.id);
    for (const key of ["active-loans", "draft-reports", "borrowed-objects"])
      assert.ok(
        (
          await api(
            `/saved-views/${mapping(`saved-searches/${key}`).target_id}`,
          )
        ).state.blueprint,
      );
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
