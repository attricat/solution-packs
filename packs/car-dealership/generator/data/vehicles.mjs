import {
  bodyNameplates,
  bodyTypes,
  brandByKey,
  brands,
  equipment,
  fuelTypes,
  paintColours,
  showrooms,
  stockModels,
} from "./catalog.mjs";

export const plnPerEur = 4.25;

/** Small deterministic PRNG so every seed reproduces the same catalogue. */
export const random = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const between = (next, min, max) => min + Math.floor(next() * (max - min + 1));
const day = 86400000;
const isoDate = (date) => date.toISOString().slice(0, 10);
const addDays = (date, days) => new Date(date.getTime() + days * day);
const priceRound = (value) => Math.max(990, Math.round(value / 100) * 100 - 10);

const modelsByBrand = brands.map((brand) =>
  stockModels.filter((model) => model.brand === brand.key),
);

// ISO 3779 transliteration and weights for the VIN check digit.
const vinValues = Object.fromEntries(
  [..."ABCDEFGHJKLMNPRSTUVWXYZ"].map((letter, index) => [
    letter,
    [1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4, 5, 7, 9, 2, 3, 4, 5, 6, 7, 8, 9][index],
  ]),
);
const vinWeights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
const vinAlphabet = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789";
const vinYear = (year) => "ABCDEFGHJKLMNPRSTVWXY123456789"[(year - 2010) % 30];

export const vinCheckDigit = (vin) => {
  const sum = [...vin].reduce(
    (total, character, index) =>
      total + (/\d/.test(character) ? Number(character) : vinValues[character]) * vinWeights[index],
    0,
  );
  return sum % 11 === 10 ? "X" : String(sum % 11);
};

const vinFor = (brand, model, year, plant, serial) => {
  const descriptor = [...`${model.name}${model.generation}`.toUpperCase()]
    .map((character) => vinAlphabet[character.charCodeAt(0) % vinAlphabet.length])
    .join("")
    .padEnd(5, "Z")
    .slice(0, 5);
  const vin = `${brand.wmi}${descriptor}0${vinYear(year)}${plant}${String(serial).padStart(6, "0")}`;
  return `${vin.slice(0, 8)}${vinCheckDigit(vin)}${vin.slice(9)}`;
};

// Ten consecutive vehicles of a model cover every condition once in this ratio.
const conditions = ["new", "new", "new", "new", "demo", "used", "used", "used", "used", "certified"];
// Twenty consecutive vehicles cover every sale status in this ratio.
const saleStatuses = [
  ...Array(11).fill("available"),
  ...Array(3).fill("reserved"),
  ...Array(3).fill("sold"),
  "incoming",
  "incoming",
  "preparation",
];
const interiors = ["Black cloth", "Grey cloth", "Black leather", "Cognac leather", "Beige leather", "Black microfibre"];
const conditionNames = {
  new: ["new", "nowy", "Neuwagen"],
  demo: ["demonstrator", "samochód demonstracyjny", "Vorführwagen"],
  used: ["used", "używany", "Gebrauchtwagen"],
  certified: ["certified pre-owned", "używany z certyfikatem", "zertifizierter Gebrauchtwagen"],
};
const transmissionNames = {
  manual: ["manual gearbox", "manualna skrzynia biegów", "Schaltgetriebe"],
  automatic: ["automatic gearbox", "automatyczna skrzynia biegów", "Automatikgetriebe"],
};
const drivetrainNames = {
  fwd: ["front-wheel drive", "napęd na przednie koła", "Frontantrieb"],
  rwd: ["rear-wheel drive", "napęd na tylne koła", "Hinterradantrieb"],
  awd: ["all-wheel drive", "napęd na cztery koła", "Allradantrieb"],
};
const bodyName = (code) => bodyTypes.find((body) => body.code === code).names;
const fuelName = (code) => fuelTypes.find((fuel) => fuel.code === code).names;
const equipmentName = (code) => equipment.find((item) => item.code === code).names;
const number = (value, locale) => value.toLocaleString(locale === 1 ? "pl-PL" : locale === 2 ? "de-DE" : "en-GB");

