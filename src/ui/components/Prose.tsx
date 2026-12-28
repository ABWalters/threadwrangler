// The Markdown pieces beyond plain text: links, GitHub alerts, collapsible <details> and the
// footnote list. Tree.tsx picks them by node type; each takes plain props.
import { Info, Lightbulb, OctagonAlert, ShieldAlert, TriangleAlert } from "lucide-solid"
import { type Component, createMemo, For, type JSX, Show } from "solid-js"
import { Dynamic } from "solid-js/web"
import { type LinkKind, linkKind, safeHref } from "../../shared/links.ts"
import { Icon } from "./ui.tsx"
import "./Prose.css"

// A Markdown link. An unsafe address (javascript:, data:) is shown as plain text. Anchors, in-app
// paths and mail links keep the tab; every other address opens a new one.
export function Link(props: { url: string; title?: string; children: JSX.Element }) {
  const href = createMemo(() => safeHref(props.url))
  const kind = (h: string): LinkKind => {
    try {
      return linkKind(h, location.origin)
    } catch {
      return "external"
    }
  }
  return (
    <Show when={href()} fallback={<span>{props.children}</span>}>
      {(h) => {
        const external = () => kind(h()) === "external"
        return (
          <a
            class="md-link"
            href={h()}
            title={props.title || undefined}
            target={external() ? "_blank" : undefined}
            rel={external() ? "noopener noreferrer" : undefined}
            data-external={external() ? "" : undefined}
          >
            {props.children}
          </a>
        )
      }}
    </Show>
  )
}

// Each tone: a tint for the box, a straight bar inside it, and a darker icon colour (DESIGN.md,
// Markdown). The classes are whole strings so Tailwind sees them.
const ALERTS: Record<
  string,
  {
    title: string
    icon: Component<Record<string, unknown>>
    tint: string
    bar: string
    mark: string
  }
> = {
  note: {
    title: "Note",
    icon: Info,
    tint: "bg-tone-neutral",
    bar: "bg-tone-neutral-bar",
    mark: "text-tone-neutral-mark",
  },
  tip: {
    title: "Tip",
    icon: Lightbulb,
    tint: "bg-tone-done",
    bar: "bg-tone-done-bar",
    mark: "text-tone-done-mark",
  },
  important: {
    title: "Important",
    icon: ShieldAlert,
    tint: "bg-tone-attention",
    bar: "bg-tone-attention-bar",
    mark: "text-tone-attention-mark",
  },
  warning: {
    title: "Warning",
    icon: TriangleAlert,
    tint: "bg-tone-warn",
    bar: "bg-tone-warn-bar",
    mark: "text-tone-warn-mark",
  },
  caution: {
    title: "Caution",
    icon: OctagonAlert,
    tint: "bg-tone-caution",
    bar: "bg-tone-caution-bar",
    mark: "text-tone-caution-mark",
  },
}

// `> [!NOTE]` and its kin: an icon and a title, so colour is never the only cue. The bar is a
// child, not a border: a one-sided border on a rounded box bends into a crescent at each corner.
export function Alert(props: { kind: string; children: JSX.Element }) {
  const spec = () => ALERTS[props.kind] ?? (ALERTS.note as (typeof ALERTS)[string])
  return (
    <aside
      class={`relative my-3 rounded-md py-3 pr-4 pl-6 text-body text-foreground ${spec().tint}`}
      data-alert={props.kind}
      aria-label={spec().title}
    >
      <span
        aria-hidden="true"
        class={`absolute inset-y-3 left-2.5 w-0.75 rounded-full ${spec().bar}`}
      />
      <p class="mb-1 flex items-center gap-1.5 text-small font-semibold">
        <Dynamic
          component={spec().icon}
          class={`size-4 shrink-0 ${spec().mark}`}
          aria-hidden="true"
        />
        {spec().title}
      </p>
      <div class="md-alert-body [&>:first-child]:mt-0 [&>:last-child]:mb-0">{props.children}</div>
    </aside>
  )
}

// A collapsible section. It is a native <details>, so the keyboard and screen readers work as
// they do everywhere.
export function Details(props: { open: boolean; summary: JSX.Element; children: JSX.Element }) {
  return (
    <details
      class="md-details my-3 rounded-md border border-border bg-card px-4 py-2.5"
      open={props.open}
    >
      <summary class="md-summary flex cursor-pointer select-none items-center gap-2 text-body font-medium text-foreground">
        <Icon name="chev" class="md-chevron size-4 shrink-0 text-muted-foreground" />
        <span class="min-w-0 flex-1">{props.summary}</span>
      </summary>
      <div class="pt-1">{props.children}</div>
    </details>
  )
}

export function FootnoteRef(props: { n: number; id: string; target: string }) {
  return (
    <sup class="md-footnote-ref" id={props.id}>
      <a class="md-link" href={`#${props.target}`} aria-label={`Footnote ${props.n}`}>
        {props.n}
      </a>
    </sup>
  )
}

export function Footnotes(props: {
  items: { n: number; id: string; backs: string[] }[]
  render: (index: number) => JSX.Element
}) {
  return (
    <section class="md-footnotes mt-5 border-t border-border pt-2" aria-label="Footnotes">
      <ol class="ml-5 list-decimal text-small text-muted-foreground">
        <For each={props.items}>
          {(item, i) => (
            <li id={item.id} class="my-1 pl-1">
              <div class="inline">{props.render(i())}</div>
              <For each={item.backs}>
                {(back) => (
                  <a class="md-link ml-1" href={`#${back}`} aria-label="Back to the text">
                    ↩
                  </a>
                )}
              </For>
            </li>
          )}
        </For>
      </ol>
    </section>
  )
}
