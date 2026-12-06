import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { loadEquipmentList } from "@/lib/equipmentList";
import { loadAllTasks } from "@/lib/tasks";

// Whether the Reminders switch on the Settings page is on.
const REMINDERS_STORAGE_KEY = "remindersOn";

export const WEB_MESSAGE = "Reminders work on your phone.";

const IS_WEB = Platform.OS === "web";

// One reminder for each kind of repeat. Each has a fixed id, so however
// many Daily (or Weekly...) tasks there are, there's only ever one
// "check your daily tasks" reminder. All go off at 9 AM.
type Reminder = {
  when: string;
  id: string;
  body: string;
  trigger: Notifications.NotificationTriggerInput;
};

const REMINDERS: Reminder[] = [
  {
    when: "Daily",
    id: "reminder-daily",
    body: "Time to check your daily tasks.",
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 9,
      minute: 0,
    },
  },
  {
    when: "Weekly",
    id: "reminder-weekly",
    body: "Time to check your weekly tasks.",
    // Mondays (1 is Sunday).
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 2,
      hour: 9,
      minute: 0,
    },
  },
  {
    when: "Monthly",
    id: "reminder-monthly",
    body: "Time to check your monthly tasks.",
    // The 1st of each month.
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
      day: 1,
      hour: 9,
      minute: 0,
    },
  },
  {
    when: "Yearly",
    id: "reminder-yearly",
    body: "Time to check your yearly tasks.",
    // January 1st (months count from 0).
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.YEARLY,
      month: 0,
      day: 1,
      hour: 9,
      minute: 0,
    },
  },
];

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
    const [whens, scheduled] = await Promise.all([
      whensInUse(),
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
          trigger: reminder.trigger,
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
