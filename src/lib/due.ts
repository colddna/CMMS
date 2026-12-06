import type { MaintenanceTask } from "@/data/equipment";

const REPEATS = ["Daily", "Weekly", "Monthly", "Yearly"];

// The start of a day (midnight), so "due" compares calendar days, not
// times: a Daily task done at 9pm is due again the next morning.
function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// The day a repeating task is next due, counted from when it was done.
function nextDueDay(when: string, lastDone: Date): Date | null {
  const day = startOfDay(lastDone);
  switch (when) {
    case "Daily":
      return new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    case "Weekly":
      return new Date(day.getFullYear(), day.getMonth(), day.getDate() + 7);
    case "Monthly":
      return new Date(day.getFullYear(), day.getMonth() + 1, day.getDate());
    case "Yearly":
      return new Date(day.getFullYear() + 1, day.getMonth(), day.getDate());
    default:
      return null;
  }
}

// A date typed into "when" by an earlier version, like "2027-01-15".
function parseDate(when: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(when.trim());
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

// Whether a task needs doing now:
// - no "when": never (it has no schedule)
// - Daily / Weekly / Monthly / Yearly: if it's never been done, or that
//   long has passed since it was last done
// - a date: once that day arrives, unless it was done on or after it
export function isDue(task: MaintenanceTask, now = new Date()): boolean {
  if (task.when === "") return false;
  const today = startOfDay(now);
  const lastDone = task.lastDone ? new Date(task.lastDone) : null;

  const date = parseDate(task.when);
  if (date) {
    if (today < date) return false;
    return !lastDone || startOfDay(lastDone) < date;
  }

  // Anything else that isn't a known repeat (old free text) has no
  // schedule the app can follow.
  if (!REPEATS.includes(task.when)) return false;
  if (!lastDone) return true;
  const next = nextDueDay(task.when, lastDone);
  return next !== null && today >= next;
}

export function countDue(tasks: MaintenanceTask[], now = new Date()) {
  return tasks.filter((task) => isDue(task, now)).length;
}
