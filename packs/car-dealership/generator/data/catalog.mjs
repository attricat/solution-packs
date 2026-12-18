// Reference data for the fictional Europa Motors dealership. Brands, models and
// paint names are real; specifications are rounded manufacturer figures meant
// for demonstrations, not for sale documents.

export const groups = [
  { key: "vw", name: "Volkswagen Group", headquarters: "Wolfsburg, Germany", website: "https://www.volkswagen-group.com" },
  { key: "bmw", name: "BMW Group", headquarters: "Munich, Germany", website: "https://www.bmwgroup.com" },
  { key: "mercedes", name: "Mercedes-Benz Group", headquarters: "Stuttgart, Germany", website: "https://group.mercedes-benz.com" },
  { key: "renault", name: "Renault Group", headquarters: "Boulogne-Billancourt, France", website: "https://www.renaultgroup.com" },
  { key: "stellantis", name: "Stellantis", headquarters: "Hoofddorp, Netherlands", website: "https://www.stellantis.com" },
  { key: "volvo", name: "Volvo Cars", headquarters: "Gothenburg, Sweden", website: "https://www.volvocars.com" },
];

export const brands = [
  { key: "volkswagen", name: "Volkswagen", group: "vw", country: "DE", founded: 1937, headquarters: "Wolfsburg", website: "https://www.volkswagen.com", colour: "#001E50", wmi: "WVW", plateDe: "WOB" },
  { key: "bmw", name: "BMW", group: "bmw", country: "DE", founded: 1916, headquarters: "Munich", website: "https://www.bmw.com", colour: "#1C69D4", wmi: "WBA", plateDe: "M" },
  { key: "mercedes", name: "Mercedes-Benz", group: "mercedes", country: "DE", founded: 1926, headquarters: "Stuttgart", website: "https://www.mercedes-benz.com", colour: "#333F48", wmi: "W1K", plateDe: "S" },
  { key: "audi", name: "Audi", group: "vw", country: "DE", founded: 1909, headquarters: "Ingolstadt", website: "https://www.audi.com", colour: "#BB0A30", wmi: "WAU", plateDe: "IN" },
  { key: "skoda", name: "Škoda", group: "vw", country: "CZ", founded: 1895, headquarters: "Mladá Boleslav", website: "https://www.skoda-auto.com", colour: "#4BA82E", wmi: "TMB", plateDe: "B" },
  { key: "renault", name: "Renault", group: "renault", country: "FR", founded: 1899, headquarters: "Boulogne-Billancourt", website: "https://www.renault.com", colour: "#EFDF00", wmi: "VF1", plateDe: "K" },
  { key: "peugeot", name: "Peugeot", group: "stellantis", country: "FR", founded: 1810, headquarters: "Sochaux", website: "https://www.peugeot.com", colour: "#00205B", wmi: "VF3", plateDe: "F" },
  { key: "dacia", name: "Dacia", group: "renault", country: "RO", founded: 1966, headquarters: "Mioveni", website: "https://www.dacia.com", colour: "#646B52", wmi: "UU1", plateDe: "HH" },
  { key: "volvo", name: "Volvo", group: "volvo", country: "SE", founded: 1927, headquarters: "Gothenburg", website: "https://www.volvocars.com", colour: "#1E3A5F", wmi: "YV1", plateDe: "D" },
  { key: "opel", name: "Opel", group: "stellantis", country: "DE", founded: 1862, headquarters: "Rüsselsheim am Main", website: "https://www.opel.com", colour: "#F7FF14", wmi: "W0V", plateDe: "GG" },
];

// Root nodes have no image; leaves share one illustration per car type.
export const bodyTypes = [
  { code: "passenger", names: ["Passenger cars", "Samochody osobowe", "Pkw"], parent: null },
  { code: "suv_crossover", names: ["SUVs and crossovers", "SUV i crossovery", "SUVs und Crossover"], parent: null },
  { code: "people_carrier", names: ["People carriers", "Samochody rodzinne", "Familienvans"], parent: null },
  { code: "sedan", names: ["Sedan", "Sedan", "Limousine"], parent: "passenger", image: "sedan" },
  { code: "hatchback", names: ["Hatchback", "Hatchback", "Schrägheck"], parent: "passenger", image: "hatchback" },
  { code: "estate", names: ["Estate", "Kombi", "Kombi"], parent: "passenger", image: "estate" },
  { code: "coupe", names: ["Coupé", "Coupé", "Coupé"], parent: "passenger", image: "coupe" },
  { code: "cabriolet", names: ["Cabriolet", "Kabriolet", "Cabriolet"], parent: "passenger", image: "cabriolet" },
  { code: "compact_suv", names: ["Compact SUV", "Kompaktowy SUV", "Kompakt-SUV"], parent: "suv_crossover", image: "suv" },
  { code: "midsize_suv", names: ["Mid-size SUV", "SUV średniej wielkości", "Mittelklasse-SUV"], parent: "suv_crossover", image: "suv" },
  { code: "large_suv", names: ["Large SUV", "Duży SUV", "Großer SUV"], parent: "suv_crossover", image: "suv" },
  { code: "mpv", names: ["MPV", "Minivan", "Van"], parent: "people_carrier", image: "mpv" },
];

