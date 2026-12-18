// Shared fictional collections fixture builders for the disposable-host suites.
export function fixtures({ code, mapping, api, get, update, create, until }) {
  const facts = async (record) =>
    (await get(record)).projections.preview.default;
  const suffix = Date.now().toString(36);
  let serial = 0;
  const unique = (prefix) => `${prefix}-${suffix}-${++serial}`;
  const today = new Date().toISOString().slice(0, 10);
  const day = (offset) =>
    new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  const party = (name = "Sample test party", party_type = "institution") =>
    create("party", { name: unique(name), party_type });
  const location = (location_kind = "storage") =>
    create("collection-location", {
      location_code: unique("LOC-T"),
      name: "Sample test location",
      location_kind,
    });
  async function accession(source, responsible, record = false) {
    const a = await create(
      "accession",
      {
        accession_number: unique("ACC-T"),
        acquisition_method: "gift",
        acquisition_date: "2026-09-01",
        legal_basis: "Sample deed of gift",
        evidence: "Sample signed deed reference",
      },
      { source: source.id, responsible: responsible.id },
    );
    if (record) await update(a.id, { accession_state: "recorded" });
    return a;
  }
  const object = (links = {}, fields = {}) =>
    create(
      "collection-object",
      {
        object_number: unique("OBJ-T"),
        title: "Sample test object",
        custody: "owned",
        ...fields,
      },
      links,
    );
  // A museum with two parties, two locations and one owned, located object.
  async function world() {
    const museum = await party("Sample test museum team", "team"),
      borrower = await party("Sample test borrower"),
      store = await location(),
      gallery = await location("external");
    const item = await object({ current_location: store.id });
    return { museum, borrower, store, gallery, item };
  }
  const exhibition = (w, fields = {}, objects = [w.item.id]) =>
    create(
      "exhibition",
      {
        exhibition_code: unique("EXH-T"),
        title: "Sample test exhibition",
        start_date: day(10),
        end_date: day(40),
        ...fields,
      },
      { venue: w.gallery.id, organizer: w.borrower.id, objects },
    );
  const loan = (w, fields = {}, links = {}) =>
    create(
      "loan",
      {
        loan_number: unique("LN-T"),
        direction: "outgoing",
        expected_start: day(5),
        expected_end: day(50),
        ...fields,
      },
      {
        objects: [w.item.id],
        lender: w.museum.id,
        borrower: w.borrower.id,
        responsible: w.museum.id,
        destination: w.gallery.id,
        ...links,
      },
    );
  async function report(w, links = {}, complete = true, assessed = today) {
    const r = await create(
      "condition-report",
      { report_number: unique("CND-T"), condition_grade: "good" },
      { object: w.item.id, location: w.store.id, ...links },
    );
    if (complete)
      await update(
        r.id,
        {
          assessed_on: assessed,
          findings: "Sample stable condition",
          report_state: "completed",
        },
        200,
        undefined,
        undefined,
        true,
        [
          {
            attribute_code: "assessor",
            context_id: null,
            target_record_ids: [w.museum.id],
          },
        ],
      );
    return r;
  }
  const movement = (w, from, to, links = {}, reason = "storage") =>
    create(
      "movement",
      { reason },
      {
        object: w.item.id,
        origin: from.id,
        destination: to.id,
        responsible: w.museum.id,
        ...links,
      },
    );
  const completeMovement = (m) =>
    update(m.id, {
      moved_at: new Date(Date.now() - 60000).toISOString(),
      receipt_evidence: "Sample receipt signed by courier",
      movement_state: "completed",
    });
  // Completes a movement and records the object's new location atomically.
  async function moveAtomically(w, m, to, expected = 200, error) {
    const mv = await get(m.id),
      obj = await get(w.item.id);
    return api(
      "/v1/records/batch",
      "POST",
      {
        operations: [
          {
            op: "update",
            record_id: mv.id,
            expected_updated_at: mv.updated_at,
            values: [
              {
                kind: "scalar",
                attribute_code: "moved_at",
                context_id: null,
                value: new Date(Date.now() - 60000).toISOString(),
              },
              {
                kind: "scalar",
                attribute_code: "receipt_evidence",
                context_id: null,
                value: "Sample receipt signed by courier",
              },
              {
                kind: "scalar",
                attribute_code: "movement_state",
                context_id: null,
                value: "completed",
              },
            ],
          },
          {
            op: "update",
            record_id: obj.id,
            expected_updated_at: obj.updated_at,
            relationships: [
              {
                attribute_code: "current_location",
                context_id: null,
                target_record_ids: [to.id],
              },
            ],
          },
        ],
      },
      expected,
      error,
    );
  }
  const finding = async (rule, record, state = "open") => {
    const ruleId = mapping(`rules/${rule}`).target_id;
    await api(
      `/rules/${ruleId}/run-now`,
      "POST",
      {
        dry_run: false,
        record_id: record,
        idempotency_key: `museum-${rule}-${record}-${Date.now()}`,
      },
      202,
    );
    return until(
      `${rule} ${state}`,
      () => api(`/rule-findings?record_id=${record}`),
      (v) => v.some((f) => f.rule_id === ruleId && f.state === state),
    );
  };
  const search = (blueprint, body, credential) =>
    api(
      "/v1/records/search",
      "POST",
      { blueprint: { code: code(blueprint) }, page: { size: 100 }, ...body },
      200,
      undefined,
      credential,
    );
  return {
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
  };
}
