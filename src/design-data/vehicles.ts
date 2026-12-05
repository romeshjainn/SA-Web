/* Synthetic design data for the Vehicles module. Every value is fake. */

export type VehicleType = "car" | "motorcycle" | "scooter" | "truck" | "other";

export interface ServiceEntry {
  id: string;
  date: string;
  odometerKm: number;
  type: string;
  workshop: string;
  cost: number;
  notes?: string;
}

export interface VehicleExpense {
  id: string;
  date: string;
  category: "Fuel" | "Service" | "Insurance" | "Tolls" | "Parking" | "Repairs" | "Tax";
  amount: number;
  note: string;
}

export interface LinkedDoc {
  id: string;
  title: string;
  kind: "RC" | "Insurance" | "PUC" | "Invoice" | "Fitness";
  addedOn: string;
  sizeKb: number;
}

export interface Vehicle {
  id: string;
  name: string;
  type: VehicleType;
  manufacturer: string;
  model: string;
  year: number;
  colour: string;
  registrationNumber: string;
  chassisNumber: string;
  engineNumber: string;
  registrationDate: string;
  registrationValidUntil: string;
  purchase: { date: string; price: number; seller: string };
  insurance: { provider: string; policyNumber: string; start: string; expiry: string; premium: number };
  puc: { certificateNumber: string; expiry: string };
  fitnessExpiry?: string;
  odometerKm: number;
  nextService: { date: string; odometerKm: number };
  favorite: boolean;
  archived: boolean;
  notes?: string;
  service: ServiceEntry[];
  expenses: VehicleExpense[];
  documents: LinkedDoc[];
}

/** Fixed design "today" so every relative date renders the same on server and client. */
export const DESIGN_TODAY = "2026-11-26";

export const vehicleTypeLabel: Record<VehicleType, string> = {
  car: "Car",
  motorcycle: "Motorcycle",
  scooter: "Scooter",
  truck: "Truck",
  other: "Other",
};

function docs(prefix: string, reg: string): LinkedDoc[] {
  return [
    { id: `${prefix}-d1`, title: `RC — ${reg}`, kind: "RC", addedOn: "2024-02-11", sizeKb: 412 },
    { id: `${prefix}-d2`, title: "Insurance policy schedule", kind: "Insurance", addedOn: "2026-01-04", sizeKb: 880 },
    { id: `${prefix}-d3`, title: "PUC certificate", kind: "PUC", addedOn: "2026-06-18", sizeKb: 156 },
  ];
}

