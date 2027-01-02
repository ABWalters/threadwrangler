import { Archive, ArchiveRestore, Clock, Ellipsis, Moon } from "lucide-solid"

const ICONS = { clock: Clock, box: Archive, more: Ellipsis, moon: Moon, restore: ArchiveRestore }

export function ShelfIcon(props: { name: keyof typeof ICONS }) {
  const Icon = ICONS[props.name]
  return <Icon size={18} aria-hidden="true" />
}
