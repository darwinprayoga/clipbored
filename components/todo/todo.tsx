"use client";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Archive, Trash2, CheckCheck, Bell, BellOff } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import type { TodoItem } from "@/types/todo";
import { TodoList } from "./todo-list";
import { TodoEtaDialog } from "./todo-eta-dialog";
import { getRandomJokes } from "@/data/jokes";
import { autoResizeTextarea } from "@/utils/todo-utils";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  cloudUtils,
  convertKeysToCamelCase,
  localUtils,
} from "@/utils/storage-utils";
import {
  addSyncedId,
  ensureUuids,
  getSyncedIds,
  isSeeded,
  markSeeded,
  reconcile,
  removeSyncedId,
  setSyncedIds,
} from "@/utils/sync-utils";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/components/ui/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { useStorageEvent } from "@/hooks/use-storage-event";
import { showSystemNotification, useDeadlineReminders } from "@/hooks/use-deadline-reminders";
import { v4 as uuidv4 } from "uuid";
import { parseQuickAdd } from "@/utils/quick-add";
import { formatEta } from "@/utils/todo-utils";
import { useCommand } from "@/lib/commands";
import { buildReminders, disablePush, enablePush, isPushSupported, syncReminders } from "@/lib/push";
import { TODOS_CHANGED_EVENT } from "@/hooks/use-due-count";

const isRecord = (x: unknown): x is Record<string, any> =>
  !!x && typeof x === "object";

const normalizeTodo = (raw: any): TodoItem => ({
  id: String(raw.id),
  text: raw.text ?? "",
  description: raw.description ?? "",
  completed: !!raw.completed,
  archived: !!raw.archived,
  priority: raw.priority ?? "-",
  createdAt: Number(raw.createdAt ?? Date.now()),
  deadline: Number(raw.deadline ?? 0),
});

const seedTodos = (lang: string): TodoItem[] =>
  getRandomJokes(lang, "todo", 4).map((joke, index) => ({
    id: uuidv4(),
    text: joke.text || "Lorem ipsum dolor sit amet",
    description: joke.description || "",
    completed: index < 2,
    archived: index === 3,
    priority: joke.priority || (index + 1).toString(),
    createdAt: Date.now() - 86400000 / (index + 1),
    deadline: 0,
  }));

