"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Plus, X, Check, Archive, RotateCcw, Trash2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useLanguage } from "@/contexts/language-context"

// Update the TodoItem interface to include description and createdAt fields
interface TodoItem {
  id: string
  text: string
  description: string
  completed: boolean
  archived: boolean
  priority: string
  createdAt: number
}

export function Todo() {
  // Update the useState initialization to include the new fields
  const [todos, setTodos] = useState<TodoItem[]>([])
  const [newTaskText, setNewTaskText] = useState<string>("")
  const [isAdding, setIsAdding] = useState<boolean>(false)
  const [activeTab, setActiveTab] = useState<string>("active")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingField, setEditingField] = useState<"text" | "priority" | null>(null)
  const [editValue, setEditValue] = useState<string>("")
  const { t } = useLanguage()
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Update the useEffect that loads todos from localStorage
  useEffect(() => {
    try {
      const savedTodos = localStorage.getItem("todos")
      if (savedTodos) {
        // Check if saved todos have the new fields, if not add them
        const parsedTodos = JSON.parse(savedTodos)
        const updatedTodos = parsedTodos.map((todo: any) => ({
          ...todo,
          priority: todo.priority || "-",
          description: todo.description || "",
          createdAt: todo.createdAt || Date.now(),
        }))
        setTodos(updatedTodos)
      } else {
        // Set dummy data if no todos exist
        const dummyTodos = [
          {
            id: "1",
            text: "Lorem ipsum dolor sit amet",
            description: "This is a sample description",
            completed: true,
            archived: false,
            priority: "3",
            createdAt: Date.now() - 86400000,
          },
          {
            id: "2",
            text: "Lorem ipsum dolor sit amet",
            description: "",
            completed: true,
            archived: false,
            priority: "2",
            createdAt: Date.now() - 43200000,
          },
          {
            id: "3",
            text: "Lorem ipsum dolor sit amet",
            description: "Another sample description",
            completed: false,
            archived: false,
            priority: "1",
            createdAt: Date.now() - 21600000,
          },
          {
            id: "4",
            text: "Archived task example",
            description: "",
            completed: true,
            archived: true,
            priority: "-",
            createdAt: Date.now() - 10800000,
          },
        ]
        setTodos(dummyTodos)
        localStorage.setItem("todos", JSON.stringify(dummyTodos))
      }

      // Load active tab state
      const savedActiveTab = localStorage.getItem("todoActiveTab")
      if (savedActiveTab) {
        setActiveTab(savedActiveTab)
      }

      // Load adding state
      const savedIsAdding = localStorage.getItem("todoIsAdding")
      if (savedIsAdding) {
        setIsAdding(savedIsAdding === "true")
      }
    } catch (error) {
      console.error("Error during initialization", error)
    }
  }, [])

  // Save todos to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("todos", JSON.stringify(todos))
  }, [todos])

  // Save active tab state whenever it changes
  useEffect(() => {
    localStorage.setItem("todoActiveTab", activeTab)
  }, [activeTab])

  // Save adding state whenever it changes
  useEffect(() => {
    localStorage.setItem("todoIsAdding", isAdding.toString())
  }, [isAdding])

  // Update the addTask function to include the new fields
  const addTask = () => {
    if (newTaskText.trim()) {
      const newTodo: TodoItem = {
        id: Date.now().toString(),
        text: newTaskText,
        description: "",
        completed: false,
        archived: false,
        priority: "-", // Default priority is "-"
        createdAt: Date.now(),
      }
      setTodos([...todos, newTodo])
      setNewTaskText("")
      setIsAdding(false)
    }
  }

  const toggleComplete = (id: string) => {
    setTodos(todos.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo)))
  }

  const archiveTask = (id: string) => {
    setTodos(todos.map((todo) => (todo.id === id ? { ...todo, archived: true } : todo)))
  }

  const deleteTask = (id: string) => {
    setTodos(todos.filter((todo) => todo.id !== id))
  }

  const restoreTask = (id: string) => {
    setTodos(todos.map((todo) => (todo.id === id ? { ...todo, archived: false } : todo)))
  }

  // Start editing a field
  const startEditing = (id: string, field: "text" | "priority", value: string) => {
    setEditingId(id)
    setEditingField(field)
    setEditValue(value)
  }

  // Save edited value
  const saveEditing = () => {
    if (!editingId || !editingField) return

    if (editingField === "priority") {
      // Check if priority is a number or "-"
      if (editValue !== "-" && isNaN(Number(editValue))) {
        // If not a valid priority, cancel editing
        cancelEditing()
        return
      }

      // Check for duplicate priority
      if (editValue !== "-") {
        const hasDuplicate = todos.some(
          (todo) =>
            todo.id !== editingId && todo.priority === editValue && todo.archived === (activeTab === "archived"),
        )
        if (hasDuplicate) {
          // If duplicate found, cancel editing
          cancelEditing()
          return
        }
      }
    }

    setTodos(todos.map((todo) => (todo.id === editingId ? { ...todo, [editingField]: editValue } : todo)))
    cancelEditing()
  }

  // Cancel editing
  const cancelEditing = () => {
    setEditingId(null)
    setEditingField(null)
  }

  // Handle key press in edit mode
  const handleEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      saveEditing()
    } else if (e.key === "Escape") {
      cancelEditing()
    }
  }

  // Sort todos by priority (ascending)
  const sortedTodos = [...todos]
    .filter((todo) => (activeTab === "active" ? !todo.archived : todo.archived))
    .sort((a, b) => {
      // "-" priority should be at the bottom
      if (a.priority === "-") return 1
      if (b.priority === "-") return -1
      return Number(a.priority) - Number(b.priority)
    })

  // Add a function to update the description
  const updateDescription = (id: string, description: string) => {
    setTodos(todos.map((todo) => (todo.id === id ? { ...todo, description } : todo)))
  }

  // Add a new function to handle key presses in the description field
  const handleDescriptionKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>, id: string) => {
    // Allow Shift+Enter to create a new line
    if (e.key === "Enter" && e.shiftKey) {
      // Don't prevent default to allow the new line
      return
    } else if (e.key === "Enter" && !e.shiftKey) {
      // Prevent form submission on regular Enter
      e.preventDefault()
    }
  }

  // Add a function to auto-resize textareas
  const autoResizeTextarea = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    e.target.style.height = "auto"
    e.target.style.height = `${e.target.scrollHeight}px`
  }

  return (
    <div className="flex flex-col border rounded-lg overflow-hidden h-[400px]">
      <div className="p-2 border-b">
        <Tabs defaultValue="active" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-2">
            <TabsTrigger value="active">{t("active")}</TabsTrigger>
            <TabsTrigger value="archived">
              <Archive className="h-4 w-4 mr-2" />
              {t("archived")}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-[290px]">
          <div className="p-2">
            <table className="w-full table-fixed">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="w-10 text-center">P</th>
                  <th className="w-[calc(100%-74px)] px-1">{t("taskName")}</th>
                  <th className="w-16 text-right">{t("action")}</th>
                </tr>
              </thead>
              {/* Update the table structure in the return statement
              Replace the table body section with this updated version */}
              <tbody>
                {sortedTodos.map((todo) => (
                  <tr key={todo.id} className="border-b border-muted">
                    <td className="py-2 align-top">
                      {editingId === todo.id && editingField === "priority" ? (
                        <Input
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={saveEditing}
                          onKeyDown={handleEditKeyDown}
                          className="w-8 h-6 p-1 text-center"
                          autoFocus
                        />
                      ) : (
                        <div
                          className="cursor-pointer hover:bg-muted rounded px-1 text-center"
                          onClick={() => startEditing(todo.id, "priority", todo.priority)}
                        >
                          {todo.priority}
                        </div>
                      )}
                    </td>
                    <td className="py-2 align-top">
                      <div className="flex flex-col gap-1">
                        {editingId === todo.id && editingField === "text" ? (
                          <textarea
                            value={editValue}
                            onChange={(e) => {
                              setEditValue(e.target.value)
                              // Auto-resize the textarea
                              e.target.style.height = "auto"
                              e.target.style.height = `${e.target.scrollHeight}px`
                            }}
                            onBlur={saveEditing}
                            onKeyDown={(e) => {
                              // Allow Shift+Enter to create a new line
                              if (e.key === "Enter" && e.shiftKey) {
                                return
                              } else if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault()
                                saveEditing()
                              } else if (e.key === "Escape") {
                                cancelEditing()
                              }
                            }}
                            className="w-full min-h-[24px] p-1 rounded border border-input bg-transparent text-sm resize-none overflow-hidden"
                            autoFocus
                            rows={1}
                            ref={(el) => {
                              if (el) {
                                el.style.height = "auto"
                                el.style.height = `${el.scrollHeight}px`
                              }
                            }}
                          />
                        ) : (
                          <div
                            className="cursor-pointer hover:bg-muted rounded px-1 break-words whitespace-pre-wrap"
                            onClick={() => startEditing(todo.id, "text", todo.text)}
                          >
                            <span className={todo.completed ? "line-through text-muted-foreground" : ""}>
                              {todo.text}
                            </span>
                          </div>
                        )}

                        {/* Description textarea field */}
                        <textarea
                          value={todo.description}
                          onChange={(e) => {
                            updateDescription(todo.id, e.target.value)
                            autoResizeTextarea(e)
                          }}
                          onKeyDown={(e) => handleDescriptionKeyDown(e, todo.id)}
                          placeholder="add a description"
                          className="text-xs text-muted-foreground px-1 py-0.5 bg-transparent border-none focus:outline-none focus:ring-0 w-full resize-none overflow-hidden min-h-[20px]"
                          rows={1}
                          ref={(el) => {
                            if (el) {
                              el.style.height = "auto"
                              el.style.height = `${el.scrollHeight}px`
                            }
                          }}
                        />
                      </div>
                    </td>
                    <td className="py-2 text-right align-top">
                      <div className="flex flex-col items-end gap-1">
                        {activeTab === "active" ? (
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-red-500 flex-shrink-0"
                              onClick={() => archiveTask(todo.id)}
                              title={t("archived")}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-green-500 flex-shrink-0"
                              onClick={() => toggleComplete(todo.id)}
                              title={todo.completed ? "Mark as incomplete" : "Mark as complete"}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-1">
                            {deletingId === todo.id ? (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-red-500 flex-shrink-0"
                                  onClick={() => {
                                    deleteTask(todo.id)
                                    setDeletingId(null)
                                  }}
                                  title="Confirm Delete"
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-muted-foreground flex-shrink-0"
                                  onClick={() => setDeletingId(null)}
                                  title="Cancel"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-green-500 flex-shrink-0"
                                  onClick={() => restoreTask(todo.id)}
                                  title="Restore"
                                >
                                  <RotateCcw className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-red-500 flex-shrink-0"
                                  onClick={() => setDeletingId(todo.id)}
                                  title="Delete"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        )}

                        {/* Creation date display */}
                        <div className="text-xs text-muted-foreground">
                          {new Date(todo.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {isAdding && (
              <div className="mt-2 flex items-start gap-2">
                <textarea
                  value={newTaskText}
                  onChange={(e) => {
                    setNewTaskText(e.target.value)
                    // Auto-resize the textarea
                    e.target.style.height = "auto"
                    e.target.style.height = `${e.target.scrollHeight}px`
                  }}
                  placeholder={t("enterTask")}
                  className="flex-1 min-h-[36px] p-2 rounded-md border border-input bg-transparent text-sm resize-none overflow-hidden focus:outline-none focus:ring-1 focus:ring-ring"
                  onKeyDown={(e) => {
                    // Allow Shift+Enter to create a new line
                    if (e.key === "Enter" && e.shiftKey) {
                      return
                    } else if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      addTask()
                    }
                  }}
                  autoFocus
                  rows={1}
                  ref={(el) => {
                    if (el) {
                      el.style.height = "auto"
                      el.style.height = `${el.scrollHeight}px`
                    }
                  }}
                />
                <Button size="sm" onClick={addTask} className="mt-1">
                  {t("addTask")}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setIsAdding(false)} className="mt-1">
                  {t("cancel")}
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Update the "Add task" button section to remove the border and expand the clickable area
      Replace the existing code at the bottom of the component with this */}
      {!isAdding && activeTab === "active" && (
        <div className="p-2 flex justify-center">
          <Button variant="ghost" className="text-primary w-full" onClick={() => setIsAdding(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t("addTask")}
          </Button>
        </div>
      )}
    </div>
  )
}