export const fuelTypes = [
  { code: "petrol", names: ["Petrol", "Benzyna", "Benzin"], electrified: false },
  { code: "diesel", names: ["Diesel", "Diesel", "Diesel"], electrified: false },
  { code: "lpg", names: ["Petrol/LPG", "Benzyna + LPG", "Benzin/Autogas"], electrified: false },
  { code: "hybrid", names: ["Full hybrid", "Hybryda", "Vollhybrid"], electrified: true },
  { code: "phev", names: ["Plug-in hybrid", "Hybryda plug-in", "Plug-in-Hybrid"], electrified: true },
  { code: "electric", names: ["Electric", "Elektryczny", "Elektro"], electrified: true },
];

export const equipment = [
  ["adaptive_cruise", "safety", "Adaptive cruise control", "Aktywny tempomat", "Abstandsregeltempomat"],
  ["lane_assist", "safety", "Lane keeping assist", "Asystent pasa ruchu", "Spurhalteassistent"],
  ["blind_spot", "safety", "Blind spot monitoring", "Monitorowanie martwego pola", "Totwinkelassistent"],
  ["camera_360", "safety", "360° camera", "Kamera 360°", "360°-Kamera"],
  ["park_assist", "safety", "Park assist", "Asystent parkowania", "Parkassistent"],
  ["head_up", "infotainment", "Head-up display", "Wyświetlacz HUD", "Head-up-Display"],
  ["navigation", "infotainment", "Navigation system", "Nawigacja", "Navigationssystem"],
  ["smartphone", "infotainment", "Apple CarPlay and Android Auto", "Apple CarPlay i Android Auto", "Apple CarPlay und Android Auto"],
  ["premium_audio", "infotainment", "Premium sound system", "System audio premium", "Premium-Soundsystem"],
  ["wireless_charging", "infotainment", "Wireless phone charging", "Ładowarka indukcyjna", "Induktives Laden"],
  ["digital_cockpit", "infotainment", "Digital instrument cluster", "Cyfrowe zegary", "Digitales Kombiinstrument"],
  ["heated_seats", "comfort", "Heated front seats", "Podgrzewane przednie fotele", "Sitzheizung vorne"],
  ["ventilated_seats", "comfort", "Ventilated seats", "Wentylowane fotele", "Sitzbelüftung"],
  ["heated_wheel", "comfort", "Heated steering wheel", "Podgrzewana kierownica", "Lenkradheizung"],
  ["leather", "comfort", "Leather upholstery", "Skórzana tapicerka", "Lederausstattung"],
  ["dual_zone", "comfort", "Dual-zone climate control", "Klimatyzacja dwustrefowa", "Zwei-Zonen-Klimaautomatik"],
  ["keyless", "comfort", "Keyless entry and start", "Dostęp i uruchamianie bezkluczykowe", "Schlüsselloses Schließ- und Startsystem"],
  ["power_tailgate", "comfort", "Power tailgate", "Elektryczna klapa bagażnika", "Elektrische Heckklappe"],
  ["panoramic_roof", "exterior", "Panoramic roof", "Dach panoramiczny", "Panoramadach"],
  ["matrix_led", "exterior", "Matrix LED headlights", "Reflektory Matrix LED", "Matrix-LED-Scheinwerfer"],
  ["alloy_19", "exterior", "19-inch alloy wheels", "Felgi aluminiowe 19 cali", "19-Zoll-Leichtmetallfelgen"],
  ["tow_bar", "exterior", "Tow bar", "Hak holowniczy", "Anhängerkupplung"],
  ["heat_pump", "performance", "Heat pump", "Pompa ciepła", "Wärmepumpe"],
  ["adaptive_suspension", "performance", "Adaptive suspension", "Adaptacyjne zawieszenie", "Adaptives Fahrwerk"],
].map(([code, category, en, pl, de]) => ({ code, category, names: [en, pl, de] }));

