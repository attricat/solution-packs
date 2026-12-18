// Fictional stock of a hardware wholesaler and a deterministic history of
// multi-line goods and internal receipts and issues that never takes a stock
// level below zero. Quantities are kept in tenths of a base unit, so the simulated stock
// levels are exact and match the server's decimal arithmetic.

/** Kinds of stock item: each is also the code of its blueprint. */
export const ITEM_KINDS = { product: "product", material: "material" };
/** Options of a production output line's `kind`. */
export const OUTPUT_KINDS = { product: "product", remnant: "remnant" };
/** Options of a production order's `status`. */
export const ORDER_STATUSES = {
  draft: "draft",
  approved: "approved",
  completed: "completed",
  cancelled: "cancelled",
};
/** Kinds of document, each with the blueprint its header is. */
export const DOCUMENT_BLUEPRINTS = {
  receipt: "goods_receipt",
  issue: "goods_issue",
  internal_receipt: "internal_receipt",
  internal_issue: "internal_issue",
  receipt_correction: "goods_receipt_correction",
  issue_correction: "goods_issue_correction",
};
/** Whether a kind of document brings stock in. */
export const isIncoming = (kind) => kind === "receipt" || kind === "internal_receipt";
/** The kinds of document a correction corrects, by correction kind. */
const CORRECTED_KINDS = { receipt_correction: "receipt", issue_correction: "issue" };
/**
 * How much a posted line changes its item's stock, in tenths: a receipt adds
 * its quantity, an issue takes it, and a correction line's signed change
 * corrects the received or issued quantity.
 */
export const stockChange = (kind, line) => {
  if (kind === "receipt_correction") return line.base;
  if (kind === "issue_correction") return -line.base;
  return isIncoming(kind) ? line.base : -line.base;
};
/** Options of a receipt's or issue's `status`. */
export const DOCUMENT_STATUSES = { draft: "draft", posted: "posted", cancelled: "cancelled" };
/** The unit counted in whole pieces; others take tenths. */
export const COUNTED_UNIT = "pcs";

export const units = [
  { code: "pcs", name: "Pieces" },
  { code: "kg", name: "Kilograms" },
  { code: "m", name: "Metres" },
  { code: "l", name: "Litres" },
  { code: "box", name: "Box" },
  { code: "pack", name: "Pack" },
  { code: "roll", name: "Roll" },
  { code: "pallet", name: "Pallet" },
];

/** Money to the grosz. */
const round2 = (value) => Math.round(value * 100) / 100;

/**
 * Product families; every product of a family shares its unit and packs.
 * `price` is the net purchase price range per base unit in PLN, and a
 * material's `scrap` its scrap buy-back price per base unit.
 */
const families = [
  { name: "Wood screw", sizes: ["3x16", "3.5x25", "4x30", "4x40", "5x50", "5x70", "6x80", "6x100"], unit: "pcs", packs: [["box", 200], ["pack", 1000]], receipt: [2, 20], issue: [50, 1500], price: [0.04, 0.12] },
  { name: "Hex bolt M", sizes: ["6x30", "8x40", "8x60", "10x50", "10x80", "12x60", "12x100", "16x120"], unit: "pcs", packs: [["box", 50], ["pack", 10]], receipt: [4, 30], issue: [5, 120], price: [0.35, 2.4] },
  { name: "Hex nut M", sizes: ["6", "8", "10", "12", "16", "20"], unit: "pcs", packs: [["box", 100], ["pack", 25]], receipt: [3, 25], issue: [10, 300], price: [0.08, 0.6] },
  { name: "Steel wire", material: true, sizes: ["1.2 mm", "2 mm", "3 mm", "4 mm"], unit: "kg", packs: [["roll", 25]], receipt: [2, 12], issue: [0.5, 30], price: [7.5, 11], scrap: 1.2 },
  { name: "Copper cable", material: true, sizes: ["1.5 mm²", "2.5 mm²", "4 mm²", "6 mm²"], unit: "m", packs: [["roll", 100]], receipt: [1, 10], issue: [2.5, 150], price: [2.8, 9.5], scrap: 0.9 },
  { name: "Wood glue", material: true, sizes: ["D2", "D3", "D4"], unit: "l", packs: [["box", 12]], receipt: [2, 15], issue: [1, 24], price: [18, 32], scrap: 0 },
  { name: "Cement", material: true, sizes: ["CEM I 42.5", "CEM II 32.5"], unit: "kg", packs: [["pallet", 1500], ["pack", 25]], receipt: [1, 4], issue: [25, 900], price: [0.45, 0.7], scrap: 0 },
  { name: "Hinge", sizes: ["60 mm", "80 mm", "100 mm", "120 mm"], unit: "pcs", packs: [["box", 20]], receipt: [2, 20], issue: [2, 60], price: [3.5, 9] },
];

