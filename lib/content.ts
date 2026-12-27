/**
 * CONTENT SOURCE
 * Most of the page copy lives here so it can be edited without touching layout.
 * All programs, people, organizations, and figures below are clearly labeled
 * placeholders. Replace them with approved content before launch.
 */

export type RoleMockKind = "athlete" | "coach" | "recruiter" | "trainer";

export type RoleContent = {
  id: string;
  index: string;
  label: string;
  headline: { before: string; emphasis: string; after: string };
  description: string;
  bullets: string[];
  mock: RoleMockKind;
};

/**
 * PLACEHOLDER STATISTICS
 * These are illustrative layout values, not real platform data.
 * They must be replaced with verified figures before launch.
 */
export const stats = [
  { value: "1.2K", label: "Teams on the platform" },
  { value: "48K", label: "Athlete profiles" },
  { value: "3.6K", label: "Tryouts posted" },
  { value: "820", label: "Recruiters verified" },
] as const;

/**
 * PLACEHOLDER LOGO SLOTS
 * Real pilot-school and pilot-team logos are added only after written approval.
 */
export const pilotLogos = [
  { label: "Pilot school", note: "Logo slot" },
  { label: "Pilot team", note: "Logo slot" },
] as const;

export const featuresIntro = {
  eyebrow: "The platform",
  headline: {
    before: "For every side of the ",
    emphasis: "game",
    after: ".",
  },
  description:
    "Athletes, coaches, recruiters, and trainers share one verified network. Each side gets tools built for the way it actually works.",
};

export const roles: RoleContent[] = [
  {
    id: "athletes",
    index: "01",
    label: "Athletes",
    headline: {
      before: "Your whole game, in one ",
      emphasis: "place",
      after: ".",
    },
    description:
      "A verified profile for stats, film, academics, and goals, built to be found and trusted by the right programs.",
    bullets: [
      "Publish verified stats, film, and academic details",
      "Set goals and the programs you want to reach",
      "Track interest from coaches and recruiters",
    ],
    mock: "athlete",
  },
  {
    id: "coaches",
    index: "02",
    label: "Coaches",
    headline: {
      before: "Run tryouts without the ",
      emphasis: "spreadsheet",
      after: ".",
    },
    description:
      "Post tryouts, review interest, and keep your roster organized without chasing files across inboxes.",
    bullets: [
      "Post tryouts with requirements and deadlines",
      "Track applicants, statuses, and roster spots",
      "Share one team page with athletes and families",
    ],
    mock: "coach",
  },
  {
    id: "recruiters",
    index: "03",
    label: "Recruiters",
    headline: {
      before: "Search the field, not the ",
      emphasis: "inbox",
      after: ".",
    },
    description:
      "Search a verified talent pool, build shortlists, and understand fit before the first call.",
    bullets: [
      "Filter athletes by position, class, region, and academics",
      "Save shortlists and compare candidates side by side",
      "Contact athletes through compliant, verified channels",
    ],
    mock: "recruiter",
  },
  {
    id: "trainers",
    index: "04",
    label: "Trainers",
    headline: {
      before: "Turn expertise into a ",
      emphasis: "schedule",
      after: ".",
    },
    description:
      "Publish your specialties and availability, then spend less time coordinating and more time coaching.",
    bullets: [
      "Publish specialties, rates, and weekly availability",
      "Receive client requests matched to your focus",
      "Manage sessions and follow-ups in one inbox",
    ],
    mock: "trainer",
  },
];

export const assistant = {
  eyebrow: "AI Assistant",
  headline: {
    before: "Ask like a person. Search like a ",
    emphasis: "scout",
    after: ".",
  },
  description:
    "Describe the team, program, or trainer you need. The assistant reads profiles, geography, and stated preferences, then explains each match in plain language.",
  prompt: "Find me a Division 3 basketball team within 50 miles",
  reply:
    "Two programs fit your criteria. Both compete in Division 3, sit within 50 miles, and are actively recruiting guards in the 2027 class.",
  // PLACEHOLDER results. Program names and distances are illustrative only.
  results: [
    {
      name: "Northgate University",
      meta: "Division 3 · 38 miles away",
      match: "94%",
      why: "Why this matched: D3 program, open guard need, 38 miles from your ZIP.",
    },
    {
      name: "Cedar Valley College",
      meta: "Division 3 · 47 miles away",
      match: "89%",
      why: "Why this matched: D3 program, 2027 roster space, 47 miles from your ZIP.",
    },
  ],
} as const;

