import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Hero } from "@/components/Hero";

import { LogoMarquee } from "@/components/LogoMarquee";
import { Technologies } from "@/components/Technologies";
import { HomeArchitectures } from "@/components/refarch/HomeArchitectures";
import { HomeAgentic } from "@/components/HomeAgentic";
import { VideosCarousel } from "@/components/VideosCarousel";
import { FAQ } from "@/components/FAQ";
import { PodcastSection } from "@/components/PodcastSection";
import { Seo } from "@/components/Seo";
import { organizationJsonLd, websiteJsonLd, SITE_DESCRIPTION, SITE_URL } from "@/lib/seo";
import { upcomingEventsJsonLd } from "@/content/events";
import { HomeThisWeek } from "@/components/HomeThisWeek";
import { HomeMeetups } from "@/components/HomeMeetups";
import { HomeMasterclasses } from "@/components/HomeMasterclasses";
import { HomeOpenSourceDataEngineering } from "@/components/HomeOpenSourceDataEngineering";

const Index = () => (
  <div className="min-h-screen flex flex-col">
    <Seo
      title="Open Source Data Engineering and the Agentic Lakehouse | Open Lakehouse"
      description={SITE_DESCRIPTION}
      path="/"
      suffix={false}
      jsonLd={[organizationJsonLd, websiteJsonLd, ...upcomingEventsJsonLd(SITE_URL)]}
    />
    <SiteHeader />
    <main className="flex-1">
      {/* The community: what's happening this week and who's here. */}
      <Hero />
      <HomeThisWeek />
      <HomeMeetups />
      <PodcastSection />
      <VideosCarousel />
      {/* The projects we cover: the hinge into learning. */}
      <LogoMarquee />
      {/* Learn: start, why open, what's in the stack, what's next, how it fits together. */}
      <HomeMasterclasses />
      <HomeOpenSourceDataEngineering />
      <Technologies />
      <HomeAgentic />
      <HomeArchitectures />
      <FAQ />
    </main>
    <SiteFooter />
  </div>
);

export default Index;