/**
 * Every stock item: products (screws, bolts, nuts, hinges) with a fictional
 * SKU, and materials (wire, cable, glue, cement) with a material code.
 */
export const catalog = families.flatMap((family, familyIndex) =>
  family.sizes.map((size, sizeIndex) => ({
    key: `${familyIndex}-${sizeIndex}`,
    // Metric thread sizes follow the M directly: Hex bolt M8x40.
    name: family.name.endsWith(" M") ? `${family.name}${size}` : `${family.name} ${size}`,
    kind: family.material ? ITEM_KINDS.material : ITEM_KINDS.product,
    sku: `${family.material ? "MAT" : "HK"}-${String(familyIndex + 1).padStart(2, "0")}${String(sizeIndex + 1).padStart(2, "0")}`,
    unit: family.unit,
    packs: family.packs.map(([unit, factor]) => ({ unit, factor, label: `${unitName(unit)} (${factor} ${family.unit})` })),
    receipt: family.receipt,
    issue: family.issue,
    // Sizes are listed small to large, so the price grows along the range.
    price: round2(family.price[0] + (family.price[1] - family.price[0]) * (sizeIndex / Math.max(1, family.sizes.length - 1))),
    scrap: family.scrap,
  })),
);

function unitName(code) {
  return units.find((unit) => unit.code === code).name;
}

/** The products a dataset of `count` products holds, spread over families. */
export const products = (count) => {
  const byFamily = Object.groupBy(catalog, (product) => product.key.split("-")[0]);
  const columns = Object.values(byFamily);
  const ordered = [];
  for (let row = 0; ordered.length < catalog.length; row += 1)
    for (const column of columns) if (column[row]) ordered.push(column[row]);
  return ordered.slice(0, count);
};

const mulberry32 = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Seeds the price stream apart from the movement stream, so prices never change the history. */
const PRICE_SEED_OFFSET = 0x5eed;
/** How far a receipt's price may stray from the product's price. */
const PRICE_SPREAD = 0.1;
/** A receipt's net price per unit of its quantity: the product's price, varied, times the pack. */
const receiptPrice = (random, product, pack) =>
  round2(product.price * (1 - PRICE_SPREAD + random() * 2 * PRICE_SPREAD) * (pack?.factor ?? 1));

const TENTHS = 10;
/** A quantity in tenths of its base unit, as the simulation keeps it. */
export const tenths = (value) => Math.round(value * TENTHS);
/** A quantity in tenths back in its base unit. */
export const fromTenths = (value) => value / TENTHS;
/** Whole units for counted products, tenths for weights and lengths. */
const quantity = (random, [min, max], unit) => {
  const value = min + random() * (max - min);
  return unit === COUNTED_UNIT ? Math.max(1, Math.round(value)) : Math.max(0.1, fromTenths(tenths(value)));
};

const HISTORY_DAYS = 90;
const MS_PER_DAY = 86_400_000;
const isoDate = (today, offset) => new Date(today.getTime() - offset * MS_PER_DAY).toISOString().slice(0, 10);

