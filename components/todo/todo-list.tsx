"use client";

import { useLanguage } from "@/contexts/language-context";
import type { TodoItem } from "@/types/todo";
import { TodoItemComponent } from "./todo-item";

interface TodoListProps {
  todos: TodoItem[];
  activeTab: string;
  onToggleComplete: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateText: (id: string, text: string) => void;
  onUpdateDescription: (id: string, description: string) => void;
  onUpdatePriority: (id: string, priority: string) => void;
  onOpenEtaDialog: (id: string) => void;
  selectedTasks?: string[];
  onToggleSelection?: (id: string) => void;
}

export function TodoList({
  todos,
  activeTab,
  onToggleComplete,
  onArchive,
  onRestore,
  onDelete,
  onUpdateText,
  onUpdateDescription,
  onUpdatePriority,
  onOpenEtaDialog,
  selectedTasks = [],
  onToggleSelection = () => {},
}: TodoListProps) {
  const { t } = useLanguage();

  const sortedTodos = [...todos]
    .filter((todo) => (activeTab === "active" ? !todo.archived : todo.archived))
    .sort((a, b) => {
      // 1. Sort by priority (dash "-" should be last)
      if (a.priority === "-" && b.priority !== "-") return 1;
      if (b.priority === "-" && a.priority !== "-") return -1;
      if (a.priority !== b.priority) {
        return Number(a.priority) - Number(b.priority);
      }

      // 2. Sort by deadline (descending = newer first)
      const aDeadline = a.deadline ? new Date(a.deadline).getTime() : 0;
      const bDeadline = b.deadline ? new Date(b.deadline).getTime() : 0;
      if (aDeadline !== bDeadline) {
        return bDeadline - aDeadline;
      }

      // 3. Sort by createdAt (ascending = older first)
      const aCreated = new Date(a.createdAt).getTime();
      const bCreated = new Date(b.createdAt).getTime();
      if (aCreated !== bCreated) {
        return aCreated - bCreated;
      }

      // 4. Alphabetical by text
      return a.text.localeCompare(b.text);
    });

  const showSelection = activeTab === "archived";

  return (
    <main className="min-h-[290px]">
      <div className="p-2">
        <table className="w-full table-auto">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              {showSelection && <th className="w-8 text-center"></th>}
              <th title="Priority" className="w-8 text-center">
                P
              </th>
              <th
                className={`px-1 ${
                  showSelection ? "w-[calc(100%-96px)]" : "w-[calc(100%-80px)]"
                }`}
              >
                {t("taskName")}
              </th>
              <th className="w-16 text-right">{t("action")}</th>
            </tr>
          </thead>
          <tbody>
            {sortedTodos.map((todo) => (
              <TodoItemComponent
                key={todo.id}
                todo={todo}
                activeTab={activeTab}
                onToggleComplete={onToggleComplete}
                onArchive={onArchive}
                onRestore={onRestore}
                onDelete={onDelete}
                onUpdateText={onUpdateText}
                onUpdateDescription={onUpdateDescription}
                onUpdatePriority={onUpdatePriority}
                onOpenEtaDialog={onOpenEtaDialog}
                showSelection={showSelection}
                isSelected={selectedTasks.includes(todo.id)}
                onToggleSelection={() => onToggleSelection(todo.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
