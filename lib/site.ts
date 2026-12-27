/**
 * SITE IDENTITY
 * The app name is set to "Scout".
 * Change the name and wordmark here — the nav, footer, assistant header,
 * and metadata all read from this file.
 */
export const site = {
  name: "Scout",
  wordmark: "Scout",
  tagline: "The professional network for athletes.",
  url: "https://example.com", // PLACEHOLDER: production domain
  email: "hello@example.com", // PLACEHOLDER: contact inbox
  nav: [
    // The active dot is a visual sample of the nav state.
    { label: "Features", href: "#features", active: true },
    { label: "AI Assistant", href: "#assistant", active: false },
    { label: "For Coaches", href: "#coaches", active: false },
    { label: "Pricing", href: "#pricing", active: false },
    { label: "FAQ", href: "#faq", active: false },
  ],
} as const;
