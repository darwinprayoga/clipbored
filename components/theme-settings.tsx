"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Settings, Star, Search } from "lucide-react"
import { useAppTheme } from "@/contexts/theme-context"
import { ScrollArea } from "@/components/ui/scroll-area"

export function ThemeSettings() {
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const { currentTheme, setCurrentTheme, themePresets, favoriteTheme, favorites } = useAppTheme()

  const filteredPresets = themePresets.filter((preset) => preset.name.toLowerCase().includes(searchQuery.toLowerCase()))

  const favoritePresets = themePresets.filter((preset) => favorites.includes(preset.name))

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="text-primary">
          <Settings className="h-5 w-5" />
          <span className="sr-only">Theme settings</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Theme Settings</DialogTitle>
          <DialogDescription>Choose a theme for your app</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="all">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="all">All Themes</TabsTrigger>
            <TabsTrigger value="favorites">Favorites</TabsTrigger>
          </TabsList>

          <div className="mt-4 relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search themes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>

          <TabsContent value="all" className="mt-2">
            <ScrollArea className="h-[400px] pr-4">
              <div className="grid grid-cols-2 gap-2">
                {filteredPresets.map((preset) => (
                  <ThemeButton
                    key={preset.name}
                    preset={preset}
                    isActive={currentTheme.name === preset.name}
                    isFavorite={favorites.includes(preset.name)}
                    onSelect={() => setCurrentTheme(preset)}
                    onFavorite={() => favoriteTheme(preset.name)}
                  />
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="favorites" className="mt-2">
            <ScrollArea className="h-[400px] pr-4">
              {favoritePresets.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-center">
                  <Star className="h-10 w-10 text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">No favorite themes yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Click the star icon on any theme to add it to your favorites
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {favoritePresets.map((preset) => (
                    <ThemeButton
                      key={preset.name}
                      preset={preset}
                      isActive={currentTheme.name === preset.name}
                      isFavorite={true}
                      onSelect={() => setCurrentTheme(preset)}
                      onFavorite={() => favoriteTheme(preset.name)}
                    />
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

interface ThemeButtonProps {
  preset: {
    name: string
    background: string
    main: string
    text: string
  }
  isActive: boolean
  isFavorite: boolean
  onSelect: () => void
  onFavorite: () => void
}

function ThemeButton({ preset, isActive, isFavorite, onSelect, onFavorite }: ThemeButtonProps) {
  return (
    <button
      className={`relative flex items-center justify-between p-3 rounded-md border transition-all ${
        isActive
          ? "border-[var(--main-color)] ring-1 ring-[var(--main-color)] z-10"
          : "border-[var(--app-border)] hover:border-[var(--main-color)]"
      }`}
      onClick={onSelect}
      style={{
        backgroundColor: preset.background,
      }}
    >
      <span className="text-sm font-medium truncate" style={{ color: preset.text }}>
        {preset.name}
      </span>
      <button
        className="absolute top-1 right-1 p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 z-20"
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
