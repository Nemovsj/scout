export type Role = "athlete" | "coach" | "recruiter" | "trainer" | "parent";

export type Person = {
  id: string;
  name: string;
  role: Role;
  headline: string;
  location: string;
  sport?: string;
  position?: string;
  school?: string;
  gradYear?: string;
  verified?: boolean;
  minor?: boolean;
  initialsTone?: "solid" | "quiet";
};

export type Measurable = { label: string; value: string };
export type Stat = { label: string; value: string };

export type Athlete = Person & {
  divisionGoal?: string;
  measurable?: Measurable[];
  seasonStats?: Stat[];
  gpa?: number;
  testScore?: string;
  academicsVisible?: boolean;
  achievements?: { title: string; detail: string; year: string }[];
  timeline?: {
    date: string;
    title: string;
    detail: string;
    kind: "season" | "award" | "camp" | "academic";
  }[];
  highlights?: {
    id: string;
    title: string;
    duration: string;
    views: string;
    kind: "video" | "photo";
  }[];
  profileStrength?: number;
};

export type Team = {
  id: string;
  name: string;
  school: string;
  level: string;
  division: string;
  location: string;
  coachId: string;
  record: string;
  colors: string;
  roster: {
    id: string;
    name: string;
    position: string;
    year: string;
    height: string;
    hometown: string;
  }[];
  schedule: {
    id: string;
    date: string;
    opponent: string;
    venue: "Home" | "Away" | "Neutral";
    result: string;
  }[];
  announcements: { id: string; title: string; body: string; date: string }[];
  openPositions: { id: string; title: string; type: string; detail: string }[];
};

export type Event = {
  id: string;
  title: string;
  kind: "Tryout" | "Camp" | "Clinic" | "Showcase" | "Info session";
  host: string;
  hostId: string;
  date: string;
  endDate?: string;
  time: string;
  location: string;
  virtual: boolean;
  division: string;
  spots: number;
  registered: number;
  requirements: string[];
  description: string;
  price: string;
};

export type Trainer = {
  id: string;
  name: string;
  headline: string;
  location: string;
  virtual: boolean;
  specialties: string[];
  price: string;
  cadence: string;
  rating: number;
  reviews: number;
  credentials: string[];
  bio: string;
  availability: string[];
  verified: boolean;
};

export type Post = {
  id: string;
  authorId: string;
  time: string;
  body: string;
  kind: "update" | "achievement" | "tryout" | "video" | "photo";
  tags: string[];
  likes: number;
  comments: number;
  saves: number;
  achievement?: string;
  media?: { kind: "video" | "photo"; label: string; duration?: string };
  tryout?: { title: string; date: string; location: string; eventId: string };
  sponsored?: boolean;
  aiAssisted?: boolean;
};

export type Conversation = {
  id: string;
  name: string;
  kind: "direct" | "team" | "parents";
  role: string;
  minor?: boolean;
  parentVisible?: boolean;
  preview: string;
  time: string;
  unread: number;
  participants: string[];
  messages: {
    id: string;
    from: "me" | "them" | "system";
    author?: string;
    body: string;
    time: string;
    ai?: boolean;
  }[];
};

export type Notification = {
  id: string;
  group: "Today" | "Earlier";
  kind: "follow" | "tryout" | "message" | "verified" | "achievement" | "search";
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  href: string;
};

export type AssistantResult = {
  id: string;
  name: string;
  meta: string;
  why: string;
  tags: string[];
  sponsored?: boolean;
  href: string;
};
