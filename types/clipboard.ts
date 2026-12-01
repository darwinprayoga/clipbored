export interface ClipboardItem {
  id: string
  content: string
  timestamp: number
  type: "text" | "image"
  /** Pinned items stay at the top and are never trimmed (kept on this device only) */
  pinned?: boolean
  /** Free-form labels for grouping clips; tagged clips are kept like pinned ones (this device only) */
  tags?: string[]
}

export interface ClipboardProps {
  isMobile?: boolean
}