const descriptionFor = (vehicle, language) => {
  const showroom = showrooms.find((entry) => entry.code === vehicle.showroom);
  const [colour] = vehicle.colour;
  const highlights = vehicle.equipment.slice(0, 4).map((code) => equipmentName(code)[language]);
  const mileage = number(vehicle.mileageKm, language);
  const condition = conditionNames[vehicle.condition][language];
  const fuel = fuelName(vehicle.fuel)[language].toLowerCase();
  const transmission = transmissionNames[vehicle.transmission][language];
  const drivetrain = drivetrainNames[vehicle.drivetrain][language];
  const battery = vehicle.batteryKwh
    ? [
        `- ${vehicle.batteryKwh} kWh battery, up to ${vehicle.rangeKm} km WLTP range`,
        `- Bateria ${number(vehicle.batteryKwh, 1)} kWh, zasięg do ${vehicle.rangeKm} km (WLTP)`,
        `- ${number(vehicle.batteryKwh, 2)} kWh Batterie, bis zu ${vehicle.rangeKm} km Reichweite (WLTP)`,
      ][language]
    : null;
  const lines = [
    [
      `**${vehicle.modelYear} ${vehicle.title}** in ${colour}, ${condition}.`,
      `**${vehicle.title}, rocznik ${vehicle.modelYear}** w kolorze ${colour}, ${condition}.`,
      `**${vehicle.title}, Modelljahr ${vehicle.modelYear}** in ${colour}, ${condition}.`,
    ][language],
    "",
    [
      `- ${vehicle.powerKw} kW (${Math.round(vehicle.powerKw * 1.36)} PS) ${fuel}, ${transmission}, ${drivetrain}`,
      `- ${vehicle.powerKw} kW (${Math.round(vehicle.powerKw * 1.36)} KM), ${fuel}, ${transmission}, ${drivetrain}`,
      `- ${vehicle.powerKw} kW (${Math.round(vehicle.powerKw * 1.36)} PS), ${fuel}, ${transmission}, ${drivetrain}`,
    ][language],
    battery,
    [`- ${mileage} km`, `- Przebieg ${mileage} km`, `- Kilometerstand ${mileage} km`][language],
    [
      `- Highlights: ${highlights.join(", ")}`,
      `- Wyposażenie: ${highlights.join(", ")}`,
      `- Ausstattung: ${highlights.join(", ")}`,
    ][language],
    "",
    [
      `Available to view at ${showroom.name}. Ask us about financing and part exchange.`,
      `Zapraszamy do salonu ${showroom.name}. Zapytaj o finansowanie i odkup Twojego auta.`,
      `Jetzt ansehen bei ${showroom.name}. Fragen Sie nach Finanzierung und Inzahlungnahme.`,
    ][language],
  ];
  return lines.filter((line) => line !== null).join("\n");
};

const equipmentFor = (next, model, body, powertrain, trimIndex) => {
  const electrified = ["electric", "phev"].includes(powertrain.fuel);
  const pool = equipment
    .map((item) => item.code)
    .filter((code) => code !== "heat_pump" || electrified)
    .filter((code) => code !== "tow_bar" || ["estate", "compact_suv", "midsize_suv", "large_suv", "mpv"].includes(body));
  const base = ["smartphone", "lane_assist", "keyless"];
  const count = Math.min(pool.length, 4 + trimIndex * 2 + between(next, 0, 3));
  const chosen = new Set(base);
  while (chosen.size < count) chosen.add(pool[between(next, 0, pool.length - 1)]);
  return [...chosen].sort();
};

/**
 * Builds the deterministic vehicle list. Vehicle `index` cycles through brands
 * first, then each brand's models, so every brand and model gets the same
 * number of vehicles for any multiple of 50.
 */
