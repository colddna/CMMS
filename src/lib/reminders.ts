import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import { loadEquipmentList } from "@/lib/equipmentList";
import { loadAllTasks } from "@/lib/tasks";

// Whether the Reminders switch on the Settings page is on.
const REMINDERS_STORAGE_KEY = "remindersOn";

export const WEB_MESSAGE = "Reminders work on your phone.";

const IS_WEB = Platform.OS === "web";

// Android sends notifications through "channels". Newer Android (13+)
// may not show the permission prompt until the app has made one, so the
// Reminders channel is made before asking, and reminders use it.
const CHANNEL_ID = "reminders";

// Makes the channel; true if it exists. Only tried on Android. If it
// fails (Expo Go can't make channels), reminders still work: they go
// through Android's default channel instead, so a failure here never
// stops reminders from turning on.
async function ensureChannel(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Reminders",
      description: "Reminders to check your maintenance tasks",
      importance: AndroidImportance.HIGH,
    });
    return true;
  } catch (error) {
    console.warn("Couldn't make the Reminders channel:", error);
    return false;
  }
}

// The time of day each reminder goes off at, picked on the Settings page.
const TIMES_STORAGE_KEY = "reminderTimes";

export type Repeat = "Daily" | "Weekly" | "Monthly" | "Yearly";
// hour is 0–23 (0 is midnight, 13 is 1 PM); minute is 0–59.
export type ReminderTime = { hour: number; minute: number };
export type ReminderTimes = Record<Repeat, ReminderTime>;

// Until a time is picked, every reminder goes off at 9 AM.
const DEFAULT_TIMES: ReminderTimes = {
  Daily: { hour: 9, minute: 0 },
  Weekly: { hour: 9, minute: 0 },
  Monthly: { hour: 9, minute: 0 },
  Yearly: { hour: 9, minute: 0 },
};

// One reminder for each kind of repeat. Each has a fixed id, so however
// many Daily (or Weekly...) tasks there are, there's only ever one
// "check your daily tasks" reminder.
type Reminder = {
  when: Repeat;
  id: string;
  body: string;
  // Which day it goes off, in words, for the Settings page.
  day: string;
  // channelId: the Android channel to use, if it could be made.
  trigger: (
    time: ReminderTime,
    channelId?: string,
  ) => Notifications.NotificationTriggerInput;
};

const REMINDERS: Reminder[] = [
  {
    when: "Daily",
    id: "reminder-daily",
    body: "Time to check your daily tasks.",
    day: "Every day",
    trigger: (time, channelId) => ({
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      channelId,
      ...time,
    }),
  },
  {
    when: "Weekly",
    id: "reminder-weekly",
    body: "Time to check your weekly tasks.",
    day: "Mondays",
    // weekday 1 is Sunday, so 2 is Monday.
    trigger: (time, channelId) => ({
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      channelId,
      weekday: 2,
      ...time,
    }),
  },
  {
    when: "Monthly",
    id: "reminder-monthly",
    body: "Time to check your monthly tasks.",
    day: "1st of the month",
    trigger: (time, channelId) => ({
      type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
      channelId,
      day: 1,
      ...time,
    }),
  },
  {
    when: "Yearly",
    id: "reminder-yearly",
    body: "Time to check your yearly tasks.",
    day: "January 1",
    // Months count from 0, so 0 is January.
    trigger: (time, channelId) => ({
      type: Notifications.SchedulableTriggerInputTypes.YEARLY,
      channelId,
      month: 0,
      day: 1,
      ...time,
    }),
  },
];

// The four reminders, in order, for the Settings page.
export const REMINDER_SLOTS = REMINDERS.map(({ when, day }) => ({ when, day }));

// "9:00 AM", "12:30 PM".
export function formatTime({ hour, minute }: ReminderTime) {
  const period = hour < 12 ? "AM" : "PM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
}

function isTime(value: unknown): value is ReminderTime {
  if (typeof value !== "object" || value === null) return false;
  const { hour, minute } = value as Record<string, unknown>;
  return (
    Number.isInteger(hour) &&
    Number.isInteger(minute) &&
    (hour as number) >= 0 &&
    (hour as number) <= 23 &&
    (minute as number) >= 0 &&
    (minute as number) <= 59
  );
}

// The saved time for each reminder; 9 AM for any not picked yet.
export async function loadReminderTimes(): Promise<ReminderTimes> {
  const times = { ...DEFAULT_TIMES };
  try {
    const saved = await AsyncStorage.getItem(TIMES_STORAGE_KEY);
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved);
      if (typeof parsed === "object" && parsed !== null) {
        for (const when of Object.keys(DEFAULT_TIMES) as Repeat[]) {
          const time = (parsed as Record<string, unknown>)[when];
          if (isTime(time)) times[when] = time;
        }
      }
    }
  } catch (error) {
    console.warn("Couldn't load reminder times:", error);
  }
  return times;
}

// While the app is open, show a reminder only if the switch is on. A
// reminder shouldn't still be scheduled once it's off, but this makes
// sure one never shows if it is.
if (!IS_WEB) {
  Notifications.setNotificationHandler({
    handleNotification: async () => {
      const on = await loadRemindersOn();
      return {
        shouldShowBanner: on,
        shouldShowList: on,
        shouldPlaySound: on,
        shouldSetBadge: false,
      };
    },
  });
}

