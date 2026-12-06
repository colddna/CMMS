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
};

export const EQUIPMENT: Equipment[] = [
  {
    id: "equipment",
    title: "Equipment",
    completedToday: false,
    identifier: "Compressor",
    serialNumber: "DEMO-03",
    location: "Welding shop",
    status: "Operational",
    tasks: ["Drain tank", "Check oil level"],
  },
  {
    id: "schedule",
    title: "Schedule",
    completedToday: false,
    identifier: "Forklift",
    serialNumber: "DEMO-01",
    location: "Warehouse",
    status: "Needs service",
    tasks: ["Check tire pressure"],
  },
  {
    id: "history",
    title: "History",
    completedToday: false,
    identifier: "Generator",
    serialNumber: "DEMO-02",
    location: "Yard",
    status: "Operational",
    tasks: ["Load test"],
  },
  {
    id: "settings",
    title: "Settings",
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
