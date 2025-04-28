"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import {
  Settings,
  Star,
  Search,
  Languages,
  Type,
  FileSlidersIcon as Slider,
  Shuffle,
  Plus,
  Check,
  Edit2,
  Trash2,
} from "lucide-react"
import { useAppTheme } from "@/contexts/theme-context"
import { useLanguage } from "@/contexts/language-context"
import { useFont } from "@/contexts/font-context"
import { useActivity } from "@/contexts/activity-context"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Label } from "@/components/ui/label"
import { Slider as SliderComponent } from "@/components/ui/slider"
import { useToast } from "@/components/ui/use-toast"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export function SettingsDrawer() {
  const [open, setOpen] = useState(false)

  // Load drawer state from localStorage on mount
  useEffect(() => {
    const savedState = localStorage.getItem("settingsDrawerOpen")
    if (savedState) {
      setOpen(savedState === "true")
    }
  }, [])

  // Save drawer state to localStorage when it changes
  useEffect(() => {
    localStorage.setItem("settingsDrawerOpen", open.toString())
  }, [open])

  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("themes")

  const {
    currentTheme,
    setCurrentTheme,
    themePresets,
    favoriteTheme,
    favorites,
    addCustomTheme,
    updateCustomTheme,
    deleteCustomTheme,
    isCustomTheme,
  } = useAppTheme()

  const { currentLanguage, setLanguage, t, availableLanguages } = useLanguage()
  const {
    currentFont,
    setFont,
    availableFonts,
    favorites: fontFavorites,
    toggleFavorite,
    fontSize,
    setFontSize,
    availableSizes,
  } = useFont()
  const { recordActivity, getLastActivity } = useActivity()
  const { toast } = useToast()

  // Custom theme creation state
  const [isCreatingTheme, setIsCreatingTheme] = useState(false)
  const [isEditingTheme, setIsEditingTheme] = useState(false)
  const [customTheme, setCustomTheme] = useState({
    name: "",
    background: "#ffffff",
    main: "#3b82f6",
    mainHover: "#2563eb",
    text: "#333333",
    subtext: "#666666",
    border: "#e5e7eb",
    card: "#f9fafb",
    accent: "#3b82f6",
  })

  // Delete confirmation state
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [themeToDelete, setThemeToDelete] = useState<string | null>(null)

  // First, add a ref to track initialization
  const initializedRef = useRef(false)

  // Restore user context on mount
  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true
      const lastTabSelected = getLastActivity("tab_selected")
      const lastSearchPerformed = getLastActivity("search_performed")

      if (lastTabSelected && lastTabSelected.details?.tabId) {
        const tabId = lastTabSelected.details.tabId
        if (tabId === "themes" || tabId === "fonts" || tabId === "language") {
          setActiveTab(tabId)
        }
      }

      if (lastSearchPerformed && lastSearchPerformed.details?.searchQuery) {
        setSearchQuery(lastSearchPerformed.details.searchQuery)
      }
    }
  }, [getLastActivity])

  useEffect(() => {
    localStorage.setItem("settingsSearchQuery", searchQuery)
  }, [searchQuery])

  // Record activity when settings dialog is opened
  useEffect(() => {
    if (open && initializedRef.current) {
      recordActivity("settings_opened")
    }
  }, [open, recordActivity])

  // Record activity when tab is changed
  const handleTabChange = (value: string) => {
    setActiveTab(value)
    recordActivity("tab_selected", { tabId: value })
  }

  // Record activity when search is performed
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value
    setSearchQuery(query)
    recordActivity("search_performed", { searchQuery: query })
  }

  const filteredPresets = themePresets.filter((preset) => preset.name.toLowerCase().includes(searchQuery.toLowerCase()))
  const favoritePresets = themePresets.filter((preset) => favorites.includes(preset.name))

  const filteredFonts = availableFonts.filter((font) => font.name.toLowerCase().includes(searchQuery.toLowerCase()))
  const favoriteFonts = availableFonts.filter((font) => fontFavorites.includes(font.name))

  // Function to generate a random color
  const generateRandomColor = () => {
    return (
      "#" +
      Math.floor(Math.random() * 16777215)
        .toString(16)
        .padStart(6, "0")
    )
  }

  // Function to generate a random theme
  const generateRandomTheme = () => {
    const mainColor = generateRandomColor()
    const mainHoverColor = adjustColorBrightness(mainColor, -20)
    const bgColor = Math.random() > 0.5 ? "#ffffff" : "#1e1e2e"
    const isDark = isColorDark(bgColor)

    setCustomTheme({
      ...customTheme,
      background: bgColor,
      main: mainColor,
      mainHover: mainHoverColor,
      text: isDark ? "#cdd6f4" : "#333333",
      subtext: isDark ? "#a6adc8" : "#666666",
      border: isDark ? "#313244" : "#e5e7eb",
      card: isDark ? "#181825" : "#f9fafb",
      accent: mainColor,
    })
  }

  // Function to adjust color brightness
  const adjustColorBrightness = (hex: string, percent: number) => {
    let r = Number.parseInt(hex.substring(1, 3), 16)
    let g = Number.parseInt(hex.substring(3, 5), 16)
    let b = Number.parseInt(hex.substring(5, 7), 16)

    r = Math.max(0, Math.min(255, r + (r * percent) / 100))
    g = Math.max(0, Math.min(255, g + (g * percent) / 100))
    b = Math.max(0, Math.min(255, b + (b * percent) / 100))

    return `#${Math.round(r).toString(16).padStart(2, "0")}${Math.round(g).toString(16).padStart(2, "0")}${Math.round(b).toString(16).padStart(2, "0")}`
  }

  // Function to determine if a color is dark
  const isColorDark = (color: string): boolean => {
    const hex = color.replace("#", "")
    const r = Number.parseInt(hex.substring(0, 2), 16) || 0
    const g = Number.parseInt(hex.substring(2, 4), 16) || 0
    const b = Number.parseInt(hex.substring(4, 6), 16) || 0

    const brightness = Math.sqrt(0.299 * (r * r) + 0.587 * (g * g) + 0.114 * (b * b))
    return brightness < 128
  }

  // Function to generate a random theme name
  const generateRandomThemeName = () => {
    const adjectives = ["cosmic", "mystic", "vibrant", "serene", "electric"]
    const nouns = ["wave", "horizon", "sunset", "dawn", "breeze"]

    const adj = adjectives[Math.floor(Math.random() * adjectives.length)]
    const noun = nouns[Math.floor(Math.random() * nouns.length)]

    return `${adj} ${noun}`
  }

  // Function to start creating a new theme
  const startCreatingTheme = () => {
    setIsCreatingTheme(true)
    setIsEditingTheme(false)
    setCustomTheme({
      name: generateRandomThemeName(),
      background: "#ffffff",
      main: "#3b82f6",
      mainHover: "#2563eb",
      text: "#333333",
      subtext: "#666666",
      border: "#e5e7eb",
      card: "#f9fafb",
      accent: "#3b82f6",
    })
  }

  // Function to start editing an existing theme
  const startEditingTheme = (theme: any) => {
    setIsCreatingTheme(true)
    setIsEditingTheme(true)
    setCustomTheme({
      name: theme.name,
      background: theme.background,
      main: theme.main,
      mainHover: theme.mainHover,
      text: theme.text,
      subtext: theme.subtext,
      border: theme.border,
      card: theme.card,
      accent: theme.accent,
    })
  }

  // Function to save the custom theme
  const saveCustomTheme = () => {
    if (customTheme.name.trim() === "") {
      setCustomTheme({
        ...customTheme,
        name: generateRandomThemeName(),
      })
      return
    }

    if (isEditingTheme) {
      updateCustomTheme(customTheme)
      toast({
        title: "Theme updated",
        description: `The theme "${customTheme.name}" has been updated.`,
      })
    } else {
      addCustomTheme(customTheme)
      toast({
        title: "Theme created",
        description: `The theme "${customTheme.name}" has been created.`,
      })
    }

    setIsCreatingTheme(false)
    setIsEditingTheme(false)
  }

  // Function to confirm theme deletion
  const confirmDeleteTheme = (name: string) => {
    setThemeToDelete(name)
    setDeleteConfirmOpen(true)
  }

  // Function to handle theme deletion
  const handleDeleteTheme = () => {
    if (themeToDelete) {
      deleteCustomTheme(themeToDelete)
      toast({
        title: "Theme deleted",
        description: `The theme "${themeToDelete}" has been deleted.`,
      })
      setThemeToDelete(null)
    }
    setDeleteConfirmOpen(false)
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button variant="ghost" size="icon" className="text-primary">
          <Settings className="h-5 w-5" />
          <span className="sr-only">Settings</span>
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-md">
          <DrawerHeader>
            <DrawerTitle>Application Settings</DrawerTitle>
            <DrawerDescription>Customize your application preferences</DrawerDescription>
          </DrawerHeader>

          <Tabs defaultValue={activeTab} value={activeTab} onValueChange={handleTabChange} className="px-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="themes">
                <Star className="h-4 w-4 mr-2" />
                {t("allThemes")}
              </TabsTrigger>
              <TabsTrigger value="fonts">
                <Type className="h-4 w-4 mr-2" />
                Fonts
              </TabsTrigger>
              <TabsTrigger value="language">
                <Languages className="h-4 w-4 mr-2" />
                {t("language")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="themes" className="mt-4">
              {isCreatingTheme ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium">{isEditingTheme ? "Edit Theme" : "Create Custom Theme"}</h3>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        generateRandomTheme()
                        setCustomTheme((prev) => ({
                          ...prev,
                          name: generateRandomThemeName(),
                        }))
                      }}
                      className="flex items-center gap-1"
                    >
                      <Shuffle className="h-4 w-4" />
                      Randomize
                    </Button>
                  </div>

                  <div className="mt-4">
                    <Label htmlFor="theme-name" className="text-sm font-medium">
                      Theme Name
                    </Label>
                    <Input
                      id="theme-name"
                      value={customTheme.name}
                      onChange={(e) => setCustomTheme({ ...customTheme, name: e.target.value })}
                      placeholder="Theme name"
                      className="mt-1"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="background-color">Background</Label>
                      <div className="flex space-x-2">
                        <div className="w-6 h-6 rounded border" style={{ backgroundColor: customTheme.background }} />
                        <Input
                          id="background-color"
                          value={customTheme.background}
                          onChange={(e) => setCustomTheme({ ...customTheme, background: e.target.value })}
                          className="flex-1"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="main-color">Main Color</Label>
                      <div className="flex space-x-2">
                        <div className="w-6 h-6 rounded border" style={{ backgroundColor: customTheme.main }} />
                        <Input
                          id="main-color"
                          value={customTheme.main}
                          onChange={(e) =>
                            setCustomTheme({ ...customTheme, main: e.target.value, accent: e.target.value })
                          }
                          className="flex-1"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsCreatingTheme(false)
                        setIsEditingTheme(false)
                      }}
                    >
                      Cancel
                    </Button>
                    <Button onClick={saveCustomTheme}>{isEditingTheme ? "Update Theme" : "Save Theme"}</Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-4 relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder={t("searchThemes")}
                      value={searchQuery}
                      onChange={handleSearchChange}
                      className="pl-8 pr-[130px]"
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={startCreatingTheme}
                      className="absolute right-[2px] top-[2px] flex items-center gap-1"
                    >
                      <Plus className="h-4 w-4" />
                      Create Theme
                    </Button>
                  </div>

                  <Tabs defaultValue="all">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="all">{t("allThemes")}</TabsTrigger>
                      <TabsTrigger value="favorites">{t("favorites")}</TabsTrigger>
                    </TabsList>

                    <TabsContent value="all" className="mt-2">
                      <ScrollArea className="h-[350px] pr-4">
                        <div className="grid grid-cols-1 gap-3 p-1">
                          {filteredPresets.map((preset) => (
                            <ThemeButton
                              key={preset.name}
                              preset={preset}
                              isActive={currentTheme.name === preset.name}
                              isFavorite={favorites.includes(preset.name)}
                              isCustom={isCustomTheme(preset.name)}
                              onSelect={() => setCurrentTheme(preset)}
                              onFavorite={() => favoriteTheme(preset.name)}
                              onEdit={isCustomTheme(preset.name) ? () => startEditingTheme(preset) : undefined}
                              onDelete={isCustomTheme(preset.name) ? () => confirmDeleteTheme(preset.name) : undefined}
                            />
                          ))}
                        </div>
                      </ScrollArea>
                    </TabsContent>

                    <TabsContent value="favorites" className="mt-2">
                      <ScrollArea className="h-[350px] pr-4">
                        {favoritePresets.length === 0 ? (
                          <div className="flex flex-col items-center justify-center h-40 text-center">
                            <Star className="h-10 w-10 text-muted-foreground mb-2" />
                            <p className="text-muted-foreground">{t("noFavorites")}</p>
                            <p className="text-xs text-muted-foreground mt-1">{t("noFavoritesDesc")}</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-3 p-1">
                            {favoritePresets.map((preset) => (
                              <ThemeButton
                                key={preset.name}
                                preset={preset}
                                isActive={currentTheme.name === preset.name}
                                isFavorite={true}
                                isCustom={isCustomTheme(preset.name)}
                                onSelect={() => setCurrentTheme(preset)}
                                onFavorite={() => favoriteTheme(preset.name)}
                                onEdit={isCustomTheme(preset.name) ? () => startEditingTheme(preset) : undefined}
                                onDelete={
                                  isCustomTheme(preset.name) ? () => confirmDeleteTheme(preset.name) : undefined
                                }
                              />
                            ))}
                          </div>
                        )}
                      </ScrollArea>
                    </TabsContent>
                  </Tabs>
                </>
              )}
            </TabsContent>

            <TabsContent value="fonts" className="mt-4">
              <div className="mb-4 relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search fonts..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="pl-8"
                />
              </div>

              <div className="mb-6">
                <Label className="text-sm font-medium mb-2 block">Font Size</Label>
                <div className="flex items-center gap-4">
                  <Slider className="h-4 w-4 text-muted-foreground" />
                  <SliderComponent
                    value={[fontSize.size]}
                    min={12}
                    max={24}
                    step={1}
                    className="flex-1"
                    onValueChange={(value) => {
                      const size = value[0]
                      const closestSize = availableSizes.reduce((prev, curr) => {
                        return Math.abs(curr.size - size) < Math.abs(prev.size - size) ? curr : prev
                      })
                      setFontSize(closestSize)
                    }}
                  />
                  <span className="text-sm font-medium w-8 text-center">{fontSize.size}px</span>
                </div>
              </div>

              <Tabs defaultValue="all">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="all">All Fonts</TabsTrigger>
                  <TabsTrigger value="favorites">Favorites</TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="mt-2">
                  <ScrollArea className="h-[350px] pr-4">
                    <div className="grid grid-cols-1 gap-3 p-1">
                      {filteredFonts.map((font) => (
                        <FontButton
                          key={font.name}
                          font={font}
                          isActive={currentFont.name === font.name}
                          isFavorite={fontFavorites.includes(font.name)}
                          onSelect={() => setFont(font)}
                          onFavorite={() => toggleFavorite(font.name)}
                        />
                      ))}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="favorites" className="mt-2">
                  <ScrollArea className="h-[350px] pr-4">
                    {favoriteFonts.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-40 text-center">
                        <Star className="h-10 w-10 text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">No favorite fonts yet</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Click the star icon on any font to add it to your favorites
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 p-1">
                        {favoriteFonts.map((font) => (
                          <FontButton
                            key={font.name}
                            font={font}
                            isActive={currentFont.name === font.name}
                            isFavorite={true}
                            onSelect={() => setFont(font)}
                            onFavorite={() => toggleFavorite(font.name)}
                          />
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            </TabsContent>

            <TabsContent value="language" className="mt-4">
              <DrawerHeader className="mb-4 px-0">
                <DrawerTitle>{t("languageSettings")}</DrawerTitle>
                <DrawerDescription>{t("chooseLanguage")}</DrawerDescription>
              </DrawerHeader>
              <ScrollArea className="h-[350px] pr-4">
                <div className="space-y-4">
                  {Object.entries(availableLanguages).map(([code, language]) => (
                    <Button
                      key={code}
                      variant="outline"
                      className={`w-full justify-between ${currentLanguage === code ? "border-primary" : ""}`}
                      onClick={() => setLanguage(code)}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{language.nativeName}</span>
                        <span className="text-sm text-muted-foreground">({language.name})</span>
                      </div>
                      {currentLanguage === code && <Check className="h-4 w-4 text-primary" />}
                    </Button>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>

          <DrawerFooter>
            <Button onClick={() => setOpen(false)}>Close</Button>
          </DrawerFooter>
        </div>
      </DrawerContent>

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Theme</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the theme "{themeToDelete}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTheme} className="bg-red-500 hover:bg-red-600">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Drawer>
  )
}

// ThemeButton component
function ThemeButton({ preset, isActive, isFavorite, isCustom, onSelect, onFavorite, onEdit, onDelete }) {
  return (
    <button
      className={`relative flex items-center justify-between p-3 rounded-md border transition-all w-full ${
        isActive
          ? "border-[var(--main-color)] ring-1 ring-[var(--main-color)]"
          : "border-[var(--app-border)] hover:border-[var(--main-color)]"
      }`}
      onClick={onSelect}
      style={{
        backgroundColor: preset.background,
      }}
    >
      <span className="text-sm font-medium truncate" style={{ color: preset.main }}>
        {preset.name}
        {isCustom && <span className="ml-2 text-xs opacity-70">(custom)</span>}
      </span>
      <div className="flex items-center gap-1">
        {isCustom && onEdit && (
          <button
            className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            onClick={(e) => {
              e.stopPropagation()
              onEdit()
            }}
          >
            <Edit2 className="h-3.5 w-3.5 text-gray-400" />
          </button>
        )}
        {isCustom && onDelete && (
          <button
            className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
          >
            <Trash2 className="h-3.5 w-3.5 text-gray-400" />
          </button>
        )}
        <button
          className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
          onClick={(e) => {
            e.stopPropagation()
            onFavorite()
          }}
        >
          <Star className={`h-3.5 w-3.5 ${isFavorite ? "fill-yellow-400 text-yellow-400" : "text-gray-400"}`} />
        </button>
      </div>
    </button>
  )
}

// FontButton component
function FontButton({ font, isActive, isFavorite, onSelect, onFavorite }) {
  const fontId = `font-${font.name.replace(/\s+/g, "-").toLowerCase()}`

  useEffect(() => {
    const styleEl = document.createElement("style")
    styleEl.id = fontId
    styleEl.innerHTML = `
      .${fontId} {
        font-family: ${font.value} !important;
      }
    `
    document.head.appendChild(styleEl)

    return () => {
      const existingStyle = document.getElementById(fontId)
      if (existingStyle) {
        document.head.removeChild(existingStyle)
      }
    }
  }, [font.value, fontId])

  return (
    <button
      className={`relative flex items-center justify-between p-3 rounded-md border transition-all w-full ${
        isActive
          ? "border-[var(--main-color)] ring-1 ring-[var(--main-color)]"
          : "border-[var(--app-border)] hover:border-[var(--main-color)]"
      }`}
      onClick={onSelect}
    >
      <div className="flex flex-col gap-1 items-start w-full">
        <span className={`${fontId} text-sm font-semibold`}>{font.name}</span>
        <div className={`${fontId} text-xs`}>The quick brown fox jumps over the lazy dog</div>
      </div>
      <button
        className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 ml-2 flex-shrink-0"
        onClick={(e) => {
          e.stopPropagation()
          onFavorite()
        }}
      >
        <Star className={`h-3.5 w-3.5 ${isFavorite ? "fill-yellow-400 text-yellow-400" : "text-gray-400"}`} />
      </button>
    </button>
  )
}
