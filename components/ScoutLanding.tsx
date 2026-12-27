"use client";

/**
 * SCOUT LANDING
 * The marketing page, built on the Overstory Studio landing component
 * (components/ui/overstory-studio-landing.tsx). All copy is Scout's; the
 * canopy, palette and scroll story are the design.
 *
 * PLACEHOLDER CONTENT
 * Pilot program names, quotes, profile figures, tryout numbers and pricing
 * amounts are illustrative and must be replaced with approved content before
 * launch. The vendor photo is Adobe Stock #303147850 (free collection).
 */

import { useRouter } from "next/navigation";
import OverstoryStudioLanding, {
  type OvsCase,
  type OvsFaq,
  type OvsPlan,
  type OvsQuote,
  type OvsService,
  type OvsStat,
  type OvsStep,
} from "@/components/ui/overstory-studio-landing";
import { site } from "@/lib/site";

const links = [
  { label: "The network", href: "#about" },
  { label: "Who it is for", href: "#services" },
  { label: "Inside Scout", href: "#work" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

const manifesto = {
  kicker: "Why we built Scout",
  text: "Every athlete has a film reel, a stat sheet, a group chat, and a coach who happens to know someone. [team] We put all of it in one verified profile, [chart] so the right program can find you, and you stop hoping someone forwards your highlights. [leaf] Scout is built with schools, families and recruiters from the first line of code.",
};

// PLACEHOLDER figures, not live platform data.
const stats: OvsStat[] = [
  { value: 48, suffix: "K", label: "athlete profiles in the pilot" },
  { value: 1.2, decimals: 1, suffix: "K", label: "teams and club programs" },
  { value: 3.6, decimals: 1, suffix: "K", label: "tryouts posted" },
  { value: 820, label: "verified recruiters" },
];

const services: OvsService[] = [
  {
    title: "Athletes",
    art: "product",
    time: "Free to start",
    text: "Stats, film, academics and goals in one profile that coaches and recruiters can trust at a glance.",
    tags: ["Verified profile", "Film & stats", "Academics", "Goals & preferences"],
  },
  {
    title: "Coaches",
    art: "site",
    time: "Team tools",
    text: "Post tryouts, review interest and keep the roster organized without chasing files across inboxes.",
    tags: ["Tryouts", "Applicants", "Roster", "Team page"],
  },
  {
    title: "Recruiters",
    art: "code",
    time: "Verified access",
    text: "Search a verified talent pool, build shortlists and understand fit before the first call.",
    tags: ["Search & filters", "Shortlists", "Comparisons", "Controlled contact"],
  },
  {
    title: "Trainers",
    art: "brand",
    time: "Your schedule",
    text: "Publish specialties and availability, then spend less time coordinating and more time coaching.",
    tags: ["Specialties", "Availability", "Requests", "Sessions"],
  },
];

const work: OvsCase[] = [
  {
    client: "Profile",
    mark: "leaf",
    kind: "Athlete profile",
    title: "Every stat, every film, one link.",
    metric: "1",
    metricLabel: "link replaces the highlight-reel PDF",
    year: "Product",
    mock: "dashboard",
    tint: ["#dfe8d6", "#9fbf7a"],
    href: "/signup",
  },
  {
    client: "Assistant",
    mark: "scribe",
    kind: "AI matching",
    title: "Ask like a person. Search like a scout.",
    metric: "100%",
    metricLabel: "of matches come with a plain-language reason",
    year: "Product",
    mock: "chat",
    tint: ["#e9e2cf", "#c9a865"],
    href: "/signup",
  },
  {
    client: "Tryouts",
    mark: "slash",
    kind: "Coach tools",
    title: "Post a tryout. Fill the roster.",
    metric: "One",
    metricLabel: "page for requirements, applicants and status",
    year: "Product",
    mock: "doc",
    tint: ["#d4e0ee", "#7d9cc4"],
    href: "/signup",
  },
  {
    client: "Feed",
    mark: "venn",
    kind: "Film feed",
    title: "Scroll film, not highlight spam.",
    metric: "Every",
    metricLabel: "clip links back to a verified athlete profile",
    year: "Product",
    mock: "mobile",
    tint: ["#e6d9e4", "#b48aa8"],
    href: "/signup",
  },
];

const steps: OvsStep[] = [
  {
    name: "Seed",
    when: "Your first ten minutes",
    title: "Build your profile",
    text: "Add stats, film, academics and goals. One link replaces the highlight-reel PDF and the group chat.",
  },
  {
    name: "Sapling",
    when: "Same day",
    title: "Get matched",
    text: "Describe the team, program or trainer you need. The assistant reads profiles, geography and stated preferences, then explains every match.",
  },
  {
    name: "Branch",
    when: "When you are ready",
    title: "Connect safely",
    text: "Verified accounts, guardian consent and controlled messaging keep every introduction appropriate.",
  },
  {
    name: "Canopy",
    when: "All season",
    title: "Stay visible",
    text: "Update film and stats as the season moves. Programs see the latest version, not a forwarded copy.",
  },
];

// PLACEHOLDER quotes. Names, roles and words are invented.
const quotes: OvsQuote[] = [
  {
    quote:
      "I sent one link to twenty programs and got four replies the same week. I used to send a folder and hear nothing.",
    name: "Maya Okafor",
    role: "Basketball, 2027 class",
    mark: "leaf",
  },
  {
    quote:
      "Posting a tryout used to mean a spreadsheet, three group chats and a lot of follow-up. Now I open one page and see who is coming.",
    name: "Daniel Reyes",
    role: "Head coach, club basketball",
    mark: "slash",
  },
  {
    quote:
      "I can check position, class, academics and film before I pick up the phone. That is the whole job made easier.",
    name: "Priya Natarajan",
    role: "Recruiter, Division 3 program",
    mark: "watch",
  },
];

// PLACEHOLDER pricing. Amounts need approval before launch.
const plans: OvsPlan[] = [
  {
    name: "Athlete",
    price: 0,
    unit: "",
    text: "The essentials for being seen.",
    features: [
      "Verified athlete profile",
      "Film, stats and academics",
      "Basic AI matching",
      "Guardian controls under 18",
    ],
    cta: "Create account",
  },
  {
    name: "Athlete Pro",
    price: 9,
    quarterly: 7,
    unit: "/mo",
    text: "Deeper insight for the recruiting push.",
    features: [
      "Everything in Athlete",
      "Match insights and profile review",
      "Priority visibility with programs",
    ],
    cta: "Create account",
    featured: true,
    badge: "Planned",
  },
  {
    name: "Recruiter",
    price: 49,
    quarterly: 41,
    unit: "/mo",
    text: "Search and shortlist verified talent.",
    features: [
      "Verified recruiter access",
      "Advanced search and shortlists",
      "Controlled contact channels",
      "Saved comparisons",
    ],
    cta: "Request access",
  },
];

const faqItems: OvsFaq[] = [
  {
    q: "Is it free for athletes?",
    a: "Yes. The core athlete profile is free. A Pro tier is planned for advanced insights, but the profile itself and basic matching will stay free.",
  },
  {
    q: "When does the platform launch?",
    a: "We are onboarding pilot schools and teams now. New accounts get early-access invitations first.",
  },
  {
    q: "How are coaches and recruiters verified?",
    a: "We check identity and organizational affiliation before granting search or contact access. The full verification process is being finalized with pilot partners.",
  },
  {
    q: "Can a parent manage an athlete's account?",
    a: "Yes. Athletes under 18 require a linked guardian, and guardians can review profile visibility, messages and data controls.",
  },
  {
    q: "What happens to my film and stats?",
    a: "You control your profile. You can update what is visible, export your data, or delete your account at any time.",
  },
  {
    q: "How does the AI assistant choose matches?",
    a: "It combines your stated goals with profile details such as position, location, academics and preferences. Every result includes a short explanation, and you decide who to contact.",
  },
];

export function ScoutLanding() {
  const router = useRouter();

  return (
    <OverstoryStudioLanding
      brand={site.name}
      links={links}
      hero={{
        lead: "The professional network for",
        words: ["ATHLETES", "COACHES", "RECRUITERS", "TRAINERS"],
        tail: ".",
        trusted: "Pilot programs onboarding now",
        cue: "Scroll to rise above the noise",
      }}
      logos={[]}
      manifesto={manifesto}
      stats={stats}
      services={{
        kicker: "Who it is for",
        title: "One network, built for every side of the game.",
        text: "Athletes, coaches, recruiters and trainers share one verified place to be found, recruited and hired. Every account is the same product, shaped to the work it does.",
        items: services,
      }}
      work={{
        kicker: "Inside Scout",
        title: "The product, before the launch.",
        items: work,
        next: "Your profile, next",
      }}
      process={{
        kicker: "How it works",
        title: "From sign-up to a roster spot.",
        steps,
      }}
      quotes={quotes}
      pricing={{
        kicker: "Plans",
        title: "Free for athletes. Simple for everyone else.",
        text: "The athlete profile and basic matching stay free. Team plans for schools and club programs are available on request.",
        plans,
        quarterlyNote: "2 months free",
      }}
      faq={{
        kicker: "Questions",
        title: "What athletes and families ask first.",
        text: "Anything else, write to us. A person answers every email.",
        items: faqItems,
      }}
      cta={{
        title: "Get seen before the next tryout.",
        text: "Create an athlete profile in about ten minutes. New accounts get pilot invitations first.",
        button: "Create your account",
      }}
      footer={{
        columns: [
          {
            title: "Product",
            links: [
              { label: "The network", href: "#about" },
              { label: "Who it is for", href: "#services" },
              { label: "How it works", href: "#process" },
              { label: "Pricing", href: "#pricing" },
            ],
          },
          {
            title: "Company",
            links: [
              { label: "Contact", href: "mailto:" + site.email },
              { label: "Careers", href: "#" },
              { label: "Press kit", href: "#" },
            ],
          },
          {
            title: "Legal",
            links: [
              { label: "Privacy", href: "#" },
              { label: "Terms", href: "#" },
              { label: "Safety", href: "#contact" },
              { label: "Data controls", href: "#contact" },
            ],
          },
        ],
        city: "New York",
        timeZone: "America/New_York",
        note: "Scout is in pilot. Figures on this page are illustrative.",
      }}
      email={site.email}
      theme="light"
      onBook={() => router.push("/signup")}
    />
  );
}