export const vehicles: Vehicle[] = [
  {
    id: "v-1",
    name: "Family hatchback",
    type: "car",
    manufacturer: "Example Motors",
    model: "Aster 1.2 VX",
    year: 2022,
    colour: "Pearl white",
    registrationNumber: "KA01AB0000",
    chassisNumber: "MA3EXAMPLE0000001",
    engineNumber: "K12N-EX0001",
    registrationDate: "2022-03-14",
    registrationValidUntil: "2037-03-13",
    purchase: { date: "2022-03-10", price: 742000, seller: "Northwind Auto, Bengaluru" },
    insurance: { provider: "Example General Insurance", policyNumber: "EGI-0000-4471-22", start: "2025-12-08", expiry: "2026-12-07", premium: 18450 },
    puc: { certificateNumber: "PUC-KA-000318", expiry: "2027-04-17" },
    odometerKm: 38420,
    nextService: { date: "2027-01-15", odometerKm: 40000 },
    favorite: true,
    archived: false,
    notes: "Spare key in the blue folder. Tyres rotated at 35,000 km.",
    service: [
      { id: "s1", date: "2026-07-02", odometerKm: 35110, type: "Periodic service", workshop: "Northwind Auto", cost: 6840, notes: "Oil, oil filter, air filter, tyre rotation." },
      { id: "s2", date: "2026-02-19", odometerKm: 30240, type: "Brake pads", workshop: "Example Car Care", cost: 3200 },
      { id: "s3", date: "2025-08-11", odometerKm: 25060, type: "Periodic service", workshop: "Northwind Auto", cost: 5920 },
      { id: "s4", date: "2025-01-23", odometerKm: 19880, type: "Battery replaced", workshop: "Example Car Care", cost: 5450, notes: "36-month warranty." },
      { id: "s5", date: "2024-07-30", odometerKm: 15020, type: "Periodic service", workshop: "Northwind Auto", cost: 4980 },
    ],
    expenses: [
      { id: "e1", date: "2026-11-21", category: "Fuel", amount: 3200, note: "Full tank" },
      { id: "e2", date: "2026-11-09", category: "Tolls", amount: 640, note: "Highway trip" },
      { id: "e3", date: "2026-11-02", category: "Fuel", amount: 2850, note: "" },
      { id: "e4", date: "2026-10-18", category: "Parking", amount: 300, note: "Airport, 2 days" },
      { id: "e5", date: "2026-10-05", category: "Fuel", amount: 3100, note: "" },
      { id: "e6", date: "2026-07-02", category: "Service", amount: 6840, note: "Periodic service" },
    ],
    documents: [
      ...docs("v1", "KA01AB0000"),
      { id: "v1-d4", title: "Purchase invoice", kind: "Invoice", addedOn: "2022-03-10", sizeKb: 1290 },
    ],
  },
  {
    id: "v-2",
    name: "Commuter bike",
    type: "motorcycle",
    manufacturer: "Example Two-Wheelers",
    model: "Strada 160",
    year: 2020,
    colour: "Matte grey",
    registrationNumber: "KA05XY0001",
    chassisNumber: "ME4EXAMPLE0000002",
    engineNumber: "ST160-EX0002",
    registrationDate: "2020-09-01",
    registrationValidUntil: "2035-08-31",
    purchase: { date: "2020-08-28", price: 118000, seller: "Example Two-Wheelers, Indiranagar" },
    insurance: { provider: "Northwind Insurance", policyNumber: "NWI-2W-0000-8812", start: "2025-12-10", expiry: "2026-12-09", premium: 2140 },
    puc: { certificateNumber: "PUC-KA-000927", expiry: "2026-12-02" },
    odometerKm: 41250,
    nextService: { date: "2026-12-20", odometerKm: 42000 },
    favorite: false,
    archived: false,
    service: [
      { id: "s1", date: "2026-09-12", odometerKm: 39010, type: "Periodic service", workshop: "Example Two-Wheelers", cost: 1650 },
      { id: "s2", date: "2026-04-03", odometerKm: 36220, type: "Chain set", workshop: "Example Two-Wheelers", cost: 2400 },
      { id: "s3", date: "2025-10-27", odometerKm: 33180, type: "Periodic service", workshop: "Example Two-Wheelers", cost: 1480 },
    ],
    expenses: [
      { id: "e1", date: "2026-11-19", category: "Fuel", amount: 650, note: "" },
      { id: "e2", date: "2026-11-06", category: "Fuel", amount: 600, note: "" },
      { id: "e3", date: "2026-09-12", category: "Service", amount: 1650, note: "Periodic service" },
    ],
    documents: docs("v2", "KA05XY0001"),
  },
  {
    id: "v-3",
    name: "Scooter",
    type: "scooter",
    manufacturer: "Example Electric",
    model: "Volt S2",
    year: 2024,
    colour: "Sage",
    registrationNumber: "KA03EV0002",
    chassisNumber: "MD9EXAMPLE0000003",
    engineNumber: "MTR-EX0003",
    registrationDate: "2024-01-20",
    registrationValidUntil: "2039-01-19",
    purchase: { date: "2024-01-18", price: 134500, seller: "Example Electric Experience Centre" },
    insurance: { provider: "Example General Insurance", policyNumber: "EGI-EV-0000-1190", start: "2026-01-19", expiry: "2027-01-18", premium: 3260 },
    puc: { certificateNumber: "Not required (electric)", expiry: "" },
    odometerKm: 9120,
    nextService: { date: "2027-02-10", odometerKm: 10000 },
    favorite: false,
    archived: false,
    notes: "Electric — no PUC needed.",
    service: [{ id: "s1", date: "2026-03-08", odometerKm: 6050, type: "Software update and check", workshop: "Example Electric", cost: 0 }],
    expenses: [{ id: "e1", date: "2026-11-01", category: "Parking", amount: 200, note: "Monthly office parking" }],
    documents: docs("v3", "KA03EV0002").filter((d) => d.kind !== "PUC"),
  },
  {
    id: "v-4",
    name: "Weekend SUV",
    type: "car",
    manufacturer: "Northwind Motors",
    model: "Ridge 2.0 AT",
    year: 2019,
    colour: "Forest green",
    registrationNumber: "MH12CD0003",
    chassisNumber: "MAKEXAMPLE0000004",
    engineNumber: "RD20-EX0004",
    registrationDate: "2019-05-22",
    registrationValidUntil: "2034-05-21",
    purchase: { date: "2019-05-20", price: 1585000, seller: "Northwind Motors, Pune" },
    insurance: { provider: "Northwind Insurance", policyNumber: "NWI-PC-0000-3307", start: "2025-11-20", expiry: "2026-11-19", premium: 27900 },
    puc: { certificateNumber: "PUC-MH-004412", expiry: "2027-02-28" },
    odometerKm: 72880,
    nextService: { date: "2026-11-30", odometerKm: 75000 },
    favorite: true,
    archived: false,
    service: [
      { id: "s1", date: "2026-05-16", odometerKm: 67900, type: "Periodic service", workshop: "Northwind Motors", cost: 11850 },
      { id: "s2", date: "2025-11-02", odometerKm: 62440, type: "Clutch overhaul", workshop: "Example Car Care", cost: 21400 },
      { id: "s3", date: "2025-05-09", odometerKm: 58010, type: "Periodic service", workshop: "Northwind Motors", cost: 10920 },
    ],
    expenses: [
      { id: "e1", date: "2026-11-14", category: "Fuel", amount: 5400, note: "" },
      { id: "e2", date: "2026-10-30", category: "Tax", amount: 1200, note: "Green tax" },
      { id: "e3", date: "2026-10-12", category: "Repairs", amount: 2600, note: "Wiper motor" },
    ],
    documents: docs("v4", "MH12CD0003"),
  },
  {
    id: "v-5",
    name: "Delivery van",
    type: "truck",
    manufacturer: "Example Commercial",
    model: "Cargo 1.5T",
    year: 2021,
    colour: "White",
    registrationNumber: "KA51TR0004",
    chassisNumber: "MAZEXAMPLE0000005",
    engineNumber: "CG15-EX0005",
    registrationDate: "2021-07-12",
    registrationValidUntil: "2036-07-11",
    purchase: { date: "2021-07-08", price: 965000, seller: "Example Commercial, Hosur Road" },
    insurance: { provider: "Example General Insurance", policyNumber: "EGI-CV-0000-5521", start: "2026-02-01", expiry: "2027-01-31", premium: 34100 },
    puc: { certificateNumber: "PUC-KA-007731", expiry: "2026-12-14" },
    fitnessExpiry: "2027-07-11",
    odometerKm: 118300,
    nextService: { date: "2026-12-05", odometerKm: 120000 },
    favorite: false,
    archived: false,
    service: [
      { id: "s1", date: "2026-08-20", odometerKm: 110400, type: "Periodic service", workshop: "Example Commercial", cost: 9800 },
      { id: "s2", date: "2026-03-14", odometerKm: 101200, type: "Tyres (4)", workshop: "Example Tyres", cost: 28400 },
    ],
    expenses: [
      { id: "e1", date: "2026-11-22", category: "Fuel", amount: 7600, note: "" },
      { id: "e2", date: "2026-11-15", category: "Tolls", amount: 1820, note: "" },
    ],
    documents: [
      ...docs("v5", "KA51TR0004"),
      { id: "v5-d4", title: "Fitness certificate", kind: "Fitness", addedOn: "2025-07-10", sizeKb: 310 },
    ],
  },
  {
    id: "v-6",
    name: "Old sedan",
    type: "car",
    manufacturer: "Example Motors",
    model: "Civica 1.5",
    year: 2012,
    colour: "Silver",
    registrationNumber: "DL08EF0005",
    chassisNumber: "MA1EXAMPLE0000006",
    engineNumber: "CV15-EX0006",
    registrationDate: "2012-10-03",
    registrationValidUntil: "2027-10-02",
    purchase: { date: "2012-09-29", price: 815000, seller: "Example Motors, Delhi" },
    insurance: { provider: "Northwind Insurance", policyNumber: "NWI-PC-0000-0912", start: "2026-03-01", expiry: "2027-02-28", premium: 9600 },
    puc: { certificateNumber: "PUC-DL-002201", expiry: "2027-03-06" },
    odometerKm: 151200,
    nextService: { date: "2027-03-01", odometerKm: 155000 },
    favorite: false,
    archived: true,
    notes: "Kept with parents. Registration renewal due in 2027.",
    service: [{ id: "s1", date: "2026-03-01", odometerKm: 149800, type: "Periodic service", workshop: "Example Car Care", cost: 7200 }],
    expenses: [],
    documents: docs("v6", "DL08EF0005"),
  },
];

export function daysUntil(isoDate: string, from: string = DESIGN_TODAY): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${isoDate}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}
