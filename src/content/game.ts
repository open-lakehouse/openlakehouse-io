import heroes from "@/assets/schema-and-sorcery/heroes.webp";

/**
 * Schema & Sorcery, the Open Lakehouse browser game. It lives in its own repo
 * (open-lakehouse/olai-retro-game) and Vercel project; the URL is its page with
 * openlakehouse.io's header around the game.
 */
export const GAME = {
  title: "Schema & Sorcery",
  subtitle: "Quest for the Open Lakehouse",
  description:
    "Explore the town of Lakeholme, then descend into the seven realms beneath it. Register what you find in Unity Catalog, open locked doors with grants, salt a skewed key in Apache Spark, commit a table all at once or not at all, and set a watermark for late data. Every Grimoire page you unlock lets you learn more outside the game through content on openlakehouse.io.",
  url: "https://schema-n-sorcery.openlakehouse.io/",
  /** The six heroes on the frozen lake, a 2:1 crop of the launch card without its lettering. */
  image: heroes,
  imageAlt: "Six pixel-art heroes stand on a frozen lake under the northern lights, with the lakehouse behind them.",
};
