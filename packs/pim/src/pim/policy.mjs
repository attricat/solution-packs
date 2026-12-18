// Pack-owned policy. Native rule declarations are regression-checked against it.
export const POLICY_VERSION = "0.1.0";
export const EXPORT_VERSION = "attricat.pim.export.v1";
export const PRODUCT_REQUIRED = ["title", "description"];
export const VARIANT_REQUIRED = {
  apparel: ["color_name", "size"],
  drinkware: ["color_name", "capacity_ml"],
};
export const LIMITS = {
  products: 100,
  variantsPerProduct: 1000,
  pageSize: 100,
};
const required = (attribute_code) => ({ type: "required", attribute_code });
const compare = (attribute_code, op, value) => ({
  type: "compare",
  attribute_code,
  op,
  value,
});
const all = (...predicates) => ({ type: "all_of", predicates });
const any = (...predicates) => ({ type: "any_of", predicates });
const linked = (relationship_code, predicate) => ({
  type: "linked",
  relationship_code,
  predicate,
});
const incoming = (predicate, min, max) => ({
  type: "referenced_by",
  blueprint_code: "variant",
  relationship_code: "product",
  ...(predicate ? { predicate } : {}),
  ...(min !== undefined ? { min } : {}),
  ...(max !== undefined ? { max } : {}),
});
// Missing operands make comparisons hold. The nonempty reserved marker is
// forbidden by color_name's schema and outside the size enum; capacity is
// positive, so zero is also impossible. These comparisons match only absence.
// An empty-string constant would itself be missing and match EVERY record.
export const MISSING_TEXT = "__pim_missing__";
const missing = (field) =>
  compare(field, "eq", field === "capacity_ml" ? 0 : MISSING_TEXT);
export function nativePolicies() {
  return [
    ...PRODUCT_REQUIRED.map((field) => ({
      key: `product-${field}`,
      blueprint: "product_information",
      name: `Product needs localized ${field}`,
      predicate: required(field),
    })),
    {
      key: "product-reviewed",
      blueprint: "product_information",
      name: "Product editorial review is complete",
      predicate: compare("editorial_state", "eq", "reviewed"),
    },
    {
      key: "product-category",
      blueprint: "product_information",
      name: "Product and category profiles agree",
      predicate: linked("category", {
        type: "compare",
        attribute_code: "attribute_profile",
        op: "eq",
        subject_attribute_code: "attribute_profile",
      }),
    },
    {
      key: "product-variants",
      blueprint: "product_information",
      name: "Product has at least one variant",
      predicate: incoming(undefined, 1, undefined),
    },
    {
      key: "product-variant-profiles",
      blueprint: "product_information",
      name: "Every variant matches the product profile",
      predicate: incoming(
        {
          type: "compare",
          attribute_code: "attribute_profile",
          op: "ne",
          subject_attribute_code: "attribute_profile",
        },
        undefined,
        0,
      ),
    },
    ...Object.entries(VARIANT_REQUIRED).map(([profile, fields]) => ({
      key: `product-${profile}-variants`,
      blueprint: "product_information",
      name: `All ${profile} variants have required channel content`,
      predicate: incoming(
        all(
          compare("attribute_profile", "eq", profile),
          any(...fields.map(missing)),
        ),
        undefined,
        0,
      ),
    })),
    {
      key: "variant-color",
      blueprint: "variant",
      name: "Variant needs a localized color name",
      predicate: required("color_name"),
    },
    ...Object.entries(VARIANT_REQUIRED).map(([profile, fields]) => ({
      key: `variant-${profile}`,
      blueprint: "variant",
      name: `Variant has required ${profile} technical fields`,
      predicate: any(
        compare("attribute_profile", "ne", profile),
        all(...fields.filter((f) => f !== "color_name").map(required)),
      ),
    })),
    {
      key: "variant-parent-reviewed",
      blueprint: "variant",
      name: "Variant parent is editorially reviewed",
      predicate: linked(
        "product",
        compare("editorial_state", "eq", "reviewed"),
      ),
    },
    {
      key: "variant-parent-content",
      blueprint: "variant",
      name: "Variant parent has localized channel content",
      predicate: linked("product", all(...PRODUCT_REQUIRED.map(required))),
    },
  ];
}
export const normalizeIdentity = (value) =>
  String(value).trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");
export const present = (value) =>
  value !== undefined &&
  value !== null &&
  (typeof value !== "string" || value.trim().length > 0);
