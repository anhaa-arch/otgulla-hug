import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OTGULLA-HUG ♡",
    short_name: "OTGULLA-HUG",
    description: "A little universe made for two.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFF9FD",
    theme_color: "#292747",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
