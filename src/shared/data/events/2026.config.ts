import type { EventConfig } from "../types";
import { DEFAULT_DESCRIPTION } from "../../site-defaults";

const config: EventConfig = {
  name: "CascadiaJS 2026",
  year: "2026",
  dates: "June 1-2, 2026",
  venue: "Town Hall Seattle",
  location: "Seattle, WA, USA",
  logo: "/events/2026/images/icon-dark-blue.png",
  ogImage: "/images/2026/share/social-sharing-general.png",
  ogDescription: DEFAULT_DESCRIPTION,
  // The Event is over: its nav shows only the logo.
  nav: [],
  cta: { label: "SOLD OUT", href: "/2026" },
};

export default config;
