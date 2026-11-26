"use client";

import type React from "react";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useStorage } from "@/contexts/storage-context";

// Define activity types
export type ActivityType =
  | "settings_opened"
  | "tab_selected"
  | "search_performed"
  | "clipboard_cleared"
  | "font_changed"
  | "font_size_changed"
  | "theme_changed"
  | "share_access"
  | "shared_users"
  | "language_changed";

// Activity record structure
export interface ActivityRecord {
  type: ActivityType;
  timestamp: number;
  details?: {
    [key: string]: any;
  };
}

// Context state
interface ActivityContextState {
  activities: ActivityRecord[];
  recordActivity: (
    type: ActivityType,
    details?: ActivityRecord["details"],
  ) => void;
  getLastActivity: (type: ActivityType) => ActivityRecord | undefined;
  clearActivities: () => void;
}

// Create context
const ActivityContext = createContext<ActivityContextState | undefined>(
  undefined,
);

const MAX_ACTIVITIES = 50;
const MAX_DETAIL_STRING = 200;

// Truncate long strings in details so persisted payloads stay small
const sanitizeDetails = (
  details?: ActivityRecord["details"],
): ActivityRecord["details"] | undefined => {
  if (!details) return details;
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(details)) {
    out[k] =
      typeof v === "string" && v.length > MAX_DETAIL_STRING
        ? v.slice(0, MAX_DETAIL_STRING)
        : v;
  }
  return out;
};

const sameDetails = (a: unknown, b: unknown) =>
  JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function ActivityProvider({ children }: { children: React.ReactNode }) {
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const { getItem, setItem, isStorageReady } = useStorage();
  // Only persist after a real change (not on initial load / re-renders)
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (!isStorageReady) return;

    let cancelled = false;
    const loadActivitiesFromStorage = async () => {
      try {
        const savedActivities = await getItem("userActivities");
        if (!cancelled && Array.isArray(savedActivities)) {
          setActivities(savedActivities.slice(0, MAX_ACTIVITIES));
        }
      } catch (error) {
        console.error("Failed to load activities from storage:", error);
      }
    };

    loadActivitiesFromStorage();
    return () => {
      cancelled = true;
    };
  }, [isStorageReady, getItem]);

  // Save activities to storage only when they were actually changed
  useEffect(() => {
    if (!isStorageReady || !dirtyRef.current) return;
    dirtyRef.current = false;

    try {
      setItem("userActivities", activities.slice(0, MAX_ACTIVITIES));
    } catch (error) {
      console.error("Failed to save activities to storage:", error);
    }
  }, [activities, isStorageReady, setItem]);

  // Record a new activity
  const recordActivity = useCallback(
    (type: ActivityType, details?: ActivityRecord["details"]) => {
      const clean = sanitizeDetails(details);

      setActivities((prev) => {
        // Skip duplicates of the most recent activity (details compared by value)
        const mostRecent = prev[0];
        if (
          mostRecent &&
          mostRecent.type === type &&
          sameDetails(mostRecent.details, clean)
        ) {
          return prev;
        }

        dirtyRef.current = true;
        const newActivity: ActivityRecord = {
          type,
          timestamp: Date.now(),
          details: clean,
        };
        return [newActivity, ...prev].slice(0, MAX_ACTIVITIES);
      });
    },
    [],
  );

  // Get the most recent activity of a specific type
  const getLastActivity = useCallback(
    (type: ActivityType): ActivityRecord | undefined =>
      activities.find((activity) => activity.type === type),
    [activities],
  );

  // Clear all activities
  const clearActivities = useCallback(() => {
    dirtyRef.current = true;
    setActivities([]);
  }, []);

  return (
    <ActivityContext.Provider
      value={{ activities, recordActivity, getLastActivity, clearActivities }}
    >
      {children}
    </ActivityContext.Provider>
  );
}

// Hook to use the activity context
export function useActivity() {
  const context = useContext(ActivityContext);
  if (context === undefined) {
    throw new Error("useActivity must be used within an ActivityProvider");
  }
  return context;
}
