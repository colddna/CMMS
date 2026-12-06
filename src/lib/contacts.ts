import { Platform } from "react-native";

// One service contact, as listed in public/contacts.json.
export type Contact = {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
};

// The list is a file on the CMMS website (public/contacts.json). In the
// browser it's fetched from the same site the app is running on (the dev
// server or Vercel); on a phone, from the live Vercel site.
const CONTACTS_URL =
  Platform.OS === "web"
    ? "/contacts.json"
    : "https://cmms-three-phi.vercel.app/contacts.json";

// Give up after this long, so a bad connection ends in the error state
// instead of spinning forever.
const TIMEOUT = 10000;

// Keeps only entries that have every field as text.
function toContacts(value: unknown): Contact[] {
  if (!Array.isArray(value)) throw new Error("Contacts aren't a list.");
  return value.filter(
    (item): item is Contact =>
      typeof item === "object" &&
      item !== null &&
      ["id", "name", "role", "phone", "email"].every(
        (field) => typeof item[field] === "string",
      ),
  );
}

// Fetches the contact list. Throws if the site can't be reached, answers
// with an error, or sends something that isn't a list.
export async function fetchContacts(): Promise<Contact[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    // "no-store": Reload really asks the site again, not a saved copy.
    const response = await fetch(CONTACTS_URL, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Server answered ${response.status}`);
    return toContacts(await response.json());
  } finally {
    clearTimeout(timer);
  }
}
