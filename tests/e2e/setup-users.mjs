// Creates test accounts and data for the mobile audit and e2e tests.
// Idempotent: reruns reuse the accounts, and reset test data.
import { request } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const AUTH_DIR = path.join(process.cwd(), "tests", ".auth");
fs.mkdirSync(AUTH_DIR, { recursive: true });

const PASSWORD = "ScoutTest123!";

const PEOPLE = {
  a: {
    email: "mobile.tester.a@example.com",
    name: "Avery Stone",
    age: 24,
    role: "player",
    sport: "Basketball",
    school: "Harbor State",
    state: "user-a.json",
  },
  b: {
    email: "mobile.tester.b@example.com",
    name: "Blake Mercer",
    age: 36,
    role: "coach",
    sport: "Basketball",
    school: "Harbor Prep",
    state: "user-b.json",
  },
  c: {
    email: "mobile.tester.c@example.com",
    name: "Casey Fresh",
    age: 22,
    role: "player",
    sport: "Soccer",
    school: "New School",
    state: "user-c.json",
    profile: false,
  },
};

async function api() {
  return request.newContext({ baseURL: BASE });
}

async function ensureUser(ctx, person) {
  // Try login first.
  let res = await ctx.post("/api/auth/login", {
    data: { email: person.email, password: PASSWORD },
  });
  let userId = null;
  if (res.ok()) {
    const data = await res.json();
    userId = data.user.id;
  } else {
    res = await ctx.post("/api/auth/signup", {
      data: { email: person.email, password: PASSWORD },
    });
    const data = await res.json();
    if (!res.ok()) throw new Error(`signup failed: ${JSON.stringify(data)}`);
    userId = data.user.id;
  }

  if (person.profile !== false) {
    const profileRes = await ctx.post("/api/profile", {
      data: {
        name: person.name,
        age: person.age,
        school: person.school,
        sport: person.sport,
        role: person.role,
      },
    });
    if (!profileRes.ok()) {
      throw new Error(`profile failed: ${await profileRes.text()}`);
    }
  }

  await ctx.storageState({ path: path.join(AUTH_DIR, person.state) });
  return userId;
}

async function main() {
  const ids = {};
  for (const [key, person] of Object.entries(PEOPLE)) {
    const ctx = await api();
    ids[key] = await ensureUser(ctx, person);
    await ctx.dispose();
  }

  // Seed a message from B to A so the conversation list and thread exist.
  const bCtx = await api();
  await bCtx.post("/api/auth/login", {
    data: { email: PEOPLE.b.email, password: PASSWORD },
  });
  const existing = await bCtx.get(
    `/api/messages${ids.a ? `?with=${ids.a}` : ""}`,
  );
  let hasMessage = false;
  if (existing.ok()) {
    const data = await existing.json();
    hasMessage = Array.isArray(data.messages) && data.messages.length > 0;
  }
  if (!hasMessage) {
    await bCtx.post("/api/messages", {
      data: { to: ids.a, body: "Hey Avery — saw your film, great footwork." },
    });
  }
  await bCtx.dispose();

  // Seed two posts from A if the feed has none from A.
  const aCtx = await api();
  await aCtx.post("/api/auth/login", {
    data: { email: PEOPLE.a.email, password: PASSWORD },
  });
  const postsRes = await aCtx.get("/api/posts");
  const postsData = postsRes.ok() ? await postsRes.json() : { posts: [] };
  const mine = (postsData.posts || []).filter((post) => post.author?.id === ids.a);
  if (mine.length === 0) {
    await aCtx.post("/api/posts", {
      data: { body: "Season opener this Friday. Come support the Harbor State squad." },
    });
    await aCtx.post("/api/posts", {
      data: { body: "New personal best in the 40-yard dash today." },
    });
  }
  await aCtx.dispose();

  const idsPath = path.join(AUTH_DIR, "ids.json");
  fs.writeFileSync(idsPath, JSON.stringify({ ids, password: PASSWORD }, null, 2));
  console.log(JSON.stringify({ ids, password: PASSWORD }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
