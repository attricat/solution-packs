import { readFile, mkdir, open, link, unlink } from "node:fs/promises";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import Ajv from "ajv";
import {
  POLICY_VERSION,
  EXPORT_VERSION,
  PRODUCT_REQUIRED,
  VARIANT_REQUIRED,
  LIMITS,
  normalizeIdentity,
  present,
} from "./policy.mjs";
const ajv = new Ajv({
  strict: true,
  strictTypes: false,
  strictRequired: false,
  allErrors: true,
});
export const exportSchema = JSON.parse(
  await readFile(
    new URL("../../schemas/pim-export-v1.schema.json", import.meta.url),
    "utf8",
  ),
);
export const runtimeSchema = JSON.parse(
  await readFile(
    new URL("../../schemas/pim-runtime-v1.schema.json", import.meta.url),
    "utf8",
  ),
);
export const validateExport = ajv.compile(exportSchema),
  validateRuntime = ajv.compile(runtimeSchema);
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const canonical = (value) =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort(order)
            .map((k) => [k, v[k]]),
        )
      : v,
  );
const fingerprint = (form) =>
  canonical({
    id: form.record.id,
    blueprint_id: form.record.blueprint_id,
    blueprint_version: form.record.blueprint_version,
    updated_at: form.record.updated_at,
    values: [...form.values].sort((a, b) => order(canonical(a), canonical(b))),
    definition: form.blueprint,
  });
export class PimError extends Error {
  constructor(code, message, attribute) {
    super(message);
    this.code = code;
    this.attribute = attribute;
  }
}
const fail = (code, message, attribute) => {
  throw new PimError(code, message, attribute);
};
function runtime(config) {
  if (!validateRuntime(config))
    fail(
      "configuration_invalid",
      "Runtime mapping does not match pim-runtime-v1.schema.json",
    );
  if (
    new Set(config.channels.map((c) => c.context_code)).size !==
    config.channels.length
  )
    fail("configuration_invalid", "Context mappings must be unique");
  if (new Set(Object.values(config.blueprints).map((b) => b.id)).size !== 7)
    fail(
      "configuration_invalid",
      "Each blueprint role must map to a distinct family",
    );
}
export async function credentials(env = process.env) {
  if (env.ATTRICAT_TOKEN)
    return { authorization: `Bearer ${env.ATTRICAT_TOKEN}` };
  if (!env.ATTRICAT_SESSION_FILE)
    fail("credentials_missing", "Set ATTRICAT_TOKEN or ATTRICAT_SESSION_FILE");
  const value = JSON.parse(await readFile(env.ATTRICAT_SESSION_FILE, "utf8"));
  if (
    typeof value.session !== "string" ||
    !value.session ||
    typeof value.csrf !== "string" ||
    !value.csrf
  )
    fail("credentials_invalid", "Session file needs session and csrf strings");
  return {
    cookie: `attricat_session=${value.session}; attricat_csrf=${value.csrf}`,
    "x-attricat-csrf": value.csrf,
  };
}
export function httpClient(
  server,
  auth,
  { fetchImpl = fetch, timeout = 15000 } = {},
) {
  let base;
  try {
    base = new URL(server);
  } catch {
    fail(
      "server_invalid",
      "ATTRICAT_SERVER must be an explicit trusted API URL",
    );
  }
  if (
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    base.pathname !== "/" ||
    !(
      base.protocol === "https:" ||
      (base.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname))
    )
  )
    fail(
      "server_invalid",
      "Use HTTPS, or HTTP on loopback only; do not embed credentials or paths",
    );
  async function request(route, body) {
    let response;
    try {
      response = await fetchImpl(new URL(route, base), {
        method: body ? "POST" : "GET",
        redirect: "error",
        signal: AbortSignal.timeout(timeout),
        headers: { ...auth, "content-type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    } catch {
      fail("api_unavailable", "Authorized API request failed or timed out");
    }
    if (!response.ok)
      fail(
        `api_${response.status}`,
        `Authorized API request failed (HTTP ${response.status})`,
      );
    if (!response.body)
      fail("api_response_invalid", "API returned an empty body");
    const chunks = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 8 * 1024 * 1024)
        fail("api_response_limit", "API response exceeds the companion limit");
      chunks.push(chunk);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      fail("api_response_invalid", "API returned invalid JSON");
    }
  }
  // No write path exists. POST is used only for the ordinary read-only search API.
  return {
    get: (route) => request(route),
    search: (body) => request("/v1/records/search", body),
  };
}

