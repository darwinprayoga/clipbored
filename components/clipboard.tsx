"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { History, Pencil, AlertCircle, ImageIcon, Trash2 } from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { useToast } from "@/components/ui/use-toast"
import { useLanguage } from "@/contexts/language-context"
import { useActivity } from "@/contexts/activity-context"

interface ClipboardProps {
  isMobile?: boolean
}

interface ClipboardItem {
  id: string
  content: string
  timestamp: number
  type: "text" | "image"
}

export function Clipboard({ isMobile = false }: ClipboardProps) {
  const [currentText, setCurrentText] = useState<string>("")
  const [currentImage, setCurrentImage] = useState<string | null>(null)
  const [history, setHistory] = useState<ClipboardItem[]>([])
  const [showHistory, setShowHistory] = useState<boolean>(false)
  const [showPasteDialog, setShowPasteDialog] = useState<boolean>(false)
  const [manualPasteText, setManualPasteText] = useState<string>("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { toast } = useToast()
  const { t } = useLanguage()
  const [isEditMode, setIsEditMode] = useState<boolean>(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const { recordActivity } = useActivity()

  // Safe localStorage operations with error handling
  const safeGetItem = (key: string): string | null => {
    try {
      return localStorage.getItem(key)
    } catch (error) {
      console.error(`Error reading from localStorage: ${key}`, error)
      return null
    }
  }

  const safeSetItem = (key: string, value: string): boolean => {
    try {
      localStorage.setItem(key, value)
      return true
    } catch (error) {
      console.error(`Error writing to localStorage: ${key}`, error)
      handleLocalStorageError()
      return false
    }
  }

  const handleLocalStorageError = () => {
    try {
      // Clear all localStorage
      localStorage.clear()
      // Reload the page
      window.location.reload()
    } catch (error) {
      console.error("Failed to clear localStorage and reload", error)
      // Show a toast notification if even the recovery fails
      toast({
        title: "Storage Error",
        description: "There was an error with your local storage. Please reload the page manually.",
        variant: "destructive",
      })
    }
  }

  // Load data from localStorage on component mount
  useEffect(() => {
    try {
      const savedText = safeGetItem("clipboardText")
      if (savedText) {
        setCurrentText(savedText)
      }

      const savedImage = safeGetItem("clipboardImage")
      if (savedImage) {
        setCurrentImage(savedImage)
      }

      const savedHistory = safeGetItem("clipboardHistory")
      if (savedHistory) {
        setHistory(JSON.parse(savedHistory))
      } else {
        // Set dummy data if no history exists
        const dummyHistory = [
          { id: "1", content: "Example clipboard text 1", timestamp: Date.now() - 3600000, type: "text" },
          { id: "2", content: "Another example text", timestamp: Date.now() - 7200000, type: "text" },
        ]
        setHistory(dummyHistory)
        safeSetItem("clipboardHistory", JSON.stringify(dummyHistory))
      }

      // Load edit mode state
      const savedEditMode = safeGetItem("clipboardEditMode")
      if (savedEditMode) {
        setIsEditMode(savedEditMode === "true")
      }

      // Load history visibility state
      const savedShowHistory = safeGetItem("clipboardShowHistory")
      if (savedShowHistory) {
        setShowHistory(savedShowHistory === "true")
      }
    } catch (error) {
      console.error("Error during initialization", error)
      handleLocalStorageError()
    }
  }, [])

  // Auto-focus on textarea when history is empty
  useEffect(() => {
    // Check if history is empty and there's no current text or image
    if (history.length === 0 && !currentText && !currentImage) {
      // Set edit mode to true to enable editing
      setIsEditMode(true)
      // Focus on the textarea
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus()
        }
      }, 100) // Small delay to ensure the component is fully rendered
    }
  }, [history, currentText, currentImage])

  // Handle clicks outside the textarea to remove focus
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        textareaRef.current &&
        !textareaRef.current.contains(event.target as Node) &&
        containerRef.current &&
        containerRef.current.contains(event.target as Node) // Only handle clicks inside the container
      ) {
        // Click was inside the container but outside the textarea
        textareaRef.current.blur()
      }
    }

    // Add event listener
    document.addEventListener("mousedown", handleClickOutside)

    // Clean up
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  // Save current text to localStorage whenever it changes
  useEffect(() => {
    safeSetItem("clipboardText", currentText)
  }, [currentText])

  // Save current image to localStorage whenever it changes
  useEffect(() => {
    if (currentImage) {
      safeSetItem("clipboardImage", currentImage)
    } else {
      try {
        localStorage.removeItem("clipboardImage")
      } catch (error) {
        console.error("Error removing clipboardImage from localStorage", error)
      }
    }
  }, [currentImage])

  // Save history to localStorage whenever it changes
  useEffect(() => {
    safeSetItem("clipboardHistory", JSON.stringify(history))
  }, [history])

  // Save edit mode state whenever it changes
  useEffect(() => {
    safeSetItem("clipboardEditMode", isEditMode.toString())
  }, [isEditMode])

  // Handle paste events for both text and images
  useEffect(() => {
    const handlePasteEvent = (e: ClipboardEvent) => {
      if (!isEditMode) return

      // Check if we have image data
      if (e.clipboardData?.items) {
        for (let i = 0; i < e.clipboardData.items.length; i++) {
          const item = e.clipboardData.items[i]

          // If it's an image
          if (item.type.indexOf("image") !== -1) {
            e.preventDefault()
            const blob = item.getAsFile()
            if (blob) {
              const reader = new FileReader()
              reader.onload = (event) => {
                const imageDataUrl = event.target?.result as string
                setCurrentImage(imageDataUrl)
                setCurrentText("")
              }
              reader.readAsDataURL(blob)
              return
            }
          }
        }
      }
    }

    // Add the event listener to the container
    const container = containerRef.current
    if (container) {
      container.addEventListener("paste", handlePasteEvent)
    }

    return () => {
      if (container) {
        container.removeEventListener("paste", handlePasteEvent)
      }
    }
  }, [isEditMode, history])

  const handlePaste = async () => {
    try {
      // Try to get text from clipboard - this is more widely supported
      const text = await navigator.clipboard.readText()
      if (text) {
        addToClipboard(text)
        setCurrentImage(null)
        return
      }
    } catch (error) {
      console.log("Text clipboard access failed, trying manual paste dialog", error)
    }

    // If text paste failed or returned empty, show the manual paste dialog
    setShowPasteDialog(true)
  }

  const handleManualPaste = () => {
    if (manualPasteText.trim()) {
      addToClipboard(manualPasteText)
      setManualPasteText("")
      setShowPasteDialog(false)
    }
  }

  const addToClipboard = (text: string) => {
    setCurrentText(text)
    setCurrentImage(null)
    // History addition removed from here
  }

  const addImageToClipboard = (imageDataUrl: string) => {
    setCurrentImage(imageDataUrl)
    setCurrentText("")
    // History addition removed from here
  }

  const toggleHistory = () => {
    const newState = !showHistory
    setShowHistory(newState)
    safeSetItem("clipboardShowHistory", newState.toString())
  }

  const selectHistoryItem = (item: ClipboardItem) => {
    if (item.type === "text") {
      setCurrentText(item.content)
      setCurrentImage(null)
    } else {
      setCurrentImage(item.content)
      setCurrentText("")
    }
    setShowHistory(false)
  }

  const handleKeyboardPaste = (e: React.KeyboardEvent) => {
    // Check for Ctrl+V or Cmd+V
    if ((e.ctrlKey || e.metaKey) && e.key === "v") {
      // Let the browser handle the paste event naturally
      // We'll capture the result in the onChange event of the textarea
    }
  }

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value

    // If this is a paste operation (text length increased significantly)
    if (newText.length > currentText.length + 3) {
      // Add to history only if content is different from current
      if (newText !== currentText) {
        addToClipboard(newText)
      }
    } else {
      // Regular typing
      setCurrentText(newText)
    }
  }

  const handleClearText = () => {
    // Save current content to history before clearing
    if (currentText.trim() || currentImage) {
      const newItem: ClipboardItem = {
        id: Date.now().toString(),
        content: currentImage || currentText,
        timestamp: Date.now(),
        type: currentImage ? "image" : "text",
      }

      const updatedHistory = [newItem, ...history].slice(0, 20) // Keep only last 20 items
      setHistory(updatedHistory)

      // Record the clipboard clear activity
      recordActivity("clipboard_cleared")
    }

    // Clear the content
    setCurrentText("")
    setCurrentImage(null)

    // Focus on the textarea after clearing
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus()
      }
    }, 0)
  }

  const focusTextarea = () => {
    if (textareaRef.current) {
      textareaRef.current.focus()
    }
  }

  const deleteHistoryItem = (id: string) => {
    const updatedHistory = history.filter((item) => item.id !== id)
    setHistory(updatedHistory)
  }

  return (
    <>
      <div
        ref={containerRef}
        className={`flex flex-col border rounded-lg overflow-hidden ${isMobile ? "h-[300px]" : "h-[400px]"}`}
        tabIndex={0} // Make the container focusable to capture paste events
        onClick={() => {
          // If there's no content and edit mode is true, focus the textarea
          if (!currentText && !currentImage && isEditMode) {
            focusTextarea()
          }
        }}
      >
        <div className="flex-1 p-4 relative">
          {currentImage ? (
            <div className="h-full flex items-center justify-center overflow-auto">
              <img
                src={currentImage || "/placeholder.svg"}
                alt="Pasted image"
                className="max-w-full max-h-full object-contain"
              />
            </div>
          ) : (
            <Textarea
              ref={textareaRef}
              value={currentText}
              onChange={handleTextareaChange}
              onKeyDown={handleKeyboardPaste}
              placeholder={t("noContentPlaceholder")}
              className={`h-full resize-none border-none focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent ${
                !isEditMode ? "cursor-not-allowed" : ""
              }`}
              readOnly={!isEditMode}
            />
          )}
          <Button
            size="icon"
            variant="ghost"
            className="absolute top-2 right-2 h-6 w-6 text-primary"
            onClick={() => {
              const newEditMode = !isEditMode
              setIsEditMode(newEditMode)
              if (newEditMode) {
                // Focus the textarea when entering edit mode
                setTimeout(() => {
                  if (textareaRef.current) {
                    textareaRef.current.focus()
                  }
                }, 0)
              }
            }}
          >
            <Pencil className={`h-4 w-4 ${isEditMode ? "text-green-500" : ""}`} />
          </Button>
        </div>
        <div className="p-2 flex justify-between items-center border-t">
          <Button variant="ghost" size="sm" className="text-primary" onClick={toggleHistory}>
            <History className="h-4 w-4 mr-2" />
            {t("history")}
          </Button>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="text-destructive"
              onClick={handleClearText}
              disabled={!currentText && !currentImage}
            >
              {t("clear")}
            </Button>
            <Button
              size="sm"
              className="bg-primary hover:bg-primary text-white"
              onClick={() => {
                handlePaste()
                // Focus the textarea after pasting
                setTimeout(() => {
                  if (textareaRef.current) {
                    textareaRef.current.focus()
                  }
                }, 100)
              }}
            >
              {t("paste")}
            </Button>
          </div>
        </div>

        {showHistory && (
          <div className="border-t">
            <ScrollArea className="h-[200px]">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="p-2 hover:bg-muted cursor-pointer relative"
                  onClick={() => selectHistoryItem(item)}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="flex items-center gap-2 overflow-hidden flex-1">
                      {item.type === "image" && <ImageIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                      <div className="text-sm truncate max-w-full">
                        {item.type === "text"
                          ? item.content.length > 50
                            ? `${item.content.substring(0, 50)}...`
                            : item.content
                          : "Image"}
                      </div>
                    </div>
                    <button
                      className="p-1 rounded-full hover:bg-muted-foreground/20 flex-shrink-0 ml-2"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteHistoryItem(item.id)
                      }}
                      title="Delete from history"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{new Date(item.timestamp).toLocaleString()}</div>
                  <Separator className="my-2" />
                </div>
              ))}
            </ScrollArea>
          </div>
        )}
      </div>

      {/* Manual Paste Dialog */}
      <Dialog open={showPasteDialog} onOpenChange={setShowPasteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("manualPaste")}</DialogTitle>
            <DialogDescription>{t("manualDesc")}</DialogDescription>
          </DialogHeader>

          <div className="flex items-start gap-2 mb-4">
            <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5" />
            <p className="text-sm text-muted-foreground">{t("clipboardNote")}</p>
          </div>

          <Textarea
            value={manualPasteText}
            onChange={(e) => setManualPasteText(e.target.value)}
            placeholder="Paste your content here..."
            className="min-h-[100px]"
            autoFocus
          />

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPasteDialog(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={handleManualPaste}>{t("addToClipboard")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
