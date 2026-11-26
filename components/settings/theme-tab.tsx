"use client";

import type React from "react";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Plus, Star } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { useAppTheme } from "@/contexts/theme-context";
import { ThemeButton } from "./theme-button";
import { ThemeEditor } from "./theme-editor";
import { ThemeDeleteDialog } from "./theme-delete-dialog";
import { useToast } from "@/components/ui/use-toast";
import { deriveMainHover, deriveSurfaceColors } from "./theme-colors";

interface ThemeTabProps {
  searchQuery: string;
  onSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function ThemeTab({ searchQuery, onSearchChange }: ThemeTabProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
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
  } = useAppTheme();

  const [isCreatingTheme, setIsCreatingTheme] = useState(false);
  const [isEditingTheme, setIsEditingTheme] = useState(false);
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
  });
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [themeToDelete, setThemeToDelete] = useState<string | null>(null);

  const filteredPresets = themePresets.filter((preset: any) =>
    preset.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const favoritePresets = themePresets.filter((preset: any) =>
    favorites.includes(preset.name),
  );

  // Function to generate a random color
  const generateRandomColor = () => {
    return (
      "#" +
      Math.floor(Math.random() * 16777215)
        .toString(16)
        .padStart(6, "0")
    );
  };

  // Function to generate a random theme
  const generateRandomTheme = () => {
    const mainColor = generateRandomColor();
    const bgColor = Math.random() > 0.5 ? "#ffffff" : "#1e1e2e";

    setCustomTheme({
      ...customTheme,
      background: bgColor,
      main: mainColor,
      mainHover: deriveMainHover(mainColor, bgColor),
      ...deriveSurfaceColors(bgColor),
      accent: mainColor,
    });
  };

  // Function to generate a random theme name
  const generateRandomThemeName = () => {
    const adjectives = ["cosmic", "mystic", "vibrant", "serene", "electric"];
    const nouns = ["wave", "horizon", "sunset", "dawn", "breeze"];

    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];

    return `${adj} ${noun}`;
  };

  // Function to start creating a new theme
  const startCreatingTheme = () => {
    setIsCreatingTheme(true);
    setIsEditingTheme(false);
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
    });
  };

  // Function to start editing an existing theme
  const startEditingTheme = (theme: any) => {
    setIsCreatingTheme(true);
    setIsEditingTheme(true);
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
    });
  };

  // Function to save the custom theme
  const saveCustomTheme = () => {
    if (customTheme.name.trim() === "") {
      setCustomTheme({
        ...customTheme,
        name: generateRandomThemeName(),
      });
      return;
    }

    if (isEditingTheme) {
      updateCustomTheme(customTheme);
      toast({
        title: t("themeUpdated"),
        description: t("themeUpdatedDesc").replace("{name}", customTheme.name),
      });
    } else {
      // Only announce success when the theme was really added
      const added = addCustomTheme(customTheme);
      if (!added) {
        toast({
          title: t("error"),
          description: t("themeNameExists"),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: t("themeCreated"),
        description: t("themeCreatedDesc").replace("{name}", customTheme.name),
      });
    }

    setIsCreatingTheme(false);
    setIsEditingTheme(false);
  };

  // Function to confirm theme deletion
  const confirmDeleteTheme = (name: string) => {
    setThemeToDelete(name);
    setDeleteConfirmOpen(true);
  };

  // Function to handle theme deletion
  const handleDeleteTheme = () => {
    if (themeToDelete) {
      deleteCustomTheme(themeToDelete);
      toast({
        title: t("themeDeleted"),
        description: t("themeDeletedDesc").replace("{name}", themeToDelete),
      });
      setThemeToDelete(null);
    }
    setDeleteConfirmOpen(false);
  };

  if (isCreatingTheme) {
    return (
      <ThemeEditor
        customTheme={customTheme}
        setCustomTheme={setCustomTheme}
        isEditingTheme={isEditingTheme}
        existingNames={themePresets.map((p: any) => p.name)}
        onCancel={() => {
          setIsCreatingTheme(false);
          setIsEditingTheme(false);
        }}
        onSave={saveCustomTheme}
        generateRandomTheme={generateRandomTheme}
        generateRandomThemeName={() =>
          setCustomTheme((prev) => ({
            ...prev,
            name: generateRandomThemeName(),
          }))
        }
      />
    );
  }

  return (
    <>
      <div className="mb-4 relative">
        <Search className="absolute left-2 top-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          aria-label={t("searchThemes")}
          placeholder={t("searchThemes")}
          value={searchQuery}
          onChange={onSearchChange}
          className="pl-8 pr-[130px]"
        />
        <Button
          variant="ghost"
          size="sm"
          onClick={startCreatingTheme}
          className="absolute right-[2px] top-[2px] flex items-center gap-1"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t("createTheme")}
        </Button>
      </div>

      <Tabs defaultValue="all">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="all">{t("allThemes")}</TabsTrigger>
          <TabsTrigger value="favorites">{t("favorites")}</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-2">
          <div className="max-h-[40dvh] overflow-y-auto p-1 pr-2">
            {filteredPresets.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                {t("noResults")}
              </p>
            ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredPresets.map((preset: any) => (
                <ThemeButton
                  key={preset.name}
                  preset={preset}
                  isActive={currentTheme.name === preset.name}
                  isFavorite={favorites.includes(preset.name)}
                  isCustom={isCustomTheme(preset.name)}
                  onSelect={() => setCurrentTheme(preset)}
                  onFavorite={() => favoriteTheme(preset.name)}
                  onEdit={
                    isCustomTheme(preset.name)
                      ? () => startEditingTheme(preset)
                      : undefined
                  }
                  onDelete={
                    isCustomTheme(preset.name)
                      ? () => confirmDeleteTheme(preset.name)
                      : undefined
                  }
                />
              ))}
            </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="favorites" className="mt-2">
          <div className="max-h-[40dvh] overflow-y-auto p-1 pr-2">
            {favoritePresets.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 text-center">
                <Star className="h-10 w-10 text-muted-foreground mb-2" aria-hidden="true" />
                <p className="text-muted-foreground">{t("noFavorites")}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("noFavoritesDesc")}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 p-1">
                {favoritePresets.map((preset: any) => (
                  <ThemeButton
                    key={preset.name}
                    preset={preset}
                    isActive={currentTheme.name === preset.name}
                    isFavorite={true}
                    isCustom={isCustomTheme(preset.name)}
                    onSelect={() => setCurrentTheme(preset)}
                    onFavorite={() => favoriteTheme(preset.name)}
                    onEdit={
                      isCustomTheme(preset.name)
                        ? () => startEditingTheme(preset)
                        : undefined
                    }
                    onDelete={
                      isCustomTheme(preset.name)
                        ? () => confirmDeleteTheme(preset.name)
                        : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <ThemeDeleteDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        themeToDelete={themeToDelete}
        onDelete={handleDeleteTheme}
      />
    </>
  );
}
