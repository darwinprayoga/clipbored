"use client";

import { useMemo, useState } from "react";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { ImageIcon, Pin, Search, Trash2 } from "lucide-react";
import type { ClipboardItem } from "@/types/clipboard";
import { FixedSizeList as List } from "react-window";
import { useLanguage } from "@/contexts/language-context";

interface ClipboardHistoryProps {
  history: ClipboardItem[];
  onSelectItem: (item: ClipboardItem) => void;
  onDeleteItem: (id: string) => void;
  onTogglePin: (id: string) => void;
  show: boolean;
}

export function ClipboardHistory({
  history,
  onSelectItem,
  onDeleteItem,
  onTogglePin,
  show,
}: ClipboardHistoryProps) {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (i) => i.type === "text" && i.content.toLowerCase().includes(q),
    );
  }, [history, query]);

  if (!show) return null;

  return (
    <div className="border-t">
      {history.length > 5 && (
        <div className="relative p-2 pb-0">
          <Search className="absolute left-4 top-1/2 -translate-y-[40%] h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchHistory")}
            aria-label={t("searchHistory")}
            className="pl-8 h-9"
          />
        </div>
      )}
      {visible.length === 0 ? (
        <p className="p-6 text-center text-sm text-muted-foreground">
          {history.length === 0 ? t("historyEmpty") : t("noResults")}
        </p>
      ) : (
        <List height={200} itemCount={visible.length} itemSize={60} width="100%">
          {({ index, style }) => {
            const item = visible[index];
            return (
              <div
                key={item.id}
                style={style}
                className="p-2 hover:bg-muted cursor-pointer relative"
                onClick={() => onSelectItem(item)}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-2 overflow-hidden flex-1">
                    {item.type === "image" && (
                      <ImageIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    )}
                    <div className="text-sm truncate max-w-full">
                      {item.type === "text"
                        ? item.content.length > 50
                          ? `${item.content.substring(0, 50)}...`
                          : item.content
                        : t("imageItem")}
                    </div>
                  </div>
                  <button
                    className="h-9 w-9 flex items-center justify-center rounded-full hover:bg-muted-foreground/20 flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePin(item.id);
                    }}
                    title={item.pinned ? t("unpin") : t("pin")}
                    aria-label={item.pinned ? t("unpin") : t("pin")}
                    aria-pressed={!!item.pinned}
                    data-testid="pin-history-item"
                  >
                    <Pin
                      className={`h-3.5 w-3.5 ${item.pinned ? "fill-current text-primary" : "text-muted-foreground"}`}
                    />
                  </button>
                  <button
                    className="h-9 w-9 -mr-1 flex items-center justify-center rounded-full hover:bg-muted-foreground/20 flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteItem(item.id);
                    }}
                    title={t("deleteFromHistory")}
                    aria-label={t("deleteFromHistory")}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </button>
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {new Date(item.timestamp).toLocaleString()}
                </div>
                <Separator className="my-2" />
              </div>
            );
          }}
        </List>
      )}
    </div>
  );
}
