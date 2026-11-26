export interface ClipboardItem {
  id: string
  content: string
  timestamp: number
  type: "text" | "image"
  /** Pinned items stay at the top and are never trimmed (kept on this device only) */
  pinned?: boolean
}

export interface ClipboardProps {
  isMobile?: boolean
}
