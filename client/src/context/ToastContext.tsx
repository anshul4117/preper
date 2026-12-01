import React, { createContext, useCallback, useContext, useState } from 'react';

type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  kind: ToastKind;
  message: string;
}

interface ToastContextValue {
  pushToast: (kind: ToastKind, message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (kind: ToastKind, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, kind, message }]);
      setTimeout(() => removeToast(id), 3800);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
      >
        {toasts.map((t) => {
          const style =
            t.kind === 'error'
              ? 'bg-[#fde9e4] dark:bg-[#47201b] border-[#e4572e] text-[#6d1e0a] dark:text-[#ffd6cc]'
              : t.kind === 'success'
                ? 'bg-[#e3f5f1] dark:bg-[#173b36] border-[#2a9d8f] text-[#114a43] dark:text-[#c7f5ee]'
                : 'bg-[#fef4d7] dark:bg-[#3a3016] border-[#f2b134] text-[#4e3809] dark:text-[#fce5a8]';

          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto rounded-md border-2 px-4 py-2.5 shadow-md flex items-start justify-between gap-3 text-sm ${style}`}
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="font-stamp text-xs opacity-70 hover:opacity-100 px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-current rounded"
                aria-label="Close toast"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