export const showrooms = [
  { code: "WAW", name: "Europa Motors Warszawa Mokotów", city: "Warszawa", country: "PL", address: "ul. Puławska 300, 02-819 Warszawa", phone: "+48 22 555 01 00", email: "warszawa@europa-motors.example", timeZone: "Europe/Warsaw", plate: "WE" },
  { code: "KRK", name: "Europa Motors Kraków", city: "Kraków", country: "PL", address: "ul. Zakopiańska 62, 30-418 Kraków", phone: "+48 12 555 02 00", email: "krakow@europa-motors.example", timeZone: "Europe/Warsaw", plate: "KR" },
  { code: "BER", name: "Europa Motors Berlin-Charlottenburg", city: "Berlin", country: "DE", address: "Kaiserdamm 88, 14057 Berlin", phone: "+49 30 5550 3000", email: "berlin@europa-motors.example", timeZone: "Europe/Berlin", plate: "B" },
  { code: "MUC", name: "Europa Motors München", city: "München", country: "DE", address: "Landsberger Straße 300, 80687 München", phone: "+49 89 5550 4000", email: "muenchen@europa-motors.example", timeZone: "Europe/Berlin", plate: "M" },
];

// Four real paint colours per brand: [name, hex, finish].
export const paintColours = {
  volkswagen: [["Pure White", "#F4F4F2", "solid"], ["Deep Black Pearl", "#16171A", "pearl"], ["Moonstone Grey", "#8C9196", "solid"], ["Kings Red", "#9D1C22", "metallic"]],
  bmw: [["Alpine White", "#F3F3F1", "solid"], ["Black Sapphire", "#1B1C1F", "metallic"], ["Portimao Blue", "#1E4B8C", "metallic"], ["Brooklyn Grey", "#7D8288", "metallic"]],
  mercedes: [["Polar White", "#F2F2EE", "solid"], ["Obsidian Black", "#151515", "metallic"], ["Selenite Grey", "#6E7174", "metallic"], ["Spectral Blue", "#253F66", "metallic"]],
  audi: [["Glacier White", "#EEEEEA", "metallic"], ["Mythos Black", "#141414", "metallic"], ["Navarra Blue", "#1D3557", "metallic"], ["Daytona Grey", "#56595C", "pearl"]],
  skoda: [["Moon White", "#E9E9E5", "metallic"], ["Magic Black", "#18181A", "pearl"], ["Race Blue", "#1F4E8A", "metallic"], ["Graphite Grey", "#5A5D61", "metallic"]],
  renault: [["Glacier White", "#F0F0EC", "solid"], ["Diamond Black", "#121212", "metallic"], ["Flame Red", "#B3211E", "metallic"], ["Titanium Grey", "#6C6F72", "metallic"]],
  peugeot: [["Pearl White", "#F1F0EA", "pearl"], ["Perla Nera Black", "#141516", "metallic"], ["Elixir Red", "#8E1B24", "metallic"], ["Selenium Grey", "#5E6064", "metallic"]],
  dacia: [["Arctic White", "#EFEFEC", "solid"], ["Pearl Black", "#1A1A1C", "metallic"], ["Dusty Khaki", "#7A7B5E", "metallic"], ["Iron Blue", "#3B4B5E", "metallic"]],
  volvo: [["Crystal White", "#EDEDE9", "pearl"], ["Onyx Black", "#121315", "metallic"], ["Denim Blue", "#3E5A78", "metallic"], ["Thunder Grey", "#5C6066", "metallic"]],
  opel: [["Jade White", "#F2F2EF", "solid"], ["Carbon Black", "#151618", "metallic"], ["Chili Red", "#B11F24", "solid"], ["Cobalt Blue", "#2D4A87", "metallic"]],
};

const ice = (fuel, engine, kw, cc, co2, options = {}) => ({ fuel, engine, kw, cc, co2, drivetrain: "fwd", transmission: "automatic", ...options });
const phev = (engine, kw, cc, battery, range, co2, options = {}) => ({ fuel: "phev", engine, kw, cc, co2, battery, range, drivetrain: "fwd", transmission: "automatic", ...options });
const ev = (engine, kw, battery, range, options = {}) => ({ fuel: "electric", engine, kw, battery, range, co2: 0, drivetrain: "fwd", transmission: "automatic", ...options });
const manual = { transmission: "manual" };
const rwd = { drivetrain: "rwd" };
const awd = { drivetrain: "awd" };

