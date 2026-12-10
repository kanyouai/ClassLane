"use client";

import * as React from "react";

const COLLAPSED_STORAGE_KEY = "spark:sidebar-collapsed";
const COLLAPSED_EVENT = "spark:sidebar-preference";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(COLLAPSED_EVENT, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(COLLAPSED_EVENT, listener);
  };
}

function readCollapsed() {
  return window.localStorage.getItem(COLLAPSED_STORAGE_KEY) === "1";
}

type SidebarContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const collapsed = React.useSyncExternalStore(subscribe, readCollapsed, () => false);

  const toggleCollapsed = React.useCallback(() => {
    window.localStorage.setItem(COLLAPSED_STORAGE_KEY, readCollapsed() ? "0" : "1");
    window.dispatchEvent(new Event(COLLAPSED_EVENT));
  }, []);

  return (
    <SidebarContext.Provider value={{ open, setOpen, collapsed, toggleCollapsed }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const ctx = React.useContext(SidebarContext);
  if (!ctx) throw new Error("useSidebar must be used within SidebarProvider");
  return ctx;
}
