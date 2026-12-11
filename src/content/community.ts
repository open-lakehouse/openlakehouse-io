import meetup1 from "@/assets/meetups/meetup-1.jpg.asset.json";
import meetup2 from "@/assets/meetups/meetup-2.jpg.asset.json";
import meetup3 from "@/assets/meetups/meetup-3.jpg.asset.json";
import meetup4 from "@/assets/meetups/meetup-4.jpg.asset.json";
import meetup5 from "@/assets/meetups/meetup-5.jpg.asset.json";
import meetup6 from "@/assets/meetups/meetup-6.jpg.asset.json";
import meetup7 from "@/assets/meetups/meetup-7.jpg.asset.json";
import meetup8 from "@/assets/meetups/meetup-8.jpg.asset.json";
import meetup9 from "@/assets/meetups/meetup-9.jpg.asset.json";
import meetup10 from "@/assets/meetups/meetup-10.jpg.asset.json";
import meetup11 from "@/assets/meetups/meetup-11.jpg.asset.json";
import meetup12 from "@/assets/meetups/meetup-12.jpg.asset.json";
import meetup13 from "@/assets/meetups/meetup-13.jpg.asset.json";
import meetup14 from "@/assets/meetups/meetup-14.jpg.asset.json";
import { Calendar, Github, Headphones, MessageCircle, Users, Youtube, type LucideIcon } from "lucide-react";
import { SHOW } from "./podcast";

export const LUMA_URL = "https://luma.com/openlakehouseai";

export type MeetupPhoto = { src: string; alt: string };

// Hand-tuned order: alternate audience, atmosphere, portraits, detail shots
export const MEETUP_GALLERY: MeetupPhoto[] = [
  { src: meetup3.url, alt: "Open Lakehouse + AI Amsterdam — speakers with mascots" },
  { src: meetup8.url, alt: "Packed audience watching a Spark talk" },
  { src: meetup14.url, alt: "Open Lakehouse Mini Summit attendees smiling for a group photo" },
  { src: meetup9.url, alt: "Open Lakehouse Meetup stickers — Iceberg, Delta Lake, and more" },
  { src: meetup10.url, alt: "Evening dinner under string lights at an Open Lakehouse meetup" },
  { src: meetup1.url, alt: "Packed room at an Open Lakehouse meetup" },
  { src: meetup13.url, alt: "Daft talk: Your Lakehouse Has Everything You Need" },
  { src: meetup11.url, alt: "Speaker presenting Delta Lake kernel architecture" },
  { src: meetup4.url, alt: "Attendees during a session at Open Lakehouse Amsterdam" },
  { src: meetup12.url, alt: "Outdoor reception tent at night during an Open Lakehouse meetup" },
  { src: meetup2.url, alt: "Speaker presenting at an Open Lakehouse meetup" },
  { src: meetup5.url, alt: "Open Lakehouse meetup moment" },
  { src: meetup7.url, alt: "Open Lakehouse meetup moment" },
  { src: meetup6.url, alt: "Open Lakehouse meetup moment" },
];

export type CommunityChannel = { icon: LucideIcon; label: string; detail: string; href: string };

/** Where the community talks between meetups, in the order the homepage shows them. */
export const COMMUNITY_CHANNELS: CommunityChannel[] = [
  { icon: Calendar, label: "Events", detail: "Luma calendar", href: LUMA_URL },
  { icon: MessageCircle, label: "Slack", detail: "delta-users", href: "https://delta-users.slack.com/" },
  { icon: Users, label: "Reddit", detail: "r/open_lakehouse", href: "https://www.reddit.com/r/open_lakehouse/" },
  { icon: Youtube, label: "YouTube", detail: "@OpenLakehouseAI", href: SHOW.youtubeUrl },
  { icon: Github, label: "GitHub", detail: "open-lakehouse", href: "https://github.com/open-lakehouse" },
  { icon: Headphones, label: "Podcast", detail: "Spotify, Apple, RSS", href: SHOW.path },
];