/** Share of the random roll for a receipt after the opening stock; the rest are issues. */
const RECEIPT_SHARE = 0.4;
/** How often a later receipt line comes in one of the product's packs. */
const PACK_RECEIPT_SHARE = 0.6;
/** How many times a typical issue a receipt line without a pack brings. */
const LOOSE_RECEIPT_ISSUES = 4;
/** Share of later documents that correct an earlier goods receipt or issue. */
const CORRECTION_SHARE = 0.08;
/** Shares of a receipt correction line that only changes the price, or adds. */
const PRICE_ONLY_SHARE = 0.3;
const INCREASE_SHARE = 0.3;
/** Most lines one correction corrects. */
const MAX_CORRECTION_LINES = 2;
/** Share of later receipts and issues that are internal (PW, RW). */
const INTERNAL_SHARE = 0.15;
/** Most lines on one receipt or issue; each line is a different item. */
export const MAX_DOCUMENT_LINES = 4;
/** How a document ends after the opening stock; posted documents move stock. */
const DOCUMENT_OUTCOMES = [
  [DOCUMENT_STATUSES.draft, 0.03],
  [DOCUMENT_STATUSES.cancelled, 0.03],
];

/**
 * A history of `count` goods receipts and issues over the last 90 days, each
 * with one to `MAX_DOCUMENT_LINES` lines of different items. Opening receipts
 * bring every product in a pack, then receipts and issues alternate; an issue
 * line never takes more than the simulated stock. A few documents stay drafts
 * or are cancelled as drafts, and move nothing. `expected` holds every
 * product's final stock level in tenths of its base unit.
 */
export const buildMovements = ({ productCount, count, seed, today }) => {
  const random = mulberry32(seed);
  const priceRandom = mulberry32(seed + PRICE_SEED_OFFSET);
  const stock = products(productCount);
  const balance = Object.fromEntries(stock.map((product) => [product.key, 0]));
  const documents = [];
  const push = (document) => {
    // A line's `net` is its base quantity after the corrections posted so far.
    for (const line of document.lines) if (!line.corrects) line.net = line.base;
    documents.push({ index: documents.length, date: isoDate(today, HISTORY_DAYS - Math.floor((documents.length / count) * HISTORY_DAYS)), ...document });
    if (document.status !== DOCUMENT_STATUSES.posted) return;
    for (const line of document.lines) {
      balance[line.product] += stockChange(document.kind, line);
      if (line.corrects) documents[line.corrects.document].lines[line.corrects.line].net += line.base;
    }
  };
  const outcome = () => {
    let roll = random();
    for (const [status, share] of DOCUMENT_OUTCOMES) if ((roll -= share) < 0) return status;
    return DOCUMENT_STATUSES.posted;
  };
  // Opening stock: receipts of up to MAX_DOCUMENT_LINES products, each in a pack.
  for (let first = 0; first < stock.length; first += MAX_DOCUMENT_LINES) {
    const lines = stock.slice(first, first + MAX_DOCUMENT_LINES).map((product) => {
      const pack = product.packs[0];
      const packs = Math.max(1, Math.round(product.receipt[1] * (0.5 + random() / 2)));
      return { product: product.key, quantity: packs, conversion: pack.unit, base: tenths(packs * pack.factor), price: receiptPrice(priceRandom, product, pack) };
    });
    push({ kind: "receipt", status: DOCUMENT_STATUSES.posted, supplier: supplier(random), lines });
  }
  while (documents.length < count) {
    if (random() < CORRECTION_SHARE) {
      const correction = buildCorrection(random, priceRandom, documents, balance, stock);
      if (correction) push({ ...correction, status: outcome() });
      continue;
    }
    const receipt = random() < RECEIPT_SHARE;
    const internal = random() < INTERNAL_SHARE;
    const picked = new Set(Array.from({ length: 1 + Math.floor(random() * MAX_DOCUMENT_LINES) }, () => stock[Math.floor(random() * stock.length)]));
    const status = outcome();
    const lines = [];
    for (const product of picked) {
      if (receipt) {
        const pack = random() < PACK_RECEIPT_SHARE ? product.packs[Math.floor(random() * product.packs.length)] : null;
        const amount = pack
          ? Math.max(1, Math.round(product.receipt[0] + random() * (product.receipt[1] - product.receipt[0])))
          : fromTenths(tenths(quantity(random, product.issue, product.unit) * LOOSE_RECEIPT_ISSUES));
        lines.push({ product: product.key, quantity: amount, conversion: pack?.unit, base: tenths(pack ? amount * pack.factor : amount), price: receiptPrice(priceRandom, product, pack) });
      } else {
        let amount = quantity(random, product.issue, product.unit);
        if (tenths(amount) > balance[product.key]) amount = fromTenths(balance[product.key]);
        if (amount > 0) lines.push({ product: product.key, quantity: amount, base: tenths(amount) });
      }
    }
    if (lines.length === 0) continue;
    if (internal) push({ kind: receipt ? "internal_receipt" : "internal_issue", status, purpose: purpose(random, receipt), lines });
    else if (receipt) push({ kind: "receipt", status, supplier: supplier(random), lines });
    else push({ kind: "issue", status, recipient: recipient(random), lines });
  }
  return { products: stock, documents, expected: balance };
};

