// The only file of the quiz module that knows which website this is.
import { site } from "@/content/site";

export { isLocale, type Locale } from "@/i18n/config";

export const brand = { name: site.name, logo: "/logo-ve.png", url: site.url };

/** Calendar where the report sends people (Cal.com, Calendly…). Empty: the website's contact section. */
export const bookingUrl: string = site.contact.booking;
/** The Cal.com event the quiz books, as "user/event". */
export const bookingCalendar = "ytvec/discovery";

/** Folder that receives the short links made from a quiz. */
export const linkFolder = "Quizes";

/** Address of a quiz, before the language prefix that the website adds. */
export const quizPath = (token: string) => `/q/${token}`;

/** Example page advised for the short links of a deleted quiz. */
export const unavailablePath = "/q/unavailable/";
