import type { MetadataRoute } from "next";

/** Lets phones install the app. iPhone only allows notifications for installed apps. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Casa Común",
    short_name: "Casa Común",
    start_url: "/",
    display: "standalone",
    background_color: "#10181d",
    theme_color: "#10181d",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  };
}