/**
 * A correction of a random earlier posted goods receipt or issue: one or two
 * of its lines change their quantity in the line's unit, never below
 * nothing and never taking a stock level below zero; a receipt line may
 * instead only change its price.
 */
const buildCorrection = (random, priceRandom, documents, balance, stock) => {
  const kind = random() < 0.5 ? "receipt_correction" : "issue_correction";
  const candidates = documents.filter((document) => document.kind === CORRECTED_KINDS[kind] && document.status === DOCUMENT_STATUSES.posted);
  if (candidates.length === 0) return null;
  const corrected = candidates[Math.floor(random() * candidates.length)];
  const positions = [...new Set(Array.from({ length: 1 + Math.floor(random() * MAX_CORRECTION_LINES) }, () => Math.floor(random() * corrected.lines.length)))];
  const lines = [];
  for (const position of positions) {
    const original = corrected.lines[position];
    const product = stock.find((entry) => entry.key === original.product);
    const factor = original.conversion ? product.packs.find((pack) => pack.unit === original.conversion).factor : 1;
    const unit = tenths(factor);
    const corrects = { document: corrected.index, line: position };
    const base = { corrects, product: original.product, conversion: original.conversion };
    if (kind === "receipt_correction" && random() < PRICE_ONLY_SHARE) {
      lines.push({ ...base, base: 0, price: receiptPrice(priceRandom, product, original.conversion ? { factor } : null) });
      continue;
    }
    const increase = random() < INCREASE_SHARE;
    // Less received takes stock away; more issued too.
    const takes = (kind === "receipt_correction") !== increase;
    const room = takes ? Math.min(balance[original.product], increase ? Infinity : original.net) : original.net;
    const most = Math.floor((increase && !takes ? original.base : room) / unit);
    if (most < 1) continue;
    const change = 1 + Math.floor(random() * Math.min(most, 5));
    const signed = increase ? change : -change;
    lines.push({ ...base, quantity: signed, base: signed * unit, ...(kind === "receipt_correction" && increase ? { price: receiptPrice(priceRandom, product, original.conversion ? { factor } : null) } : {}) });
  }
  if (lines.length === 0) return null;
  return { kind, corrected: corrected.index, reason: reason(random, kind), lines };
};

const reasons = {
  receipt_correction: ["Zwrot do dostawcy", "Faktura korygująca", "Dostawa niekompletna"],
  issue_correction: ["Zwrot od odbiorcy", "Pomyłka w liczeniu", "Dodatkowe wydanie"],
};
const reason = (random, kind) => reasons[kind][Math.floor(random() * reasons[kind].length)];

const suppliers = ["Stalmet Sp. z o.o.", "Drewbud S.A.", "Kabelpol Sp. j.", "Chemar Sp. z o.o.", "Okucia Nowak s.c."];
const recipients = ["Budowa Osiedle Zielone", "Warsztat stolarski Lis", "Serwis elektryczny Wolt", "Sklep Majster Radom", "Brygada remontowa 3"];
const supplier = (random) => suppliers[Math.floor(random() * suppliers.length)];
const purposes = {
  in: ["Zwrot ze zużycia własnego", "Nadwyżka inwentaryzacyjna", "Zwrot z próbek"],
  out: ["Zużycie własne", "Próbki dla klienta", "Niedobór inwentaryzacyjny", "Szkoda w magazynie"],
};
const purpose = (random, incoming) => {
  const list = purposes[incoming ? "in" : "out"];
  return list[Math.floor(random() * list.length)];
};
const recipient = (random) => recipients[Math.floor(random() * recipients.length)];

