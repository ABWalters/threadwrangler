// A thread's page: the native one, or the hub's web page when Settings turns the native one off.
import type { HomeEntry } from "@threadwrangler/contract"
import { type Head, NativeThread } from "../page/NativeThread.tsx"
import { useHub, useStore } from "./hub.tsx"
import { PageView } from "./PageView.tsx"

type Props = {
  id: string
  title?: string
  // This thread's Home row, when this device has it (the native page's header while it opens).
  entry?: HomeEntry
  onHome: () => void
  onPage: (id: string, server?: string) => void
  onReading?: (reading: boolean) => void
  // Only the native page reports one; the web page shows its own.
  onHead?: (head: Head | null) => void
  // A phone's page draws its status above the title (see NativeThread).
  statusAbove?: boolean
}

export function ThreadPage({ id, onReading, onHead, entry, statusAbove, ...props }: Props) {
  const native = useStore(useHub().nativePage)
  const reading = onReading ? { onReading } : {}
  const head = onHead ? { onHead } : {}
  if (native)
    return (
      <NativeThread
        key={id}
        id={id}
        entry={entry}
        statusAbove={statusAbove}
        {...props}
        {...reading}
        {...head}
      />
    )
  return <PageView path={`/thread/${id}`} {...reading} {...props} />
}
