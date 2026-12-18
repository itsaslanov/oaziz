import { GripIcon } from './AdminActionIcons';

// Shared drag handle button for the admin reorderable lists.
export default function AdminDragHandle({ label, onKeyDown, onPointerDown }) {
  return (
    <button
      type="button"
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className="inline-flex size-7 shrink-0 cursor-grab touch-none select-none items-center justify-center rounded-md text-neutral-600 transition-colors hover:bg-white/[0.05] hover:text-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F44CE]/25 active:cursor-grabbing"
      aria-label={label}
      title="Drag to reorder"
    >
      <GripIcon className="size-4" />
    </button>
  );
}