/** An order cancelled before approval, so it never reserved stock. */
const CANCELLED_DRAFT = "cancelled_draft";

/** How a production order ends; the rest stay in their status. */
const ORDER_OUTCOMES = [
  [ORDER_STATUSES.completed, 0.55],
  [ORDER_STATUSES.approved, 0.2],
  [ORDER_STATUSES.draft, 0.1],
  [CANCELLED_DRAFT, 0.05],
  [ORDER_STATUSES.cancelled, 0.1],
];
/** Most of a material's free stock one order uses. */
const MAX_MATERIAL_SHARE = 0.15;
/** Most of an order's first material that comes back as a remnant. */
const MAX_REMNANT_SHARE = 0.1;
/** Most whole base units of product one order makes. */
const MAX_PRODUCT_OUTPUT = 40;

/**
 * Production orders made after the document history: each uses one or two
 * materials, never more than is free, and makes a product and sometimes a
 * remnant of its first material. Completed orders change the stock,
 * approved ones reserve it. `expected` and `reserved` hold the stock levels
 * and reservations afterwards, in tenths.
 */
export const buildProduction = ({ products: stock, expected, count, seed }) => {
  const random = mulberry32(seed + 1);
  const balance = { ...expected };
  const reserved = Object.fromEntries(stock.map((product) => [product.key, 0]));
  const materials = stock.filter((product) => product.kind === ITEM_KINDS.material);
  const finished = stock.filter((product) => product.kind === ITEM_KINDS.product);
  const orders = [];
  if (materials.length === 0 || finished.length === 0) return { orders, expected: balance, reserved };
  const outcome = () => {
    let roll = random();
    for (const [name, share] of ORDER_OUTCOMES) if ((roll -= share) < 0) return name;
    return ORDER_STATUSES.completed;
  };
  for (let index = 0; index < count; index += 1) {
    const picked = [...new Set([0, 1].slice(0, 1 + Math.floor(random() * 2)).map(() => materials[Math.floor(random() * materials.length)]))];
    const lines = [];
    for (const material of picked) {
      const free = balance[material.key] - reserved[material.key];
      const amount = Math.floor(free * MAX_MATERIAL_SHARE * random());
      if (amount >= 1) lines.push({ item: material.key, base: amount });
    }
    if (lines.length === 0) continue;
    const product = finished[Math.floor(random() * finished.length)];
    const outputs = [{ item: product.key, kind: OUTPUT_KINDS.product, base: tenths(1 + Math.floor(random() * MAX_PRODUCT_OUTPUT)) }];
    const remnant = Math.floor(lines[0].base * MAX_REMNANT_SHARE * random());
    if (remnant >= 1) outputs.push({ item: lines[0].item, kind: OUTPUT_KINDS.remnant, base: remnant });
    const status = outcome();
    if (status === ORDER_STATUSES.completed) {
      for (const line of lines) balance[line.item] -= line.base;
      for (const output of outputs) balance[output.item] += output.base;
    } else if (status === ORDER_STATUSES.approved) {
      for (const line of lines) reserved[line.item] += line.base;
    }
    orders.push({ index, status, materials: lines, outputs });
  }
  return { orders, expected: balance, reserved };
};

/** The statuses an order passes through to reach its outcome. */
export const orderTransitions = (status) =>
  ({
    [ORDER_STATUSES.draft]: [],
    [ORDER_STATUSES.approved]: [ORDER_STATUSES.approved],
    [ORDER_STATUSES.completed]: [ORDER_STATUSES.approved, ORDER_STATUSES.completed],
    [CANCELLED_DRAFT]: [ORDER_STATUSES.cancelled],
    [ORDER_STATUSES.cancelled]: [ORDER_STATUSES.approved, ORDER_STATUSES.cancelled],
  })[status];
