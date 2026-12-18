// Shared fictional catalog fixture builders for the disposable-host suites.
export function fixtures({ code, mapping, api, get, create, until }) {
  const facts = async (record) =>
    (await get(record)).projections.preview.default;
  const suffix = Date.now().toString(36);
  let serial = 0;
  const unique = (prefix) => `${prefix}-${suffix}-${++serial}`;
  const today = new Date().toISOString().slice(0, 10);
  const day = (offset) =>
    new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  const team = () =>
    create("owning-team", {
      name: unique("Sample test team"),
      team_status: "active",
    });
  const license = () =>
    create("license", {
      name: "Sample test license",
      identifier: unique("LIC-T"),
      category: "permissive",
    });
  const catalog = (blueprint, fields = {}, links = {}) =>
    create(
      blueprint,
      {
        name: `Sample test ${blueprint}`,
        catalog_id: unique("CAT-T"),
        ownership_status: "unassigned",
        ...(blueprint === "api"
          ? { protocol: "rest" }
          : { license_review: "unknown" }),
        ...fields,
      },
      links,
    );
  const application = (fields, links) =>
    catalog("software-application", fields, links);
  const service = (fields, links) => catalog("software-service", fields, links);
  const apiRecord = (fields, links) => catalog("api", fields, links);
  const dependency = (source, target, fields = {}) =>
    create(
      "dependency",
      {
        name: unique("Sample dependency"),
        dependency_type: "calls",
        environment: "production",
        verification: "unverified",
        ...fields,
      },
      { source: source.id, target: target.id },
    );
  const finding = async (rule, record, state = "open") => {
    const ruleId = mapping(`rules/${rule}`).target_id;
    await api(
      `/rules/${ruleId}/run-now`,
      "POST",
      {
        dry_run: false,
        record_id: record,
        idempotency_key: `catalog-${rule}-${record}-${Date.now()}`,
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
  const incoming = (record, source, field) =>
    api(`/v1/records/${record}/incoming-relationships`, "POST", {
      relationships: [{ source_blueprint: code(source), field }],
      page: { size: 100 },
    });
  return {
    facts,
    unique,
    today,
    day,
    team,
    license,
    application,
    service,
    apiRecord,
    dependency,
    finding,
    search,
    incoming,
  };
}
