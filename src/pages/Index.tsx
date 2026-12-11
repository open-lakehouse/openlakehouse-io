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
import { organizationJsonLd, websiteJsonLd, SITE_DESCRIPTION } from "@/lib/seo";
import { HomeThisWeek } from "@/components/HomeThisWeek";
import { HomeMeetups } from "@/components/HomeMeetups";
import { HomeGettingStarted } from "@/components/HomeGettingStarted";
import { HomeOpenSourceDataEngineering } from "@/components/HomeOpenSourceDataEngineering";

const Index = () => (
  <div className="min-h-screen flex flex-col">
    <Seo
      title="Open Source Data Engineering and the Agentic Lakehouse | Open Lakehouse"
      description={SITE_DESCRIPTION}
      path="/"
      suffix={false}
      jsonLd={[organizationJsonLd, websiteJsonLd]}
    />
    <SiteHeader />
    <main className="flex-1">
      <Hero />
      <HomeThisWeek />
      <HomeMeetups />
      <PodcastSection />
      <LogoMarquee />
      <HomeGettingStarted />
      <Technologies />
      <HomeOpenSourceDataEngineering />
      <HomeAgentic />
      <HomeArchitectures />
      <VideosCarousel />
      <FAQ />
    </main>
    <SiteFooter />
  </div>
);

export default Index;
