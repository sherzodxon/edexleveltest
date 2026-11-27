import uz from "@/messages/uz.json";
import ru from "@/messages/ru.json";

export const locales = ["uz", "ru"] as const;
export type Locale = (typeof locales)[number];

// uz.json is the source of truth; ru.json must match its shape (checked by tsc below).
export type Messages = typeof uz;
const ruTyped: Messages = ru;

export const messages: Record<Locale, Messages> = { uz, ru: ruTyped };

export const localeLabels: Record<Locale, string> = {
  uz: "O‘zbekcha",
  ru: "Русский",
};
