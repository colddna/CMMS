// Demo equipment shared by the home list and the detail screen.
// Hard-coded for now; real data (and saving) comes later.

export type EquipmentStatus = "Operational" | "Needs service" | "Down";

export type Equipment = {
  id: string;
  title: string;
  completedToday: boolean;
  identifier: string;
  serialNumber: string;
  location: string;
  status: EquipmentStatus;
  tasks: string[];
  // The equipment's photo, once one is taken or chosen.
  photoUri?: string;
};

export const EQUIPMENT: Equipment[] = [
  {
    id: "air-compressor",
    title: "Air compressor",
    completedToday: false,
    identifier: "Compressor",
    serialNumber: "DEMO-03",
    location: "Welding shop",
    status: "Operational",
    tasks: ["Drain tank", "Check oil level"],
  },
  {
    id: "forklift",
    title: "Forklift",
    completedToday: false,
    identifier: "Forklift",
    serialNumber: "DEMO-01",
    location: "Warehouse",
    status: "Needs service",
    tasks: ["Check tire pressure"],
  },
  {
    id: "generator",
    title: "Generator",
    completedToday: false,
    identifier: "Generator",
    serialNumber: "DEMO-02",
    location: "Yard",
    status: "Operational",
    tasks: ["Load test"],
  },
  {
    id: "hvac-unit",
    title: "HVAC unit",
    completedToday: false,
    identifier: "HVAC unit",
    serialNumber: "DEMO-04",
    location: "Main office",
    status: "Down",
    tasks: ["Replace filter"],
  },
];

export function findEquipment(id: string | undefined): Equipment | undefined {
  return EQUIPMENT.find((item) => item.id === id);
}