export async function evaluate({
  client,
  config,
  contextCode,
  productIds,
  pageSize = LIMITS.pageSize,
}) {
  runtime(config);
  const mapping = config.channels.find((c) => c.context_code === contextCode);
  if (!mapping)
    fail("configuration_invalid", "Select a configured publication context");
  if (
    !Array.isArray(productIds) ||
    !productIds.length ||
    productIds.length > LIMITS.products ||
    productIds.some((id) => !uuid.test(id)) ||
    new Set(productIds).size !== productIds.length
  )
    fail(
      "selection_invalid",
      "Select 1–100 distinct Product Information UUIDs",
    );
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > LIMITS.pageSize)
    fail("configuration_invalid", "Page size must be between 1 and 100");
  const ids = [...productIds].sort(order),
    findings = [],
    forms = new Map(),
    memberships = new Map(),
    products = [];
  const recordIds = new WeakMap();
  const report = {
    schema_version: "attricat.pim.readiness.v1",
    policy_version: POLICY_VERSION,
    context_code: contextCode,
    product_ids: ids,
    ready: false,
    findings,
  };
  const finding = (code, message, record_id, attribute) =>
    findings.push({
      code,
      rule: `pim/${code}${attribute ? `/${attribute}` : ""}`,
      message,
      context_code: contextCode,
      blocking: true,
      record_id: record_id ?? null,
      attribute: attribute ?? null,
    });
  const capture = (error, id) => {
    if (!(error instanceof PimError)) throw error;
    finding(error.code, error.message, id, error.attribute);
  };
  let contexts, selected, defaultContext, channel, market;
  async function form(id, role) {
    if (!uuid.test(id))
      fail("source_invalid", "Dependency identity is malformed");
    if (!forms.has(id)) {
      if (forms.size >= 5000)
        fail("graph_limit", "Selected graph exceeds 5000 records");
      const f = await client.get(`/v1/records/${id}`);
      if (
        !f?.record ||
        !f?.blueprint?.blueprint ||
        !Array.isArray(f.values) ||
        !Array.isArray(f.blueprint.attributes) ||
        f.record.id !== id
      )
        fail("source_invalid", "Record form is malformed");
      forms.set(id, f);
    }
    const f = forms.get(id),
      expected = config.blueprints[role],
      actual = f.blueprint.blueprint;
    if (
      f.record.blueprint_id !== expected.id ||
      f.record.blueprint_version !== expected.version ||
      actual.id !== expected.id ||
      actual.code !== expected.code ||
      actual.version !== expected.version
    )
      fail(
        "blueprint_mismatch",
        "Dependency does not match its configured blueprint family and revision",
      );
    return f;
  }
  function value(f, code, kind = "scalar", localized = false) {
    const attr = f.blueprint.attributes.find((a) => a.code === code);
    if (
      !attr ||
      attr.value_type !==
        (kind === "relationship"
          ? "relationship"
          : code === "capacity_ml"
            ? "integer"
            : "string")
    )
      fail(
        "field_contract",
        "Source field type differs from this policy",
        code,
      );
    if (
      localized &&
      (attr.context_fallback !== "none" || attr.context_editable !== "all")
    )
      fail(
        "field_contract",
        "Localized content must be direct and independently editable",
        code,
      );
    if (!localized && attr.context_editable !== "default")
      fail("field_contract", "Structural fields must be Default-only", code);
    const all = f.values.filter((v) => v.attribute_code === code),
      isDefault = (v) =>
        v.context_id === null || v.context_id === defaultContext.id;
    if (!localized && all.some((v) => !isDefault(v)))
      fail(
        "global_context_override",
        "Unexpected contextual override on a global field",
        code,
      );
    const own = all.filter((v) =>
      localized ? v.context_id === selected.id : isDefault(v),
    );
    if (own.some((v) => v.kind !== kind))
      fail("source_invalid", "Source field value kind is inconsistent", code);
    if (kind === "relationship") {
      if (own.length !== 1)
        fail(
          "relationship_cardinality",
          "Expected exactly one readable dependency",
          code,
        );
      return own[0].target_record_id;
    }
    if (own.length > 1)
      fail("source_invalid", "Ambiguous scalar field values", code);
    return own[0]?.value;
  }
  function scalar(f, code, needed = true, localized = false) {
    const v = value(f, code, "scalar", localized);
    if (needed && !present(v))
      finding(
        "required",
        `Required ${localized ? "localized " : ""}field is missing`,
        f.record.id,
        code,
      );
    return v;
  }
  async function linked(f, field, role) {
    try {
      return await form(value(f, field, "relationship"), role);
    } catch (error) {
      if (error instanceof PimError && !error.attribute)
        error.attribute = field;
      throw error;
    }
  }
  function reference(f, code) {
    return { code: scalar(f, code), name: scalar(f, "name") };
  }
  async function variantIds(id) {
    const found = [],
      seenIds = new Set(),
      cursors = new Set();
    let cursor;
    do {
      const page = await client.search({
        blueprint: { code: config.blueprints.variant.code },
        relationship_filters: [{ field: "product", selected_target_ids: [id] }],
        page: { size: pageSize, ...(cursor ? { cursor } : {}) },
      });
      if (
        !Array.isArray(page.items) ||
        !(page.next_cursor === null || typeof page.next_cursor === "string")
      )
        fail("search_invalid", "Search returned invalid pagination");
      for (const item of page.items) {
        if (!uuid.test(item.id) || seenIds.has(item.id))
          fail(
            "search_unstable",
            "Search repeated or returned an invalid identity",
          );
        seenIds.add(item.id);
        found.push(item.id);
      }
      if (found.length > LIMITS.variantsPerProduct)
        fail("variant_limit", "A product exceeds 1000 variants");
      cursor = page.next_cursor;
      if (cursor) {
        if (cursors.has(cursor) || !page.items.length)
          fail("search_unstable", "Search cursor failed to advance");
        cursors.add(cursor);
      }
    } while (cursor);
    return found.sort(order);
  }
  try {
    contexts = await client.get("/contexts");
    if (!Array.isArray(contexts))
      fail("contexts_invalid", "Context list is invalid");
    selected = contexts.find((c) => c.code === contextCode);
    defaultContext = contexts.find((c) => c.code === "default");
    if (!selected || !defaultContext || selected.id === defaultContext.id)
      fail(
        "context_unavailable",
        "Selected non-default and Default contexts must be readable",
      );
    channel = await form(mapping.channel_id, "channel");
    market = await form(mapping.market_id, "market");
    if (
      scalar(channel, "readiness_profile") !== "pim-standard-v1" ||
      scalar(channel, "export_profile") !== "pim-json-v1"
    )
      fail(
        "profile_unsupported",
        "Channel policy or export profile is unsupported",
      );
    if (
      selected.data?.channel_code !== scalar(channel, "channel_code") ||
      selected.data?.market_code !== scalar(market, "market_code") ||
      selected.data?.locale !== scalar(market, "locale")
    )
      fail(
        "context_mapping_mismatch",
        "Context metadata and selected business channel/market disagree",
      );
    // Search authorization currently requires workspace-wide records.read.
    // A narrowly scoped caller fails closed, rather than silently omitting rows.
    for (const id of ids) {
      try {
        const info = await form(id, "product_information");
        const profile = scalar(info, "attribute_profile");
        if (!Object.hasOwn(VARIANT_REQUIRED, profile))
          fail(
            "profile_unsupported",
            "Product category profile is unsupported",
            "attribute_profile",
          );
        if (scalar(info, "editorial_state") !== "reviewed")
          finding(
            "editorial_review",
            "Product must be editorially reviewed",
            id,
            "editorial_state",
          );
        const master = await linked(info, "master_product", "product"),
          brand = await linked(info, "brand", "brand"),
          category = await linked(info, "category", "category");
        if (scalar(category, "attribute_profile") !== profile)
          finding(
            "category_profile",
            "Product and category profiles disagree",
            id,
            "category",
          );
        const p = {
          code: scalar(master, "product_code"),
          name: scalar(master, "name"),
          title: scalar(info, PRODUCT_REQUIRED[0], true, true),
          description_markdown: scalar(info, PRODUCT_REQUIRED[1], true, true),
          brand: reference(brand, "brand_code"),
          category: reference(category, "category_code"),
          profile,
          variants: [],
        };
        recordIds.set(p, id);
        const children = await variantIds(id);
        memberships.set(id, children);
        if (!children.length)
          finding(
            "variants_required",
            "Product must have at least one variant",
            id,
            "product",
          );
        for (const child of children) {
          try {
            const v = await form(child, "variant");
            if (value(v, "product", "relationship") !== id)
              fail(
                "relationship_changed",
                "Variant parent changed during enumeration",
                "product",
              );
            if (scalar(v, "attribute_profile") !== profile)
              finding(
                "variant_profile",
                "Variant and parent profiles disagree",
                child,
                "attribute_profile",
              );
            const item = {
              sku: scalar(v, "sku"),
              color_name: scalar(v, "color_name", true, true),
            };
            recordIds.set(item, child);
            const hex = scalar(v, "color_hex", false);
            if (present(hex)) item.color_hex = hex;
            for (const field of VARIANT_REQUIRED[profile].filter(
              (f) => f !== "color_name",
            )) {
              const x = scalar(v, field);
              if (field === "capacity_ml")
                item.capacity = { value: x, unit: "mL" };
              else item[field] = x;
            }
            const forbidden = profile === "apparel" ? "capacity_ml" : "size";
            if (present(scalar(v, forbidden, false)))
              finding(
                "profile_field",
                "A field from a different category profile is present",
                child,
                forbidden,
              );
            p.variants.push(item);
          } catch (error) {
            capture(error, child);
          }
        }
        p.variants.sort((a, b) =>
          order(normalizeIdentity(a.sku), normalizeIdentity(b.sku)),
        );
        products.push(p);
      } catch (error) {
        capture(error, id);
      }
    }
    const codes = new Set(),
      skus = new Set();
    for (const p of products) {
      const key = normalizeIdentity(p.code);
      if (codes.has(key))
        finding(
          "duplicate_product",
          "Selected product identities are not unique",
          recordIds.get(p),
          "master_product",
        );
      codes.add(key);
      for (const v of p.variants) {
        const sku = normalizeIdentity(v.sku);
        if (skus.has(sku))
          finding(
            "duplicate_sku",
            "Selected SKU identities are not unique",
            recordIds.get(v),
            "sku",
          );
        skus.add(sku);
      }
    }
    products.sort((a, b) =>
      order(normalizeIdentity(a.code), normalizeIdentity(b.code)),
    );
    const document = {
      schema_version: EXPORT_VERSION,
      policy_version: POLICY_VERSION,
      channel: reference(channel, "channel_code"),
      market: {
        ...reference(market, "market_code"),
        locale: scalar(market, "locale"),
      },
      products,
    };
    if (!findings.length && !validateExport(document))
      for (const error of validateExport.errors)
        finding(
          "export_schema",
          `Export schema: ${error.instancePath || "/"} ${error.message}`,
        );
    if (!findings.length) {
      // Optimistic revalidation is not a transaction or a server snapshot.
      if (canonical(await client.get("/contexts")) !== canonical(contexts))
        fail(
          "concurrent_change",
          "Context configuration changed during the read",
        );
      for (const [id, original] of forms) {
        const fresh = await client.get(`/v1/records/${id}`);
        if (
          !fresh?.record ||
          !fresh?.blueprint ||
          !Array.isArray(fresh.values) ||
          fingerprint(fresh) !== fingerprint(original)
        )
          fail("concurrent_change", "A source record changed during the read");
      }
      for (const [id, original] of memberships)
        if (canonical(await variantIds(id)) !== canonical(original))
          fail(
            "concurrent_change",
            "Variant membership changed during the read",
          );
      report.ready = true;
      return { report, document };
    }
  } catch (error) {
    capture(error);
  }
  findings.sort((a, b) => order(canonical(a), canonical(b)));
  return { report, document: null };
}

export async function writeExport(filename, document) {
  if (!validateExport(document))
    fail("export_schema", "Output does not match the versioned export schema");
  const bytes = JSON.stringify(document, null, 2) + "\n";
  if (!validateExport(JSON.parse(bytes)))
    fail(
      "export_schema",
      "Serialized output does not match the versioned export schema",
    );
  const output = path.resolve(filename),
    directory = path.dirname(output);
  await mkdir(directory, { recursive: true });
  const temporary = path.join(
    directory,
    `.${path.basename(output)}.${randomUUID()}.partial`,
  );
  let handle;
  try {
    handle = await open(temporary, "wx", 0o600);
    await handle.writeFile(bytes, "utf8");
    await handle.sync();
    await handle.close();
    handle = undefined;
    // An exclusive hard link publishes complete bytes atomically on this same
    // filesystem. Existing output (including a symlink) is never overwritten.
    await link(temporary, output);
  } finally {
    if (handle) await handle.close();
    await unlink(temporary).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
  return {
    path: output,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}