export const steps = [
  {
    index: "01",
    title: "Build your profile",
    body: "Add stats, film, academics, and goals. One link replaces the highlight-reel PDF and the group chat.",
  },
  {
    index: "02",
    title: "Get matched",
    body: "Describe what you want. The assistant surfaces teams, coaches, recruiters, and trainers that fit.",
  },
  {
    index: "03",
    title: "Connect safely",
    body: "Verified accounts, guardian consent, and controlled messaging keep every introduction appropriate.",
  },
] as const;

export const trustPoints = [
  {
    title: "Parental consent",
    body: "Athletes under 18 need a verified guardian linked to the account before messaging or being contacted.",
  },
  {
    title: "Verified coaches and recruiters",
    body: "Identity and organization checks are required before search or contact access is granted.",
  },
  {
    title: "Restricted adult-to-minor messaging",
    body: "Minors can only be reached through approved, logged channels. Adults cannot initiate direct messages.",
  },
  {
    title: "Data controls",
    body: "Athletes and guardians can review visibility, export their data, or delete the account at any time.",
  },
] as const;

export type PricingPlan = {
  name: string;
  price: string;
  cadence: string;
  description: string;
  features: string[];
  cta: string;
  featured?: boolean;
  badge?: string;
};

/**
 * PLACEHOLDER PRICING
 * Amounts and feature sets are illustrative and must be approved before launch.
 */
export const plans: PricingPlan[] = [
  {
    name: "Athlete",
    price: "Free",
    cadence: "",
    description: "The essentials for being seen.",
    features: [
      "Verified athlete profile",
      "Film, stats, and academic details",
      "Basic AI matching",
    ],
    cta: "Create account",
  },
  {
    name: "Athlete Pro",
    price: "$9",
    cadence: "/ month",
    description: "Deeper insight for the recruiting push.",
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
    price: "$49",
    cadence: "/ month",
    description: "Search and shortlist verified talent.",
    features: [
      "Verified recruiter access",
      "Advanced search and shortlists",
      "Contact through controlled channels",
    ],
    cta: "Request access",
  },
  {
    name: "Team",
    price: "Custom",
    cadence: "",
    description: "For schools and club programs.",
    features: [
      "Team and roster pages",
      "Tryout and applicant management",
      "Safety controls for minors",
    ],
    cta: "Talk to the team",
  },
];

export const faqs = [
  {
    question: "Is it free for athletes?",
    answer:
      "Yes. The core athlete profile is free. A Pro tier is planned for advanced insights, but the profile itself and basic matching will stay free.",
  },
  {
    question: "When does the platform launch?",
    answer:
      "We are onboarding pilot schools and teams now. New accounts get early-access invitations first.",
  },
  {
    question: "How are coaches and recruiters verified?",
    answer:
      "We check identity and organizational affiliation before granting search or contact access. The full verification process is being finalized with pilot partners.",
  },
  {
    question: "Can a parent manage an athlete's account?",
    answer:
      "Yes. Athletes under 18 require a linked guardian, and guardians can review profile visibility, messages, and data controls.",
  },
  {
    question: "What happens to my film and stats?",
    answer:
      "You control your profile. You can update what is visible, export your data, or delete your account at any time.",
  },
  {
    question: "How does the AI assistant choose matches?",
    answer:
      "It combines your stated goals with profile details such as position, location, academics, and preferences. Every result includes a short explanation, and you decide who to contact.",
  },
] as const;

export const footerColumns = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "AI Assistant", href: "#assistant" },
      { label: "Pricing", href: "#pricing" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    title: "Company",
    // PLACEHOLDER pages: these routes do not exist in the first draft.
    links: [
      { label: "About", href: "#" },
      { label: "Careers", href: "#" },
      { label: "Contact", href: "mailto:hello@example.com" },
    ],
  },
  {
    title: "Legal",
    // PLACEHOLDER legal pages. Policies require legal review before launch.
    links: [
      { label: "Privacy", href: "#" },
      { label: "Terms", href: "#" },
      { label: "Safety", href: "#safety" },
      { label: "Data controls", href: "#safety" },
    ],
  },
] as const;