// Switching on and off and task changes all run one after another, so a
// task saved just before switching off can't schedule a reminder after
// the switch has cancelled them.
let queue: Promise<unknown> = Promise.resolve();
function inOrder<T>(job: () => Promise<T>): Promise<T> {
  const result = queue.then(job);
  queue = result.catch(() => undefined);
  return result;
}

export async function loadRemindersOn(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(REMINDERS_STORAGE_KEY)) === "true";
  } catch (error) {
    console.warn("Couldn't load the reminders setting:", error);
    return false;
  }
}

async function saveRemindersOn(on: boolean) {
  try {
    await AsyncStorage.setItem(REMINDERS_STORAGE_KEY, String(on));
  } catch (error) {
    console.warn("Couldn't save the reminders setting:", error);
  }
}

// Every "when" used by any task on any piece of equipment.
async function whensInUse(): Promise<Set<string>> {
  const [list, savedTasks] = await Promise.all([
    loadEquipmentList(),
    loadAllTasks(),
  ]);
  const whens = new Set<string>();
  for (const item of list) {
    for (const task of savedTasks[item.id] ?? item.tasks) {
      whens.add(task.when);
    }
  }
  return whens;
}

// Schedules one reminder for each repeat that has at least one task
// (Daily, Weekly, Monthly, Yearly), and removes reminders whose repeat
// no longer has any. A reminder that's already scheduled is left alone,
// so it's never doubled up. On web nothing is scheduled; the message
// is returned for the screen to show instead.
export async function scheduleReminder(): Promise<string | null> {
  if (IS_WEB) return WEB_MESSAGE;
  try {
    // Makes sure the channel exists (e.g. after updating the app).
    const channelId = (await ensureChannel()) ? CHANNEL_ID : undefined;
    const [whens, times, scheduled] = await Promise.all([
      whensInUse(),
      loadReminderTimes(),
      Notifications.getAllScheduledNotificationsAsync(),
    ]);
    const scheduledIds = new Set(scheduled.map((n) => n.identifier));

    for (const reminder of REMINDERS) {
      const needed = whens.has(reminder.when);
      const isScheduled = scheduledIds.has(reminder.id);
      if (needed && !isScheduled) {
        await Notifications.scheduleNotificationAsync({
          identifier: reminder.id,
          content: { title: "CMMS", body: reminder.body },
          trigger: reminder.trigger(times[reminder.when], channelId),
        });
      } else if (!needed && isScheduled) {
        await Notifications.cancelScheduledNotificationAsync(reminder.id);
      }
    }
    return null;
  } catch (error) {
    console.warn("Couldn't schedule reminders:", error);
    return "Couldn't set up reminders.";
  }
}

// After tasks change: bring reminders up to date, if they're on.
export function updateReminders() {
  return inOrder(async () => {
    if (IS_WEB || !(await loadRemindersOn())) return;
    await scheduleReminder();
  });
}

// A new time picked on the Settings page. Saves it, and if reminders are
// on, cancels that reminder and schedules it again at the new time.
export function saveReminderTime(when: Repeat, time: ReminderTime) {
  return inOrder(async () => {
    const times = await loadReminderTimes();
    times[when] = time;
    try {
      await AsyncStorage.setItem(TIMES_STORAGE_KEY, JSON.stringify(times));
    } catch (error) {
      console.warn("Couldn't save the reminder time:", error);
    }
    if (IS_WEB || !(await loadRemindersOn())) return;
    const reminder = REMINDERS.find((r) => r.when === when);
    if (!reminder) return;
    try {
      await Notifications.cancelScheduledNotificationAsync(reminder.id);
    } catch (error) {
      console.warn("Couldn't cancel the old reminder:", error);
    }
    await scheduleReminder();
  });
}

// The Settings switch turned on (after "Allow" on the pop-up). Asks the
// phone for permission every time; if it was already given, the phone
// answers straight away without showing its own prompt. Once permission
// is granted, schedules the reminders. Returns a message to show, if any.
export function turnRemindersOn(): Promise<{
  on: boolean;
  message: string | null;
}> {
  return inOrder(async () => {
    if (IS_WEB) {
      await saveRemindersOn(true);
      return { on: true, message: WEB_MESSAGE };
    }
    try {
      await ensureChannel();
      const { granted, canAskAgain } =
        await Notifications.requestPermissionsAsync();
      if (!granted) {
        return {
          on: false,
          message: canAskAgain
            ? "Reminders need permission to send notifications."
            : "Notifications are blocked for CMMS. Turn them on in your phone's settings.",
        };
      }
    } catch (error) {
      console.warn("Couldn't ask for notification permission:", error);
      return { on: false, message: "Couldn't turn on reminders." };
    }
    await saveRemindersOn(true);
    return { on: true, message: await scheduleReminder() };
  });
}

// The Settings switch turned off: save "off" first (so nothing new gets
// scheduled), then cancel every scheduled notification. All of them are
// CMMS reminders, so nothing is left to go off.
export function turnRemindersOff() {
  return inOrder(async () => {
    await saveRemindersOn(false);
    if (IS_WEB) return;
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.warn("Couldn't cancel reminders:", error);
    }
  });
}
