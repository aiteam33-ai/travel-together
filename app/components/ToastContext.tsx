"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

interface ToastState {
  id: number;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue>({ showToast: () => {} });

const TOAST_MS = 2400;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const counter = useRef(0);

  const showToast = useCallback((message: string) => {
    counter.current += 1;
    setToast({ id: counter.current, message });
  }, []);

  // Each new toast replaces the last and dismisses itself.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast((cur) => (cur?.id === toast.id ? null : cur)), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div aria-live="polite" role="status" className="fixed bottom-[88px] left-1/2 z-40 -translate-x-1/2 md:bottom-6">
        {toast && (
          <div
            key={toast.id}
            className="anim-fade-up rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background shadow-[var(--shadow-raised)]"
          >
            {toast.message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