export const buildVehicles = ({ count, seed, today }) => {
  const vehicles = [];
  for (let index = 0; index < count; index += 1) {
    const next = random(seed * 100003 + index);
    const brandIndex = index % brands.length;
    const brand = brands[brandIndex];
    const modelIndex = Math.floor(index / brands.length) % 5;
    const model = modelsByBrand[brandIndex][modelIndex];
    const ordinal = Math.floor(index / (brands.length * 5));
    const body = model.bodies[ordinal % model.bodies.length];
    const powertrain = model.powertrains[(ordinal * 7 + modelIndex) % model.powertrains.length];
    const trimIndex = (ordinal + brandIndex) % Math.max(model.trims.length, 1);
    const trim = model.trims[trimIndex] ?? null;
    const condition = conditions[(ordinal + modelIndex * 3 + brandIndex) % conditions.length];
    const saleStatus = saleStatuses[(index * 7) % saleStatuses.length];
    const showroom = showrooms[Math.floor(index / brands.length) % showrooms.length];
    const year = today.getUTCFullYear();
    const used = condition === "used" || condition === "certified";
    const modelYear = used
      ? between(next, Math.max(model.launch, condition === "certified" ? year - 4 : 2016), year - 1)
      : condition === "demo"
        ? year
        : year + (between(next, 0, 3) === 0 ? 1 : 0);
    const age = Math.max(year - modelYear, 0);
    const firstRegistration = condition === "new"
      ? null
      : condition === "demo"
        ? isoDate(addDays(today, -between(next, 30, 200)))
        : isoDate(new Date(Date.UTC(modelYear, between(next, 0, Math.min(11, age === 0 ? today.getUTCMonth() : 11)), between(next, 1, 28))));
    const mileageKm = condition === "new"
      ? between(next, 5, 50)
      : condition === "demo"
        ? between(next, 1500, 12000)
        : Math.min(age * between(next, condition === "certified" ? 8000 : 9000, condition === "certified" ? 14000 : 19000) + between(next, 500, 6000), 240000);
    const nameplate = bodyNameplates[brand.key]?.[body];
    const bodyLabel = ["estate", "coupe", "cabriolet"].includes(body) || nameplate
      ? ` ${nameplate ?? bodyName(body)[0]}`
      : "";
    const title = [brand.name, `${model.name}${bodyLabel}`, powertrain.engine, trim].filter(Boolean).join(" ");
    const minKw = Math.min(...model.powertrains.map((entry) => entry.kw));
    const newPrice = model.price + trimIndex * 2500 + (powertrain.kw - minKw) * 55 + (body === "cabriolet" ? 4000 : 0);
    const price = priceRound(
      condition === "new"
        ? newPrice
        : condition === "demo"
          ? newPrice * 0.88
          : newPrice * 0.86 ** age * (1 - mileageKm / 600000),
    );
    const forSale = ["available", "reserved"].includes(saleStatus);
    const onSale = forSale && (ordinal * 3 + index) % 7 === 0;
    const salePrice = onSale ? priceRound(price * 0.94) : null;
    const soldOn = saleStatus === "sold" ? addDays(today, -between(next, 2, 120)) : null;
    const arrivedAt = addDays(soldOn ?? today, -between(next, saleStatus === "incoming" ? 0 : 5, 150));
    arrivedAt.setUTCHours(between(next, 7, 16), between(next, 0, 59), 0, 0);
    const colours = paintColours[brand.key];
    const vehicle = {
      index,
      brand: brand.key,
      model: `${brand.key}:${model.name}`,
      modelIndex,
      body,
      fuel: powertrain.fuel,
      title,
      vin: vinFor(brand, model, modelYear, "ABCDEFGHJK"[modelIndex * 2 + (ordinal % 2)], (seed * 1009 + index) % 1000000),
      stockNumber: `EM-${showroom.code}-${String(index + 1).padStart(5, "0")}`,
      showroom: showroom.code,
      colour: colours[(ordinal + modelIndex) % colours.length],
      interior: interiors[(trimIndex * 2 + ordinal) % interiors.length],
      equipment: equipmentFor(next, model, body, powertrain, trimIndex),
      condition,
      modelYear,
      firstRegistration,
      mileageKm,
      previousOwners: condition === "used" ? between(next, 1, 3) : condition === "certified" ? 1 : condition === "demo" ? 0 : null,
      accidentFree: condition !== "used" || next() > 0.12,
      nextInspectionDue: condition === "new" ? null : isoDate(addDays(today, between(next, -15, 420))),
      registrationPlate: condition === "new"
        ? null
        : showroom.country === "PL"
          ? `${showroom.plate} ${String(10000 + index * 37).slice(-5)}${"ACEFHKLMNPRSTWXY"[index % 16]}`
          : `${showroom.plate}-EM ${100 + index}`,
      arrivedAt: arrivedAt.toISOString(),
      engine: powertrain.engine,
      powerKw: powertrain.kw,
      displacementCc: powertrain.cc ?? null,
      batteryKwh: powertrain.battery ?? null,
      rangeKm: powertrain.range ?? null,
      co2: powertrain.co2,
      transmission: powertrain.transmission,
      drivetrain: powertrain.drivetrain,
      doors: ["coupe", "cabriolet"].includes(body) ? 2 : body === "sedan" ? 4 : 5,
      seats: ["coupe", "cabriolet"].includes(body) ? 4 : model.seats,
      price,
      pricePln: priceRound(price * plnPerEur),
      onSale,
      salePrice,
      salePricePln: salePrice === null ? null : priceRound(salePrice * plnPerEur),
      saleStatus,
      reservedUntil: saleStatus === "reserved" ? isoDate(addDays(today, between(next, 2, 14))) : null,
      soldOn: soldOn && isoDate(soldOn),
      hasPhoto: saleStatus !== "incoming",
      hasDescription: saleStatus !== "incoming",
      // One in twenty available listings waits for review instead of being approved.
      listingStatus: ["incoming", "preparation"].includes(saleStatus)
        ? "draft"
        : saleStatus === "available" && (index * 7) % 20 === 10
          ? "in_review"
          : "approved",
      // Vehicles reach their status through recorded transitions instead of at creation.
      history: saleStatus === "available" && index % 10 === 3
        ? "received"
        : saleStatus === "sold" && index % 4 === 0
          ? "sold-later"
          : onSale && index % 2 === 0
            ? "discounted"
            : null,
      featured: false,
      headline: forSale && onSale
        ? ["Promocja: rabat 6% do końca miesiąca", "Aktion: 6 % Rabatt bis Monatsende"]
        : forSale && index % 9 === 0
          ? ["Zimowe opony w zestawie", "Winterreifen inklusive"]
          : null,
    };
    vehicle.descriptions = vehicle.hasDescription ? [0, 1, 2].map((language) => descriptionFor(vehicle, language)) : null;
    vehicles.push(vehicle);
  }
  // A duplicated plate is a realistic data-entry error that the uniqueness rule reports.
  const withPlates = vehicles.filter((vehicle) => vehicle.registrationPlate && vehicle.saleStatus === "available");
  if (withPlates.length >= 2) withPlates[1].registrationPlate = withPlates[0].registrationPlate;
  return vehicles;
};

export const brandOf = (vehicle) => brandByKey[vehicle.brand];