// Body names per brand override the generic name in listing titles.
export const bodyNameplates = {
  volkswagen: { estate: "Variant" },
  bmw: { estate: "Touring", cabriolet: "Convertible", hatchback: "Gran Coupé" },
  mercedes: { estate: "Estate", sedan: "Saloon" },
  audi: { estate: "Avant", hatchback: "Sportback", sedan: "Saloon" },
  skoda: { estate: "Combi" },
  peugeot: { estate: "SW" },
  opel: { estate: "Sports Tourer" },
};

const model = (brand, name, generation, launch, segment, bodies, powertrains, price, dims, extra = {}) => ({
  brand, name, generation, launch, segment, bodies, powertrains, price,
  dims: { length: dims[0], width: dims[1], height: dims[2], wheelbase: dims[3], boot: dims[4], weight: dims[5] },
  seats: 5, trims: [], upcoming: false, ...extra,
});

export const models = [
  model("volkswagen", "Golf", "Mk8", 2019, "C", ["hatchback", "estate"], [ice("petrol", "1.5 eTSI 150", 110, 1498, 128), ice("diesel", "2.0 TDI 150", 110, 1968, 118), phev("1.5 eHybrid", 150, 1498, 19.7, 143, 9), ice("petrol", "GTI 2.0 TSI 265", 195, 1984, 165)], 29900, [4282, 1789, 1491, 2631, 381, 1350], { trims: ["Life", "Style", "R-Line"] }),
  model("volkswagen", "Passat", "B9", 2023, "D", ["estate"], [ice("petrol", "1.5 eTSI 150", 110, 1498, 133), ice("diesel", "2.0 TDI 193 4MOTION", 142, 1968, 152, awd), phev("1.5 eHybrid 204", 150, 1498, 19.7, 133, 8)], 42900, [4917, 1852, 1506, 2841, 690, 1550], { trims: ["Business", "Elegance", "R-Line"] }),
  model("volkswagen", "Tiguan", "Mk3", 2024, "J", ["midsize_suv"], [ice("petrol", "1.5 eTSI 150", 110, 1498, 139), ice("diesel", "2.0 TDI 193 4MOTION", 142, 1968, 158, awd), phev("1.5 eHybrid 204", 150, 1498, 19.7, 121, 13)], 39900, [4539, 1842, 1639, 2680, 652, 1650], { trims: ["Life", "Elegance", "R-Line"] }),
  model("volkswagen", "ID.4", "MEB", 2020, "J", ["midsize_suv"], [ev("Pro 286", 210, 77, 550, rwd), ev("GTX 340", 250, 77, 515, awd)], 44990, [4584, 1852, 1631, 2771, 543, 2120], { trims: ["Pure", "Pro", "GTX"] }),
  model("volkswagen", "Multivan", "T7", 2021, "M", ["mpv"], [ice("petrol", "1.5 TSI 136", 100, 1498, 168), ice("diesel", "2.0 TDI 150", 110, 1968, 172), phev("1.4 eHybrid 218", 160, 1395, 13, 50, 33)], 51900, [4973, 1941, 1903, 3124, 469, 1950], { seats: 7, trims: ["Life", "Style", "Energetic"] }),
  model("bmw", "3 Series", "G20", 2019, "D", ["sedan", "estate"], [ice("petrol", "320i", 135, 1998, 145, rwd), ice("diesel", "320d xDrive", 140, 1995, 132, awd), phev("330e", 215, 1998, 19.5, 101, 21, rwd), ice("petrol", "M340i xDrive", 275, 2998, 194, awd)], 46900, [4713, 1827, 1440, 2851, 480, 1570], { trims: ["Advantage", "Sport Line", "M Sport"] }),
  model("bmw", "5 Series", "G60", 2023, "E", ["sedan", "estate"], [ice("petrol", "520i", 153, 1998, 139, rwd), ice("diesel", "520d", 145, 1995, 130, rwd), phev("530e", 220, 1998, 19.4, 101, 12, rwd), ev("i5 eDrive40", 250, 81.2, 582, rwd)], 59900, [5060, 1900, 1515, 2995, 520, 1800], { trims: ["Sport Line", "M Sport", "M Sport Pro"] }),
  model("bmw", "X3", "G45", 2024, "J", ["midsize_suv"], [ice("petrol", "20 xDrive", 140, 1998, 164, awd), ice("diesel", "20d xDrive", 145, 1995, 147, awd), phev("30e xDrive", 220, 1998, 19.7, 90, 16, awd)], 54900, [4755, 1920, 1660, 2865, 570, 1880], { trims: ["xLine", "M Sport", "M Sport Pro"] }),
  model("bmw", "4 Series", "G22", 2020, "D", ["coupe", "cabriolet"], [ice("petrol", "420i", 135, 1998, 150, rwd), ice("diesel", "420d", 140, 1995, 128, rwd), ice("petrol", "M440i xDrive", 275, 2998, 198, awd)], 52900, [4770, 1852, 1383, 2851, 440, 1600], { trims: ["Sport Line", "M Sport"] }),
  model("bmw", "i4", "G26", 2021, "D", ["hatchback"], [ev("eDrive35", 210, 70.2, 483, rwd), ev("eDrive40", 250, 83.9, 590, rwd), ev("M50 xDrive", 400, 83.9, 520, awd)], 56900, [4783, 1852, 1448, 2856, 470, 2050], { trims: ["Sport", "M Sport"] }),
  model("mercedes", "A-Class", "W177", 2018, "C", ["hatchback", "sedan"], [ice("petrol", "A 180", 100, 1332, 135), ice("petrol", "A 200", 120, 1332, 138), ice("diesel", "A 200 d", 110, 1950, 120), phev("A 250 e", 160, 1332, 15.6, 82, 18)], 36900, [4419, 1796, 1440, 2729, 355, 1400], { trims: ["Progressive", "AMG Line"] }),
  model("mercedes", "C-Class", "W206", 2021, "D", ["sedan", "estate"], [ice("petrol", "C 200", 150, 1999, 150, rwd), ice("diesel", "C 220 d", 145, 1993, 128, rwd), phev("C 300 e", 230, 1999, 25.4, 113, 13, rwd)], 50900, [4751, 1820, 1438, 2865, 455, 1650], { trims: ["Avantgarde", "AMG Line"] }),
  model("mercedes", "E-Class", "W214", 2023, "E", ["sedan", "estate"], [ice("petrol", "E 200", 150, 1999, 152, rwd), ice("diesel", "E 220 d", 145, 1993, 134, rwd), phev("E 300 e", 230, 1999, 25.4, 113, 11, rwd)], 62900, [4949, 1880, 1468, 2961, 540, 1850], { trims: ["Avantgarde", "AMG Line", "Exclusive"] }),
  model("mercedes", "GLC", "X254", 2022, "J", ["midsize_suv"], [ice("petrol", "GLC 200 4MATIC", 150, 1999, 179, awd), ice("diesel", "GLC 220 d 4MATIC", 145, 1993, 156, awd), phev("GLC 300 e 4MATIC", 230, 1999, 31.2, 131, 9, awd)], 60900, [4716, 1890, 1640, 2888, 620, 1950], { trims: ["Avantgarde", "AMG Line"] }),
  model("mercedes", "CLE", "C236", 2023, "D", ["coupe", "cabriolet"], [ice("petrol", "CLE 200", 150, 1999, 155, rwd), ice("diesel", "CLE 220 d", 145, 1993, 132, rwd), ice("petrol", "CLE 450 4MATIC", 280, 2999, 199, awd)], 59900, [4850, 1860, 1428, 2865, 420, 1750], { trims: ["AMG Line", "AMG Line Premium"] }),
  model("audi", "A3", "8Y", 2020, "C", ["hatchback", "sedan"], [ice("petrol", "35 TFSI", 110, 1498, 128), ice("diesel", "35 TDI", 110, 1968, 119), phev("40 TFSI e", 150, 1498, 19.7, 143, 9), ice("petrol", "S3 TFSI quattro", 245, 1984, 186, awd)], 34900, [4352, 1816, 1430, 2636, 380, 1400], { trims: ["Basis", "Advanced", "S line"] }),
  model("audi", "A5", "B9", 2016, "D", ["coupe", "cabriolet", "hatchback"], [ice("petrol", "40 TFSI", 150, 1984, 155), ice("diesel", "40 TDI quattro", 150, 1968, 140, awd), ice("petrol", "S5 TFSI quattro", 260, 2995, 196, awd)], 49900, [4697, 1846, 1371, 2765, 465, 1600], { trims: ["Advanced", "S line"] }),
  model("audi", "A6", "C8", 2018, "E", ["sedan", "estate"], [ice("diesel", "40 TDI", 150, 1968, 137), ice("petrol", "45 TFSI quattro", 195, 1984, 171, awd), phev("55 TFSI e quattro", 270, 1984, 17.9, 73, 30, awd)], 57900, [4939, 1886, 1457, 2924, 530, 1750], { trims: ["Advanced", "Design", "S line"] }),
  model("audi", "Q5", "FY", 2024, "J", ["midsize_suv"], [ice("petrol", "TFSI quattro", 150, 1984, 171, awd), ice("diesel", "TDI quattro", 150, 1968, 151, awd), phev("TFSI e quattro", 220, 1984, 25.9, 100, 14, awd)], 56900, [4717, 1900, 1652, 2820, 520, 1900], { trims: ["Advanced", "S line"] }),
  model("audi", "Q4 e-tron", "F4", 2021, "J", ["compact_suv"], [ev("45 e-tron", 210, 77, 562, rwd), ev("55 e-tron quattro", 250, 77, 515, awd)], 49900, [4588, 1865, 1632, 2764, 520, 2100], { trims: ["Advanced", "S line"] }),
  model("skoda", "Fabia", "Mk4", 2021, "B", ["hatchback"], [ice("petrol", "1.0 TSI 95", 70, 999, 113, manual), ice("petrol", "1.5 TSI 150", 110, 1498, 130)], 18900, [4108, 1780, 1459, 2564, 380, 1150], { trims: ["Essence", "Selection", "Monte Carlo"] }),
  model("skoda", "Octavia", "Mk4", 2020, "C", ["hatchback", "estate"], [ice("petrol", "1.5 TSI 150", 110, 1498, 130), ice("diesel", "2.0 TDI 150", 110, 1968, 118), ice("petrol", "RS 2.0 TSI 265", 195, 1984, 165)], 28900, [4698, 1829, 1470, 2686, 600, 1350], { trims: ["Essence", "Selection", "Sportline"] }),
  model("skoda", "Superb", "Mk4", 2023, "D", ["hatchback", "estate"], [ice("petrol", "1.5 TSI mHEV 150", 110, 1498, 135), ice("diesel", "2.0 TDI 193 4x4", 142, 1968, 140, awd), phev("1.5 TSI iV 204", 150, 1498, 25.7, 120, 8)], 41900, [4912, 1849, 1481, 2841, 645, 1550], { trims: ["Selection", "Laurin & Klement"] }),
  model("skoda", "Kodiaq", "Mk2", 2024, "J", ["large_suv"], [ice("petrol", "1.5 TSI mHEV 150", 110, 1498, 147), ice("diesel", "2.0 TDI 193 4x4", 142, 1968, 160, awd), phev("1.5 TSI iV 204", 150, 1498, 25.7, 119, 9)], 39900, [4758, 1864, 1659, 2791, 910, 1700], { seats: 7, trims: ["Selection", "Sportline", "Laurin & Klement"] }),
  model("skoda", "Enyaq", "MEB", 2020, "J", ["midsize_suv"], [ev("85", 210, 77, 580, rwd), ev("85x", 210, 77, 545, awd)], 46900, [4658, 1879, 1622, 2768, 585, 2100], { trims: ["Selection", "Sportline"] }),
  model("renault", "Clio", "Mk5", 2019, "B", ["hatchback"], [ice("petrol", "TCe 90", 67, 999, 118, manual), ice("hybrid", "E-Tech full hybrid 145", 105, 1598, 96), ice("lpg", "Eco-G 100", 74, 999, 107, manual)], 18900, [4053, 1798, 1440, 2583, 391, 1150], { trims: ["Evolution", "Techno", "Esprit Alpine"] }),
  model("renault", "Captur", "Mk2", 2019, "J", ["compact_suv"], [ice("petrol", "TCe 90", 67, 999, 125, manual), ice("hybrid", "E-Tech full hybrid 145", 105, 1598, 105), ice("lpg", "Eco-G 100", 74, 999, 118, manual)], 23900, [4239, 1797, 1575, 2639, 422, 1300], { trims: ["Evolution", "Techno", "Esprit Alpine"] }),
  model("renault", "Austral", "HJB", 2022, "J", ["midsize_suv"], [ice("petrol", "mild hybrid 160", 117, 1332, 142), ice("hybrid", "E-Tech full hybrid 200", 146, 1199, 105)], 35900, [4510, 1825, 1644, 2667, 555, 1550], { trims: ["Evolution", "Techno", "Iconic"] }),
  model("renault", "Mégane E-Tech", "BCB", 2022, "C", ["compact_suv"], [ev("EV60 220", 160, 60, 450)], 39900, [4199, 1768, 1505, 2685, 440, 1640], { trims: ["Evolution", "Techno", "Iconic"] }),
  model("renault", "Scenic E-Tech", "RJA", 2024, "C", ["midsize_suv"], [ev("EV60 170", 125, 60, 430), ev("EV87 220", 160, 87, 620)], 41900, [4470, 1864, 1571, 2785, 545, 1890], { trims: ["Evolution", "Techno", "Iconic"] }),
  model("peugeot", "208", "P21", 2019, "B", ["hatchback"], [ice("petrol", "PureTech 100", 74, 1199, 120, manual), ice("hybrid", "Hybrid 136", 100, 1199, 104), ev("E-208 156", 115, 51, 410)], 19900, [4055, 1745, 1430, 2540, 352, 1150], { trims: ["Active", "Allure", "GT"] }),
  model("peugeot", "308", "P51", 2021, "C", ["hatchback", "estate"], [ice("petrol", "PureTech 130", 96, 1199, 135), ice("diesel", "BlueHDi 130", 96, 1499, 118), phev("Plug-in Hybrid 180", 132, 1598, 12.4, 60, 26), ev("E-308 156", 115, 54, 410)], 28900, [4367, 1852, 1441, 2675, 412, 1350], { trims: ["Active", "Allure", "GT"] }),
  model("peugeot", "2008", "P24", 2019, "J", ["compact_suv"], [ice("petrol", "PureTech 130", 96, 1199, 135), ice("hybrid", "Hybrid 136", 100, 1199, 112), ev("E-2008 156", 115, 54, 406)], 25900, [4304, 1770, 1530, 2605, 434, 1250], { trims: ["Active", "Allure", "GT"] }),
  model("peugeot", "3008", "P64", 2023, "J", ["midsize_suv"], [ice("hybrid", "Hybrid 136", 100, 1199, 124), phev("Plug-in Hybrid 195", 143, 1598, 17.9, 87, 21), ev("E-3008 210", 157, 73, 525)], 36900, [4542, 1895, 1641, 2739, 520, 1600], { trims: ["Allure", "GT"] }),
  model("peugeot", "508", "R8", 2018, "D", ["hatchback", "estate"], [ice("petrol", "PureTech 130", 96, 1199, 140), phev("Plug-in Hybrid 225", 165, 1598, 12.4, 65, 28)], 44900, [4750, 1859, 1403, 2793, 487, 1500], { trims: ["Allure", "GT"] }),
  model("dacia", "Sandero", "Mk3", 2020, "B", ["hatchback"], [ice("petrol", "TCe 90", 67, 999, 120, manual), ice("lpg", "ECO-G 100", 74, 999, 108, manual)], 13900, [4088, 1848, 1499, 2604, 410, 1100], { trims: ["Essential", "Expression", "Extreme"] }),
  model("dacia", "Duster", "Mk3", 2024, "J", ["compact_suv"], [ice("petrol", "TCe 130 4x4", 96, 1199, 135, { ...manual, ...awd }), ice("hybrid", "Hybrid 140", 104, 1598, 108), ice("lpg", "ECO-G 100", 74, 999, 125, manual)], 19900, [4343, 1813, 1656, 2657, 472, 1300], { trims: ["Essential", "Expression", "Journey", "Extreme"] }),
  model("dacia", "Jogger", "RJI", 2021, "M", ["mpv"], [ice("petrol", "TCe 110", 81, 999, 130, manual), ice("hybrid", "Hybrid 140", 104, 1598, 112), ice("lpg", "ECO-G 100", 74, 999, 121, manual)], 18900, [4547, 1784, 1674, 2897, 708, 1200], { seats: 7, trims: ["Essential", "Expression", "Extreme"] }),
  model("dacia", "Spring", "BBG", 2021, "A", ["hatchback"], [ev("Electric 65", 48, 26.8, 225)], 16900, [3701, 1622, 1519, 2423, 308, 980], { seats: 4, trims: ["Expression", "Extreme"] }),
  model("dacia", "Bigster", "RJ7", 2025, "J", ["midsize_suv"], [ice("hybrid", "Hybrid 155", 114, 1798, 112), ice("petrol", "TCe 140 mild hybrid", 103, 1199, 128)], 24900, [4570, 1813, 1709, 2702, 667, 1400], { trims: ["Essential", "Expression", "Journey"] }),
  model("volvo", "XC40", "536", 2017, "J", ["compact_suv"], [ice("petrol", "B3 mild hybrid", 120, 1969, 157), ice("petrol", "B4 mild hybrid", 145, 1969, 162)], 39900, [4440, 1863, 1652, 2702, 452, 1650], { trims: ["Core", "Plus", "Ultra"] }),
  model("volvo", "XC60", "246", 2017, "J", ["midsize_suv"], [ice("petrol", "B5 AWD mild hybrid", 184, 1969, 180, awd), phev("T6 Plug-in hybrid AWD", 257, 1969, 18.8, 81, 16, awd), phev("T8 Plug-in hybrid AWD", 335, 1969, 18.8, 80, 17, awd)], 54900, [4708, 1902, 1658, 2865, 483, 1950], { trims: ["Core", "Plus", "Ultra"] }),
  model("volvo", "XC90", "256", 2014, "J", ["large_suv"], [ice("petrol", "B5 AWD mild hybrid", 184, 1969, 205, awd), phev("T8 Plug-in hybrid AWD", 335, 1969, 18.8, 71, 26, awd)], 74900, [4953, 1958, 1771, 2984, 680, 2050], { seats: 7, trims: ["Core", "Plus", "Ultra"] }),
  model("volvo", "V60", "225", 2018, "D", ["estate"], [ice("petrol", "B4 mild hybrid", 145, 1969, 155), phev("T6 Plug-in hybrid AWD", 257, 1969, 18.8, 91, 15, awd)], 49900, [4761, 1850, 1427, 2872, 529, 1750], { trims: ["Core", "Plus", "Ultra"] }),
  model("volvo", "EX30", "EX30", 2023, "J", ["compact_suv"], [ev("Single Motor Extended Range", 200, 69, 476, rwd), ev("Twin Motor Performance", 315, 69, 450, awd)], 36900, [4233, 1837, 1549, 2650, 318, 1850], { trims: ["Core", "Plus", "Ultra"] }),
  model("opel", "Corsa", "F", 2019, "B", ["hatchback"], [ice("petrol", "1.2 Turbo 100", 74, 1199, 123, manual), ice("hybrid", "Hybrid 110", 81, 1199, 104), ev("Electric 156", 115, 51, 405)], 19900, [4061, 1765, 1435, 2538, 309, 1150], { trims: ["Edition", "GS", "Ultimate"] }),
  model("opel", "Astra", "L", 2021, "C", ["hatchback", "estate"], [ice("petrol", "1.2 Turbo 130", 96, 1199, 135), ice("diesel", "1.5 Diesel 130", 96, 1499, 118), phev("Plug-in Hybrid 180", 133, 1598, 12.4, 60, 24), ev("Electric 156", 115, 54, 418)], 27900, [4374, 1860, 1441, 2675, 422, 1350], { trims: ["Edition", "GS", "Ultimate"] }),
  model("opel", "Mokka", "B", 2020, "J", ["compact_suv"], [ice("petrol", "1.2 Turbo 130", 96, 1199, 136), ice("hybrid", "Hybrid 136", 100, 1199, 112), ev("Electric 156", 115, 54, 403)], 25900, [4151, 1791, 1531, 2557, 350, 1300], { trims: ["Edition", "GS", "Ultimate"] }),
  model("opel", "Grandland", "Mk2", 2024, "J", ["midsize_suv"], [ice("hybrid", "Hybrid 136", 100, 1199, 125), phev("Plug-in Hybrid 195", 143, 1598, 17.9, 85, 20), ev("Electric 213", 157, 73, 523)], 34900, [4650, 1905, 1665, 2784, 550, 1600], { trims: ["Edition", "GS", "Ultimate"] }),
  model("opel", "Zafira Life", "K0", 2019, "M", ["mpv"], [ice("diesel", "2.0 Diesel 177", 130, 1997, 189), ev("Electric 136", 100, 75, 330)], 49900, [4956, 1920, 1890, 3275, 603, 1900], { seats: 8, trims: ["Edition", "Elegance"] }),
  // Announced models without stock yet: they demonstrate the "model has stock" rule.
  model("volkswagen", "ID. Polo", "MEB+", 2026, "B", ["hatchback"], [ev("Pro 211", 155, 52, 450)], 25000, [4053, 1816, 1530, 2600, 441, 1500], { upcoming: true }),
  model("bmw", "iX3", "NA5", 2025, "J", ["midsize_suv"], [ev("50 xDrive", 345, 108.7, 805, awd)], 68900, [4782, 1895, 1635, 2897, 520, 2360], { upcoming: true }),
  model("skoda", "Elroq", "MEB", 2024, "J", ["compact_suv"], [ev("85", 210, 77, 580, rwd)], 36900, [4488, 1884, 1625, 2765, 470, 2050], { upcoming: true }),
  model("renault", "4 E-Tech", "AmpR", 2025, "J", ["compact_suv"], [ev("Comfort Range 150", 110, 52, 409)], 29990, [4144, 1800, 1570, 2624, 420, 1520], { upcoming: true }),
];

export const stockModels = models.filter((entry) => !entry.upcoming);

export const brandByKey = Object.fromEntries(brands.map((brand) => [brand.key, brand]));
