import { LUMA_URL } from "./community";

export type CommunityEvent = {
  title: string;
  /** Local calendar date of the event, YYYY-MM-DD. */
  date: string;
  /** "City, Region" as shown on the card. */
  location: string;
  /** ISO 3166-1 alpha-2 country code, for search listings. */
  country: string;
  kind: "Meetup" | "Livestream" | "Workshop" | "Conference";
  /** Registration page; falls back to the Luma calendar until the event is listed. */
  url?: string;
};

// Confirmed events only. Add each one once it is public, and its Luma page
// once it has one; past events drop off the homepage on the next build.
export const COMMUNITY_EVENTS: CommunityEvent[] = [
  { title: "Apache Iceberg Meetup Seattle", date: "2027-01-21", location: "Seattle, WA", country: "US", kind: "Meetup" },
  {
    title: "Open Lakehouse + AI Sunnyvale: Valentine's Edition",
    date: "2027-02-11",
    location: "Sunnyvale, CA",
    country: "US",
    kind: "Meetup",
  },
];

export const eventUrl = (event: CommunityEvent) => event.url ?? LUMA_URL;

const todayIso = () => new Date().toISOString().slice(0, 10);

export const upcomingEvents = (limit = 4) =>
  COMMUNITY_EVENTS.filter((event) => event.date >= todayIso())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limit);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2027-01-21" -> { month: "Jan", day: "21" }, without a time zone shifting the day. */
export const eventDateParts = (event: CommunityEvent) => {
  const [, month, day] = event.date.split("-");
  return { month: MONTHS[Number(month) - 1], day: String(Number(day)) };
};

/** schema.org Event entries for search; venues aren't public yet, so the address is city-level. */
export const upcomingEventsJsonLd = (siteUrl: string) =>
  upcomingEvents(10).map((event) => {
    const [locality, region] = event.location.split(",").map((part) => part.trim());
    return {
      "@context": "https://schema.org",
      "@type": "Event",
      name: event.title,
      startDate: event.date,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: {
        "@type": "Place",
        name: event.location,
        address: { "@type": "PostalAddress", addressLocality: locality, addressRegion: region, addressCountry: event.country },
      },
      organizer: { "@type": "Organization", name: "Open Lakehouse + AI", url: siteUrl },
      url: eventUrl(event),
      isAccessibleForFree: true,
    };
  });
