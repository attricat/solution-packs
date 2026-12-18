// Shared fictional Quality fixture builders for the disposable-host suites.
export function fixtures(
  { code, mapping, api, get, update, create, until },
  me,
) {
  const facts = async (record) =>
    (await get(record)).projections.preview.default;
  const suffix = Date.now().toString(36);
  let serial = 0;
  const unique = (prefix) => `${prefix}-${suffix}-${++serial}`;
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  // One Product Revision/Supplier scope with an Active 9.8-10.2 mm specification.
  async function scope() {
    const product = await create("product", {
      product_code: unique("QMS-T-PROD"),
      name: "Sample test bracket",
    });
    const revision = await create(
      "product_revision",
      { name: "Sample test bracket A", revision_code: "A", currency: "EUR" },
      { product: product.id },
    );
    const supplier = await create("supplier", {
      supplier_code: unique("QMS-T-SUP"),
      name: "Sample test supplier",
    });
    const spec = await specification(revision.id);
    await update(spec.id, { specification_state: "active" });
    return { product, revision, supplier, spec };
  }
  const specFields = (overrides = {}) => ({
    specification_code: unique("QMS-T-WIDTH"),
    revision_label: "A",
    title: "Sample width",
    method: "Caliper across mounting face",
    unit: "mm",
    lower_limit: 9.8,
    upper_limit: 10.2,
    ...overrides,
  });
  const specification = (revision, overrides) =>
    create("specification", specFields(overrides), {
      product_revision: revision,
    });
  async function snapshot(spec) {
    const s = await facts(spec);
    return {
      snapshot_code: s.specification_code,
      snapshot_revision: s.revision_label,
      snapshot_method: s.method,
      snapshot_unit: s.unit,
      snapshot_lower: s.lower_limit,
      snapshot_upper: s.upper_limit,
    };
  }
  async function inspection(s, started = true) {
    const e = await create(
      "inspection",
      {
        inspection_code: unique("QMS-T-INSP"),
        lot_reference: "SAMPLE-LOT-T",
        inspection_date: "2026-10-01",
      },
      {
        product_revision: s.revision.id,
        supplier: s.supplier.id,
        specification: s.spec.id,
      },
    );
    if (started)
      await update(e.id, { inspector: me, inspection_state: "in_progress" });
    return e;
  }
  async function result(s, insp, fields = {}, record = true) {
    const e = await create(
      "test-result",
      {
        result_code: unique("QMS-T-RES"),
        measurement: 10.6,
        outcome: "fail",
        ...fields,
      },
      { inspection: insp.id, specification: s.spec.id },
    );
    if (record)
      await update(e.id, {
        ...(await snapshot(s.spec.id)),
        evidence: "Sample caliper reading",
        result_state: "recorded",
      });
    return e;
  }
  const nonconformance = (s, insp, failed = []) =>
    create(
      "nonconformance",
      {
        nc_code: unique("QMS-T-NC"),
        severity: "major",
        description: "Sample width outside specification",
      },
      {
        inspection: insp.id,
        product_revision: s.revision.id,
        supplier: s.supplier.id,
        ...(failed.length ? { failed_results: failed } : {}),
      },
    );
  const action = (nc, fields = {}) =>
    create(
      "corrective-action",
      {
        action_code: unique("QMS-T-ACT"),
        title: "Sample tooling adjustment",
        opened_on: "2026-10-01",
        due_date: "2026-10-15",
        ...fields,
      },
      { nonconformance: nc.id },
    );
  const closure = {
    responsible: me,
    reviewer: me,
    root_cause: "Sample worn fixture",
    action_taken: "Sample fixture replaced",
    closure_evidence: "Sample re-measurement within limits",
  };
  async function closeAction(a) {
    await update(a.id, { responsible: me, action_state: "in_progress" });
    await update(a.id, { ...closure, action_state: "ready_for_review" });
    await update(a.id, { closed_on: today, action_state: "closed" });
  }
  const finding = async (rule, record, state = "open") => {
    const ruleId = mapping(`rules/${rule}`).target_id;
    await api(
      `/rules/${ruleId}/run-now`,
      "POST",
      {
        dry_run: false,
        record_id: record,
        idempotency_key: `quality-${rule}-${record}-${Date.now()}`,
      },
      202,
    );
    return until(
      `${rule} ${state}`,
      () => api(`/rule-findings?record_id=${record}`),
      (v) => v.some((f) => f.rule_id === ruleId && f.state === state),
    );
  };
  const search = (blueprint, body) =>
    api("/v1/records/search", "POST", {
      blueprint: { code: code(blueprint) },
      page: { size: 100 },
      ...body,
    });
  return {
    facts,
    unique,
    today,
    tomorrow,
    scope,
    specFields,
    specification,
    snapshot,
    inspection,
    result,
    nonconformance,
    action,
    closure,
    closeAction,
    finding,
    search,
  };
}
