// Demo equipment shared by the home list and the detail screen.
// Hard-coded for now; real data (and saving) comes later.

export type EquipmentStatus = "Operational" | "Needs service" | "Down";

// One maintenance task and when it's needed: "Daily", "Weekly",
// "Monthly", "Yearly", a date, or "" if not set.
export type MaintenanceTask = {
  name: string;
  when: string;
  // When it was last marked done (an ISO date-time). Not shown on the
  // task; it's only used to work out whether the task is due again.
  lastDone?: string;
};

export type Equipment = {
  id: string;
  title: string;
  completedToday: boolean;
  identifier: string;
  serialNumber: string;
  location: string;
  status: EquipmentStatus;
  tasks: MaintenanceTask[];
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
    tasks: [
      { name: "Drain tank", when: "Daily" },
      { name: "Check oil level", when: "Weekly" },
    ],
  },
  {
    id: "forklift",
    title: "Forklift",
    completedToday: false,
    identifier: "Forklift",
    serialNumber: "DEMO-01",
    location: "Warehouse",
    status: "Needs service",
    tasks: [{ name: "Check tire pressure", when: "Weekly" }],
  },
  {
    id: "generator",
    title: "Generator",
    completedToday: false,
    identifier: "Generator",
    serialNumber: "DEMO-02",
    location: "Yard",
    status: "Operational",
    tasks: [{ name: "Load test", when: "Monthly" }],
  },
  {
    id: "hvac-unit",
    title: "HVAC unit",
    completedToday: false,
    identifier: "HVAC unit",
    serialNumber: "DEMO-04",
    location: "Main office",
    status: "Down",
    tasks: [{ name: "Replace filter", when: "Monthly" }],
  },
];

export function findEquipment(id: string | undefined): Equipment | undefined {
  return EQUIPMENT.find((item) => item.id === id);
}
