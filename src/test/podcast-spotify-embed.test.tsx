/**
 * Spotify's player must not load until a reader asks for it: a blocked
 * open.spotify.com should never leave an empty grey box on the page.
 */
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SpotifyEmbed } from "@/components/podcast/SpotifyEmbed";

describe("SpotifyEmbed", () => {
  it("shows the art and a Listen button, and creates the iframe only on click", () => {
    const { container } = render(
      <SpotifyEmbed
        title="Show on Spotify"
        embedUrl="https://open.spotify.com/embed/show/abc"
        openUrl="https://open.spotify.com/show/abc"
        art="/art.jpg"
      />,
    );
    expect(container.querySelector("iframe")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /listen on spotify/i }));
    expect(container.querySelector("iframe")).toHaveAttribute("src", "https://open.spotify.com/embed/show/abc");
    expect(screen.getByRole("link", { name: /open the show on spotify/i })).toHaveAttribute("href", "https://open.spotify.com/show/abc");
  });
});
