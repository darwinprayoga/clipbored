"use client"

import React from "react"

interface FontPreviewProps {
  fontFamily: string
  text?: string
  className?: string
}

export function FontPreview({
  fontFamily,
  text = "The quick brown fox jumps over the lazy dog",
  className = "",
}: FontPreviewProps) {
  // Create a style element with !important to override any other styles
  React.useEffect(() => {
    const styleId = `font-preview-${fontFamily.replace(/[^a-zA-Z0-9]/g, "-")}`
    let styleEl = document.getElementById(styleId) as HTMLStyleElement

    if (!styleEl) {
      styleEl = document.createElement("style")
      styleEl.id = styleId
      document.head.appendChild(styleEl)
    }

    styleEl.textContent = `
      .${styleId} {
        font-family: ${fontFamily} !important;
      }
    `

    return () => {
      if (styleEl && document.head.contains(styleEl)) {
        document.head.removeChild(styleEl)
      }
    }
  }, [fontFamily])

  const styleId = `font-preview-${fontFamily.replace(/[^a-zA-Z0-9]/g, "-")}`

  return <div className={`${styleId} ${className}`}>{text}</div>
}
