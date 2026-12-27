// Invented threads. The lengths match real ones: a two-line title and goal, a short note.
export type Mark = "reached" | "you" | "now" | "ahead"
export type Thread = {
  title: string
  tone: "needs" | "agent" | "finished"
  status: string
  note: string
  said: string
  time: string
  goal?: string
  milestones: { text: string; mark: Mark; meta: string }[]
  server: { name: string; address?: string }
  session: string
  leftOpen?: string
  took?: string
}

const base = {
  title: "Trail maps offline: tile downloads and search",
  goal: "Maps and search work as well without a signal as they do with one",
  server: { name: "Garden shed" },
  session: "Trail maps",
}

export const waiting: Thread = {
  ...base,
  tone: "needs",
  status: "Waiting on you",
  note: "Downloads work; merge PR 23?",
  said: "Agent, 09:05",
  time: "09:05",
  milestones: [
    { text: "Downloads survive a lost signal", mark: "you", meta: "41 min" },
    { text: "Search works offline", mark: "ahead", meta: "" },
    { text: "Maps open in under a second", mark: "ahead", meta: "" },
  ],
}

export const finished: Thread = {
  ...base,
  tone: "finished",
  status: "Finished",
  note: "Maps and search work without a signal. Opening a large map still takes two seconds.",
  said: "Today, 14:20 · took 6 h",
  time: "14:20",
  took: "took 6 h",
  milestones: [
    { text: "Downloads survive a lost signal", mark: "reached", meta: "10:12" },
    { text: "Search works offline", mark: "reached", meta: "13:40" },
    { text: "Maps open in under a second", mark: "ahead", meta: "left open" },
  ],
  leftOpen: "Left open: Maps open in under a second",
}

// No goal, no milestones, and a server nobody has named.
export const bare: Thread = {
  title: "Why the sync test fails at night",
  tone: "agent",
  status: "With agent",
  note: "Two runs compared; the clocks differ",
  said: "Agent, 4 min ago",
  time: "4 min ago",
  milestones: [],
  server: { name: "Buildbox", address: "buildbox.example.net:8787" },
  session: "Sync test",
}

export const count = (t: Thread) =>
  t.milestones.length
    ? `${t.milestones.filter((m) => m.mark === "reached").length} of ${t.milestones.length}`
    : ""
