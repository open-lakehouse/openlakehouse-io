import { Link } from "react-router-dom";
import { CalendarPlus, MapPin } from "lucide-react";
import { COMMUNITY_CHANNELS, LUMA_URL, MEETUP_GALLERY } from "@/content/community";
import { eventDateParts, eventUrl, upcomingEvents } from "@/content/events";
import { cn } from "@/lib/utils";
import { ArrowLink } from "@/components/site/ArrowLink";
import { SectionHeader } from "@/components/site/SectionHeader";

const MOSAIC_PHOTOS = MEETUP_GALLERY.slice(0, 5);

/** Meetup photos beside the upcoming events, then every place the community talks. */
export const HomeMeetups = () => {
  const events = upcomingEvents(4);
  return (
    <section id="meetups" aria-labelledby="home-meetups-heading" className="container py-20 md:py-24">
      <SectionHeader
        className="mb-8"
        eyebrow="Meet up IRL"
        title="Same people, same room."
        titleId="home-meetups-heading"
        description="Maintainers and practitioners meet in person around the world. Come say hi."
        action={<ArrowLink to="/community">More from the community</ArrowLink>}
      />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid h-[320px] grid-cols-4 grid-rows-2 gap-2 md:h-[400px]">
          {MOSAIC_PHOTOS.map((photo, i) => (
            <img
              key={photo.src}
              src={photo.src}
              alt={photo.alt}
              loading="lazy"
              className={cn("h-full w-full rounded-xl object-cover", i === 0 && "col-span-2 row-span-2")}
            />
          ))}
        </div>

        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-primary">Upcoming events</p>
          {events.length > 0 ? (
            <ul className="space-y-4">
              {events.map((event) => {
                const { month, day } = eventDateParts(event);
                return (
                  <li key={`${event.date}-${event.title}`} className="flex items-center gap-4">
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-primary/10 text-center leading-none text-primary-deep">
                      <span className="text-[10px] font-semibold uppercase">{month}</span>
                      <span className="text-xl font-bold">{day}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug">{event.title}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin aria-hidden="true" className="h-3 w-3" /> {event.location} · {event.kind}
                      </p>
                    </div>
                    <a
                      href={eventUrl(event)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 rounded-full border border-primary/40 px-3 py-1 text-xs font-semibold text-primary hover:bg-primary/10"
                    >
                      RSVP
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              The next meetups are being planned. Follow the calendar to hear first.
            </p>
          )}
          <a
            href={LUMA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <CalendarPlus aria-hidden="true" className="h-4 w-4" /> Follow the calendar on Luma
          </a>
        </div>
      </div>

      <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {COMMUNITY_CHANNELS.map(({ icon: Icon, label, detail, href }) => {
          const className =
            "flex items-center gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary/50";
          const body = (
            <>
              <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{label}</span>
                <span className="block truncate text-xs text-muted-foreground">{detail}</span>
              </span>
            </>
          );
          return (
            <li key={label}>
              {href.startsWith("/") ? (
                <Link to={href} className={className}>
                  {body}
                </Link>
              ) : (
                <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
                  {body}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