export default function Todo() {
  const { t, currentLanguage } = useLanguage();
  const { thisUser, isCloud } = useAuth();
  const { toast } = useToast();

  // Local storage is the source of truth: read it synchronously on mount so a
  // later effect can never overwrite saved data with an empty list.
  const [todos, setTodos] = useState<TodoItem[]>(() => {
    const saved = localUtils.get("todos");
    if (Array.isArray(saved)) return saved.filter(isRecord).map(normalizeTodo);
    return isSeeded("todos") ? [] : seedTodos(currentLanguage);
  });
  const [isAdding, setIsAdding] = useState<boolean>(
    () => localUtils.get("todoIsAdding") === true,
  );
  const [activeTab, setActiveTab] = useState<string>(() =>
    localUtils.get("todoActiveTab") === "archived" ? "archived" : "active",
  );
  const [etaDialogOpen, setEtaDialogOpen] = useState<boolean>(false);
  const [selectedTodoId, setSelectedTodoId] = useState<string | null>(null);
  const [selectedEtaDate, setSelectedEtaDate] = useState<Date | null>(null);
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [newTaskText, setNewTaskText] = useState<string>("");
  const [remindersOn, setRemindersOn] = useState<boolean>(
    () => localUtils.get("remindersEnabled") === true,
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const uid = thisUser?.id;
  const cloudOn = !!(uid && isCloud);

  // Latest list for async code and for several updates within one tick
  const todosRef = useRef(todos);
  todosRef.current = todos;

  // --- deadline reminders (while the app is open) ----------------------------
  useDeadlineReminders(todos, {
    enabled: remindersOn,
    onDue: (todo) => {
      toast({ title: t("dueSoon"), description: todo.text, duration: 10000 });
      void showSystemNotification(t("dueSoon"), todo.text, `todo-${todo.id}`);
    },
  });

  const toggleReminders = async () => {
    if (remindersOn) {
      setRemindersOn(false);
      localUtils.set("remindersEnabled", false);
      if (uid) void disablePush();
      return;
    }
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      await Notification.requestPermission().catch(() => "default");
    }
    if (typeof Notification !== "undefined" && Notification.permission === "denied") {
      toast({ title: t("remindersBlocked") }); // in-app toasts still work
    }
    setRemindersOn(true);
    localUtils.set("remindersEnabled", true);

    // Signed-in users also get reminders while the app is closed (Web Push)
    const push = uid ? await enablePush() : "signed-out";
    setPushReady(push === "enabled");
    toast({
      title: t("remindersOn"),
      description:
        push === "enabled"
          ? t("remindersPushOn")
          : push === "signed-out"
            ? t("remindersSignIn")
            : t("remindersNote"),
      duration: 7000,
    });
  };

  // --- push reminders: keep the server's list in step with the tasks ----------
  const [pushReady, setPushReady] = useState(false);

  // After a reload or sign-in, re-register quietly if permission is already granted
  useEffect(() => {
    if (!remindersOn || !uid) return setPushReady(false);
    if (!isPushSupported() || Notification.permission !== "granted") return;
    let cancelled = false;
    void enablePush().then((result) => !cancelled && setPushReady(result === "enabled"));
    return () => {
      cancelled = true;
    };
  }, [remindersOn, uid]);

  const dueSoonTitle = t("dueSoon");
  useEffect(() => {
    if (!pushReady || !uid) return;
    // debounce: typing in a task should not hit the server on every key
    const timer = setTimeout(() => void syncReminders(buildReminders(todos, dueSoonTitle)), 1500);
    return () => clearTimeout(timer);
  }, [pushReady, uid, todos, dueSoonTitle]);

  // --- persistence (synchronous: nothing is lost on tab close) -------------
  useEffect(() => {
    markSeeded("todos");
  }, []);

  useEffect(() => {
    localUtils.set("todos", todos);
    window.dispatchEvent(new Event(TODOS_CHANGED_EVENT)); // due badge
  }, [todos]);

  useEffect(() => {
    localUtils.set("todoActiveTab", activeTab);
  }, [activeTab]);

  useEffect(() => {
    localUtils.set("todoIsAdding", isAdding);
  }, [isAdding]);

  // Another tab / the installed PWA changed the list
  useStorageEvent("todos", (value) => {
    if (Array.isArray(value)) setTodos(value.filter(isRecord).map(normalizeTodo));
  });

  // --- cloud mirror ----------------------------------------------------------
  useEffect(() => {
    if (!cloudOn || !uid) return;
    let cancelled = false;

    const sync = async () => {
      await cloudUtils.flush(); // send local edits before reading
      const { data, error } = await cloudUtils.tryGet("todos", uid);
      if (cancelled || error || !data) return; // offline: keep the local copy

      const remote = data.map(normalizeTodo);
      const local = ensureUuids(todosRef.current);
      const { merged, toUpload } = reconcile(
        local,
        remote,
        getSyncedIds("todos", uid),
      );

      // Edits not yet on the server win over the server's older copy
      const finalList = merged.map((item) =>
        cloudUtils.hasPending("todos", uid, item.id)
          ? (local.find((l) => l.id === item.id) ?? item)
          : item,
      );

      toUpload.forEach((item) => void cloudUtils.set("todos", item, uid));
      setSyncedIds(
        "todos",
        uid,
        finalList.map((i) => i.id),
      );
      todosRef.current = finalList;
      setTodos(finalList);

      const { data: settings } = await cloudUtils.tryGet("settings", uid);
      const saved = settings?.[0]?.todoActiveTab;
      if (!cancelled && (saved === "active" || saved === "archived")) {
        setActiveTab(saved);
      }
    };
    void sync();

    const subscription = cloudUtils.subscribe("todos", uid, (payload: any) => {
      if (payload.eventType === "DELETE") {
        const id = payload.old?.id;
        if (!id || cloudUtils.hasPending("todos", uid, id)) return;
        removeSyncedId("todos", uid, id);
        setTodos((prev) => prev.filter((t) => t.id !== id));
        return;
      }
      if (!payload.new) return;
      const row = normalizeTodo(convertKeysToCamelCase(payload.new));
      addSyncedId("todos", uid, row.id);
      if (cloudUtils.hasPending("todos", uid, row.id)) return;
      setTodos((prev) =>
        prev.some((t) => t.id === row.id)
          ? prev.map((t) => (t.id === row.id ? row : t))
          : [...prev, row],
      );
    });

    return () => {
      cancelled = true;
      cloudUtils.removeChannel(subscription);
    };
  }, [cloudOn, uid]);

  // --- mutations: update the UI first, then mirror to the cloud ------------
  const update = useCallback(
    (id: string, patch: Partial<TodoItem>) => {
      const target = todosRef.current.find((t) => t.id === id);
      if (!target) return;
      const updated = { ...target, ...patch };
      todosRef.current = todosRef.current.map((t) => (t.id === id ? updated : t));
      setTodos(todosRef.current);
      if (cloudOn && uid) void cloudUtils.set("todos", updated, uid);
    },
    [cloudOn, uid],
  );

  const removeMany = useCallback(
    (ids: string[]) => {
      const removed = todosRef.current.filter((t) => ids.includes(t.id));
      if (!removed.length) return;
      todosRef.current = todosRef.current.filter((t) => !ids.includes(t.id));
      setTodos(todosRef.current);
      setSelectedTasks((prev) => prev.filter((id) => !ids.includes(id)));
      if (cloudOn && uid) {
        ids.forEach((id) => void cloudUtils.remove("todos", uid, id));
      }

      // Undo puts the exact items back
      toast({
        title: t("taskDeleted").replace("{count}", String(removed.length)),
        duration: 6000,
        action: (
          <ToastAction
            altText={t("undo")}
            onClick={() => {
              todosRef.current = [...todosRef.current, ...removed];
              setTodos(todosRef.current);
              if (cloudOn && uid) {
                removed.forEach((r) => void cloudUtils.set("todos", r, uid));
              }
            }}
          >
            {t("undo")}
          </ToastAction>
        ),
      });
    },
    [cloudOn, uid, toast, t],
  );

  const addTask = (rawText: string) => {
    if (!rawText.trim()) return;
    // "Call Evan tomorrow 4pm p1" → text, deadline and priority
    const { text, deadline, priority } = parseQuickAdd(rawText);
    if (!text) return;

    const newTodo: TodoItem = {
      id: uuidv4(),
      text,
      description: "",
      completed: false,
      archived: false,
      priority,
      createdAt: Date.now(),
      deadline,
    };

    todosRef.current = [...todosRef.current, newTodo];
    setTodos(todosRef.current);
    if (cloudOn && uid) void cloudUtils.set("todos", newTodo, uid);

    // Stay in add mode so several tasks can be entered in a row
    setNewTaskText("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    textareaRef.current?.focus();
  };

  const toggleComplete = (id: string) => {
    const target = todosRef.current.find((t) => t.id === id);
    if (target) update(id, { completed: !target.completed });
  };

  const archiveTask = (id: string) => update(id, { archived: true });

  const restoreTask = (id: string) => {
    update(id, { archived: false });
    setSelectedTasks((prev) => prev.filter((taskId) => taskId !== id));
  };

  const archiveCompleted = () => {
    const ids = todosRef.current
      .filter((todo) => todo.completed && !todo.archived)
      .map((todo) => todo.id);
    ids.forEach((id) => update(id, { archived: true }));
    if (ids.length) {
      toast({
        title: t("tasksArchived").replace("{count}", String(ids.length)),
      });
    }
  };

  const activeChange = () => {
    const value = activeTab === "active" ? "archived" : "active";
    setActiveTab(value);
    setSelectedTasks([]);
    if (cloudOn && uid) {
      void cloudUtils.set("settings", { todoActiveTab: value }, uid);
    }
  };

  const openEtaDialog = (id: string) => {
    const todo = todosRef.current.find((t) => t.id === id);
    if (todo) {
      setSelectedTodoId(id);
      setSelectedEtaDate(todo.deadline ? new Date(todo.deadline) : null);
      setEtaDialogOpen(true);
    }
  };

  const updateEta = (date: Date | null) => {
    if (!selectedTodoId) return;
    update(selectedTodoId, { deadline: date ? date.getTime() : 0 });
    setEtaDialogOpen(false);
    setSelectedTodoId(null);
  };

  const toggleTaskSelection = (id: string) => {
    setSelectedTasks((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // --- commands (palette, shortcuts, app-icon shortcuts) -----------------------
  const showActive = () => {
    if (activeTab === "active") return;
    setActiveTab("active");
    setSelectedTasks([]);
    if (cloudOn && uid) void cloudUtils.set("settings", { todoActiveTab: "active" }, uid);
  };
  useCommand("todo:new", (payload) => {
    showActive();
    if (payload?.text) setNewTaskText(payload.text);
    setIsAdding(true);
    setTimeout(() => textareaRef.current?.focus(), 120);
  });
  useCommand("todo:add", ({ text }) => {
    if (!text.trim()) return;
    showActive();
    const before = todosRef.current.length;
    addTask(text);
    if (todosRef.current.length > before) {
      toast({ title: t("taskAdded"), description: todosRef.current.at(-1)?.text, duration: 2500 });
    }
  });
  useCommand("todo:reminders", () => void toggleReminders());

  // Live preview of what quick add understood
  const draft = newTaskText.trim() ? parseQuickAdd(newTaskText) : null;
  const draftHint =
    draft && (draft.deadline || draft.priority !== "-")
      ? [
          draft.deadline ? formatEta(draft.deadline, t as (key: string) => string).text : null,
          draft.priority !== "-" ? `P${draft.priority}` : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : null;

  const archivedIds = todos.filter((todo) => todo.archived).map((x) => x.id);
  const allArchivedSelected =
    archivedIds.length > 0 && selectedTasks.length === archivedIds.length;
  const completedActiveCount = todos.filter(
    (todo) => todo.completed && !todo.archived,
  ).length;

  const selectAllArchivedTasks = () =>
    setSelectedTasks(allArchivedSelected ? [] : archivedIds);

  useEffect(() => {
    if (isAdding) {
      const timer = setTimeout(() => textareaRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
  }, [isAdding]);

  return (
    <div className="pane flex flex-col border rounded-lg min-h-[400px] lg:min-h-[calc(100dvh-12rem)] todo-container">
      <div className="p-2 border-b flex items-center gap-2">
        <Tabs
          defaultValue="active"
          value={activeTab}
          onValueChange={activeChange}
          className="flex-1"
        >
          <TabsList className="grid grid-cols-2">
            <TabsTrigger value="active" aria-controls={undefined}>{t("active")}</TabsTrigger>
            <TabsTrigger value="archived" aria-controls={undefined}>
              <Archive className="h-4 w-4 mr-2" />
              {t("archived")}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <Button
          variant="ghost"
          size="icon"
          className={`h-9 w-9 shrink-0 sm:h-10 sm:w-10 ${remindersOn ? "text-primary" : "text-muted-foreground"}`}
          onClick={() => void toggleReminders()}
          aria-pressed={remindersOn}
          aria-label={remindersOn ? t("remindersOn") : t("remindMe")}
          title={remindersOn ? t("remindersOn") : t("remindMe")}
          data-testid="reminders-toggle"
        >
          {remindersOn ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        </Button>
      </div>

      <div className="flex-1">
        <TodoList
          todos={todos}
          activeTab={activeTab}
          onToggleComplete={toggleComplete}
          onArchive={archiveTask}
          onRestore={restoreTask}
          onDelete={(id) => removeMany([id])}
          onUpdateText={(id, text) => update(id, { text })}
          onUpdateDescription={(id, description) => update(id, { description })}
          onUpdatePriority={(id, priority) => update(id, { priority })}
          onOpenEtaDialog={openEtaDialog}
          selectedTasks={selectedTasks}
          onToggleSelection={toggleTaskSelection}
        />
      </div>

      {activeTab === "active" && (
        <>
          {isAdding ? (
            <section>
              <div className="mt-2 flex items-center gap-2 p-1">
                <textarea
                  autoFocus
                  ref={textareaRef}
                  value={newTaskText}
                  onChange={(e) => {
                    setNewTaskText(e.target.value);
                    autoResizeTextarea(e.target);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      addTask(newTaskText);
                    } else if (e.key === "Escape") {
                      setIsAdding(false);
                    }
                  }}
                  aria-label={t("enterTask")}
                  placeholder={t("enterTask")}
                  className="flex-1 min-h-[36px] p-2 rounded-md border border-input bg-transparent text-base sm:text-sm resize-none overflow-hidden focus:outline-none focus:ring-1 focus:ring-ring"
                  rows={1}
                />
                <div className="flex gap-2">
                  <Button
                    disabled={!newTaskText.trim()}
                    size="sm"
                    onClick={() => addTask(newTaskText)}
                  >
                    {t("addTask")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsAdding(false)}
                  >
                    {t("cancel")}
                  </Button>
                </div>
              </div>
              {draftHint ? (
                <p
                  data-testid="quick-add-preview"
                  aria-live="polite"
                  className="text-xs text-primary mt-1 ml-2 mb-2"
                >
                  {draft?.text} → {draftHint}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground mt-1 ml-2 mb-2">
                  <span className="hidden md:inline">{t("pressEnterToSave")} </span>
                  {t("quickAddHint")}
                </p>
              )}
            </section>
          ) : (
            <div className="p-2 flex justify-center gap-2">
              <Button
                variant="ghost"
                className="text-primary flex-1"
                onClick={() => setIsAdding(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                {t("addTask")}
              </Button>
              {completedActiveCount > 0 && (
                <Button
                  variant="ghost"
                  className="text-muted-foreground"
                  onClick={archiveCompleted}
                >
                  <CheckCheck className="h-4 w-4 mr-2" />
                  {t("archiveCompleted")} ({completedActiveCount})
                </Button>
              )}
            </div>
          )}
        </>
      )}

      {activeTab === "archived" && (
        <div className="p-2 flex justify-between items-center border-t">
          <Button
            variant="ghost"
            size="sm"
            onClick={selectAllArchivedTasks}
            className="text-muted-foreground"
          >
            {allArchivedSelected ? t("deselectAll") : t("selectAll")}
          </Button>

          {selectedTasks.length > 0 && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => removeMany(selectedTasks)}
              className="flex items-center gap-1"
            >
              <Trash2 className="h-4 w-4" />
              {t("deleteSelected")} ({selectedTasks.length})
            </Button>
          )}
        </div>
      )}

      <TodoEtaDialog
        open={etaDialogOpen}
        onOpenChange={setEtaDialogOpen}
        initialDate={selectedEtaDate}
        onSave={updateEta}
      />
    </div>
  );
}
