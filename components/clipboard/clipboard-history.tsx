"use client";

import { useMemo, useState } from "react";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AtSign,
  ExternalLink,
  ImageIcon,
  Link2,
  Pin,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
} from "lucide-react";
import type { ClipboardItem } from "@/types/clipboard";
import { FixedSizeList as List } from "react-window";
import { useLanguage } from "@/contexts/language-context";
import type { TranslationKey } from "@/translations";
import {
  clipHref,
  clipKind,
  parseTags,
  RETENTION_OPTIONS,
  type ClipKind,
  type Retention,
} from "@/utils/clip-utils";

interface ClipboardHistoryProps {
  history: ClipboardItem[];
  onSelectItem: (item: ClipboardItem) => void;
  onDeleteItem: (id: string) => void;
  onTogglePin: (id: string) => void;
  onSetTags: (id: string, tags: string[]) => void;
  retention: Retention;
  onRetentionChange: (value: Retention) => void;
  skipSecrets: boolean;
  onSkipSecretsChange: (value: boolean) => void;
  show: boolean;
}

const KIND_FILTERS: { kind: ClipKind; label: TranslationKey }[] = [
  { kind: "link", label: "filterLinks" },
  { kind: "color", label: "filterColors" },
  { kind: "image", label: "filterImages" },
];

const RETENTION_LABEL: Record<Retention, TranslationKey> = {
  forever: "retentionForever",
  day: "retentionDay",
  week: "retentionWeek",
  month: "retentionMonth",
};

const ROW_BUTTON =
  "h-9 w-9 flex items-center justify-center rounded-full hover:bg-muted-foreground/20 flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)]";

const chipClass = (active: boolean) =>
  `shrink-0 rounded-full border px-2.5 py-1 max-sm:min-h-8 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--main-color)] ${
    active
      ? "border-[var(--main-color)] bg-primary text-primary-foreground"
      : "text-muted-foreground hover:bg-muted"
  }`;

