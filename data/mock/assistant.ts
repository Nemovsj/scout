import type { AssistantResult, Role } from "./types";

/** Canned assistant prompts and results. Clearly labeled in the UI. */

export const assistantPrompts: Record<Role, string[]> = {
  athlete: [
    "Find me a Division II team near Austin",
    "Find a trainer who specializes in one-on-one basketball",
    "What should I put on my profile before December?",
    "Which upcoming camps fit a 2027 guard?",
  ],
  coach: [
    "Find 2027 guards within 300 miles",
    "Draft an announcement for tryout registration",
    "Which roster gaps should I address next season?",
    "Compare the last three opponents by pace",
  ],
  recruiter: [
    "Find Division II wings with a 3.5 GPA or better",
    "Who improved the most between September and November?",
    "Build a watchlist of unsigned 2027 guards",
    "Summarize this week's new profiles",
  ],
  trainer: [
    "Find basketball trainers near Austin",
    "Who is looking for one-on-one shooting work?",
    "Draft a session plan for a guard recovering from an ankle injury",
    "Which local camps need skill coaches?",
  ],
  parent: [
    "Explain what a parent-visible thread means",
    "Find upcoming tryouts for a 2029 guard",
    "What does my child's profile share with recruiters?",
    "How do I review messages from coaches?",
  ],
};

export const assistantResults: Record<Role, AssistantResult[]> = {
  athlete: [
    {
      id: "ar-1",
      name: "Ridgeline University",
      meta: "Division II · Fort Collins, CO · 780 miles",
      why: "Matches your division goal and has two open guard spots for 2027.",
      tags: ["Basketball", "2027", "Division II"],
      href: "/app/teams/ridgeline-wolves",
    },
    {
      id: "ar-2",
      name: "Northgate Open Tryout",
      meta: "Dec 3 · Austin, TX · 14 miles",
      why: "Local tryout that fits your position and graduation year.",
      tags: ["Tryout", "Nearby"],
      href: "/app/events/northgate-open-tryout",
    },
    {
      id: "ar-3",
      name: "Priya Raman",
      meta: "Guard skills · Austin, TX · Virtual available",
      why: "Specializes in one-on-one guard work and has Saturday availability.",
      tags: ["Trainer", "Verified"],
      sponsored: true,
      href: "/app/trainers/priya-raman",
    },
  ],
  coach: [
    {
      id: "cr-1",
      name: "Jordan Avery",
      meta: "Combo guard · Northgate Academy · 2027",
      why: "Fits your guard need and is within your 300-mile radius.",
      tags: ["Basketball", "3.72 GPA"],
      href: "/app/athletes/jordan-avery",
    },
    {
      id: "cr-2",
      name: "Sofia Reyes",
      meta: "Setter · Northgate Academy · 2027",
      why: "High assist rate and a verified academic record.",
      tags: ["Volleyball", "Verified"],
      href: "/app/athletes/sofia-reyes",
    },
  ],
  recruiter: [
    {
      id: "rr-1",
      name: "Maya Chen",
      meta: "Central midfielder · Harbor Point Prep · 2026",
      why: "3.91 GPA with two seasons of varsity film and a coach nomination.",
      tags: ["Soccer", "3.91 GPA"],
      href: "/app/athletes/maya-chen",
    },
    {
      id: "rr-2",
      name: "Andre Okafor",
      meta: "Edge · Summit Ridge High · 2026",
      why: "Ranks in the top group for tackles for loss among your saved search results.",
      tags: ["Football", "Verified"],
      href: "/app/athletes/andre-okafor",
    },
  ],
  trainer: [
    {
      id: "tr-1",
      name: "Austin Guard Skills Clinic",
      meta: "Nov 30 · 11 of 16 registered",
      why: "Your specialty and location match this clinic's open coaching slot.",
      tags: ["Clinic", "Nearby"],
      href: "/app/events/austin-guard-clinic",
    },
    {
      id: "tr-2",
      name: "Mateo Ortiz",
      meta: "Point guard · Northgate Academy · 2029",
      why: "Requested one-on-one ball handling work within your area.",
      tags: ["Basketball", "Minor — parent visible"],
      href: "/app/athletes/mateo-ortiz",
    },
  ],
  parent: [
    {
      id: "pr-1",
      name: "Northgate Open Tryout",
      meta: "Dec 3 · Austin, TX · Guardian consent required",
      why: "Open to your child's graduation year and requires guardian consent.",
      tags: ["Tryout", "Minor consent"],
      href: "/app/events/northgate-open-tryout",
    },
    {
      id: "pr-2",
      name: "Falcons · Parents",
      meta: "Announcement channel · 22 parents",
      why: "The channel where team travel and consent forms are posted.",
      tags: ["Team", "Parent-visible"],
      href: "/app/messages",
    },
  ],
};
