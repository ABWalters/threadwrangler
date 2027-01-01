// Invented sample data for the web test view. Nothing here is a real person, project, host or session.
// Each thread is written the way an agent writes it: a thread, then its blocks in page order.

export type SampleBlock = { id: string; mdx: string }
export type SampleThread = { id: string; title: string; summary: string; blocks: SampleBlock[] }

export const SAMPLE_THREADS: SampleThread[] = [
  {
    id: "sample-offsite-plan",
    title: "Plan the team offsite",
    summary: "Pick a venue and a date for the spring offsite.",
    blocks: [
      {
        id: "intro",
        mdx: "## Venue options\n\nTwo venues fit the eleven people and the budget. Both have rooms for the workshops.",
      },
      {
        id: "venue",
        mdx: '<Ask question="Which venue should we book?">\n<Option id="lake" recommended>Lake house</Option>\n<Option id="city">City hotel</Option>\n</Ask>',
      },
    ],
  },
  {
    id: "sample-invoice-export",
    title: "Export invoices as CSV",
    summary: "Add a CSV download to the invoice list.",
    blocks: [
      {
        id: "progress",
        mdx: "## Progress\n\nThe export writes one row per invoice line. The download button is next.\n\n| Step | State |\n| --- | --- |\n| Column order | done |\n| Download button | in progress |\n| Tests | waiting |",
      },
      {
        id: "sample",
        mdx: '```ts\nconst header = ["invoice", "date", "amount"]\n```',
      },
    ],
  },
  {
    id: "sample-onboarding-guide",
    title: "Refresh the onboarding guide",
    summary: "Rewrite the first-week guide for new team members.",
    blocks: [
      {
        id: "summary",
        mdx: "## Done\n\nThe guide now covers the first week in order: accounts, the team channel and the first task.",
      },
    ],
  },
]

// The title of the first sample thread, which the screenshot script waits for on Home.
export const HOME_MARKER = SAMPLE_THREADS[0]?.title ?? ""
// The heading the screenshot script waits for on a thread page.
export const THREAD_MARKER = "Venue options"