export function ClipboardHistory({
  history,
  onSelectItem,
  onDeleteItem,
  onTogglePin,
  onSetTags,
  retention,
  onRetentionChange,
  skipSecrets,
  onSkipSecretsChange,
  show,
}: ClipboardHistoryProps) {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  // "kind:link" | "tag:work" | null
  const [filter, setFilter] = useState<string | null>(null);
  const [tagging, setTagging] = useState<ClipboardItem | null>(null);
  const [tagDraft, setTagDraft] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const kinds = useMemo(
    () => new Map(history.map((i) => [i.id, clipKind(i)])),
    [history],
  );
  const allTags = useMemo(
    () => [...new Set(history.flatMap((i) => i.tags ?? []))].sort(),
    [history],
  );
  const presentKinds = useMemo(() => new Set(kinds.values()), [kinds]);

  // A filter whose last item disappeared falls back to "all"
  const activeFilter =
    filter &&
    (filter.startsWith("tag:")
      ? allTags.includes(filter.slice(4))
      : presentKinds.has(filter.slice(5) as ClipKind))
      ? filter
      : null;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((i) => {
      if (activeFilter?.startsWith("kind:") && kinds.get(i.id) !== activeFilter.slice(5)) return false;
      if (activeFilter?.startsWith("tag:") && !i.tags?.includes(activeFilter.slice(4))) return false;
      if (!q) return true;
      const inTags = i.tags?.some((tag) => `#${tag}`.includes(q) || tag.includes(q));
      return inTags || (i.type === "text" && i.content.toLowerCase().includes(q));
    });
  }, [history, query, activeFilter, kinds]);

  if (!show) return null;

  const chips = [
    ...KIND_FILTERS.filter((f) => presentKinds.has(f.kind)).map((f) => ({
      id: `kind:${f.kind}`,
      label: t(f.label),
    })),
    ...allTags.map((tag) => ({ id: `tag:${tag}`, label: `#${tag}` })),
  ];

  const openTagging = (item: ClipboardItem) => {
    setTagDraft((item.tags ?? []).join(", "));
    setTagging(item);
  };

  const saveTags = () => {
    if (tagging) onSetTags(tagging.id, parseTags(tagDraft));
    setTagging(null);
  };

  return (
    <div className="border-t" data-history-panel tabIndex={-1}>
      <div className="flex items-center gap-2 p-2 pb-0">
        {history.length > 5 ? (
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              data-history-search
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("searchHistory")}
              aria-label={t("searchHistory")}
              className="pl-8 h-9"
            />
          </div>
        ) : (
          <div className="flex-1" />
        )}
        <button
          type="button"
          className={ROW_BUTTON}
          onClick={() => setSettingsOpen(true)}
          title={t("historySettings")}
          aria-label={t("historySettings")}
          data-testid="history-settings"
        >
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      {chips.length > 0 && (
        <div
          role="group"
          aria-label={t("filterHistory")}
          className="flex gap-1.5 overflow-x-auto px-2 pt-2"
        >
          <button
            type="button"
            aria-pressed={!activeFilter}
            className={chipClass(!activeFilter)}
            onClick={() => setFilter(null)}
          >
            {t("filterAll")}
          </button>
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              aria-pressed={activeFilter === chip.id}
              className={chipClass(activeFilter === chip.id)}
              onClick={() => setFilter(activeFilter === chip.id ? null : chip.id)}
            >
              {chip.label}
            </button>
          ))}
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
            const kind = kinds.get(item.id) ?? "text";
            const href = kind === "link" || kind === "email" ? clipHref(item.content) : null;
            return (
              <div
                key={item.id}
                style={style}
                className="p-2 hover:bg-muted cursor-pointer relative"
                onClick={() => onSelectItem(item)}
                data-kind={kind}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <div className="flex items-center gap-2 overflow-hidden flex-1">
                    {kind === "image" && (
                      <ImageIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    )}
                    {kind === "link" && (
                      <Link2 className="h-4 w-4 text-primary flex-shrink-0" />
                    )}
                    {kind === "email" && (
                      <AtSign className="h-4 w-4 text-primary flex-shrink-0" />
                    )}
                    {kind === "color" && (
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 flex-shrink-0 rounded-full border"
                        style={{ backgroundColor: item.content.trim() }}
                      />
                    )}
                    <div className="text-sm truncate max-w-full">
                      {item.type === "text"
                        ? item.content.length > 50
                          ? `${item.content.substring(0, 50)}...`
                          : item.content
                        : t("imageItem")}
                    </div>
                  </div>
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={ROW_BUTTON}
                      onClick={(e) => e.stopPropagation()}
                      title={t("openLink")}
                      aria-label={t("openLink")}
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                    </a>
                  )}
                  <button
                    type="button"
                    className={ROW_BUTTON}
                    onClick={(e) => {
                      e.stopPropagation();
                      openTagging(item);
                    }}
                    title={t("editTags")}
                    aria-label={t("editTags")}
                    data-testid="tag-history-item"
                  >
                    <Tag
                      className={`h-3.5 w-3.5 ${item.tags?.length ? "text-primary" : "text-muted-foreground"}`}
                    />
                  </button>
                  <button
                    type="button"
                    className={ROW_BUTTON}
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
                    type="button"
                    className={`${ROW_BUTTON} -mr-1`}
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
                <div className="text-xs text-muted-foreground mt-1 truncate">
                  {new Date(item.timestamp).toLocaleString()}
                  {item.tags?.length ? (
                    <span className="text-primary"> · {item.tags.map((tag) => `#${tag}`).join(" ")}</span>
                  ) : null}
                </div>
                <Separator className="my-2" />
              </div>
            );
          }}
        </List>
      )}

      {/* Tags for one clip */}
      <Dialog open={!!tagging} onOpenChange={(open) => !open && setTagging(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("editTags")}</DialogTitle>
            <DialogDescription>{t("tagsHelp")}</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveTags();
            }}
            className="space-y-3"
          >
            <Label htmlFor="clip-tags" className="sr-only">
              {t("editTags")}
            </Label>
            <Input
              id="clip-tags"
              autoFocus
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              placeholder={t("tagsPlaceholder")}
            />
            {allTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {allTags.map((tag) => {
                  const on = parseTags(tagDraft).includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={on}
                      className={chipClass(on)}
                      onClick={() =>
                        setTagDraft(
                          (on
                            ? parseTags(tagDraft).filter((x) => x !== tag)
                            : [...parseTags(tagDraft), tag]
                          ).join(", "),
                        )
                      }
                    >
                      #{tag}
                    </button>
                  );
                })}
              </div>
            )}
            <DialogFooter>
              <Button type="submit">{t("save")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Retention and privacy */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("historySettings")}</DialogTitle>
            <DialogDescription>{t("historySettingsDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="history-retention">{t("retentionLabel")}</Label>
              <select
                id="history-retention"
                value={retention}
                onChange={(e) => onRetentionChange(e.target.value as Retention)}
                className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[var(--main-color)]"
              >
                {RETENTION_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {t(RETENTION_LABEL[option])}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">{t("retentionHelp")}</p>
            </div>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={skipSecrets}
                onChange={(e) => onSkipSecretsChange(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--main-color)]"
                data-testid="skip-secrets"
              />
              <span>
                {t("skipSecretsLabel")}
                <span className="block text-xs text-muted-foreground">{t("skipSecretsHelp")}</span>
              </span>
            </label>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
