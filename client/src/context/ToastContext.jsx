import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);
const MAX_VISIBLE_TOASTS = 3;
const TOAST_DURATION_MS = 4500;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const clearTimer = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const removeToast = useCallback(
    (id) => {
      clearTimer(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    },
    [clearTimer]
  );

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      activeTimers.forEach((timer) => clearTimeout(timer));
      activeTimers.clear();
    };
  }, []);

  const showToast = useCallback(
    (message, type = 'info') => {
      const normalizedMessage = String(message || '').trim();
      if (!normalizedMessage) return;

      setToasts((prev) => {
        const existing = prev.find(
          (t) => t.message === normalizedMessage && t.type === type
        );

        if (existing) {
          clearTimer(existing.id);
          timersRef.current.set(
            existing.id,
            setTimeout(() => removeToast(existing.id), TOAST_DURATION_MS)
          );
          return prev;
        }

        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        timersRef.current.set(
          id,
          setTimeout(() => removeToast(id), TOAST_DURATION_MS)
        );

        const next = [...prev, { id, message: normalizedMessage, type }];
        if (next.length > MAX_VISIBLE_TOASTS) {
          const evicted = next.slice(0, next.length - MAX_VISIBLE_TOASTS);
          evicted.forEach((t) => clearTimer(t.id));
          return next.slice(-MAX_VISIBLE_TOASTS);
        }
        return next;
      });
    },
    [clearTimer, removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const styles = {
            success: 'bg-emerald-700 text-white border-emerald-600',
            error: 'bg-rose-700 text-white border-rose-600',
            info: 'bg-slate-900 text-white border-slate-700',
          };
          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'error'
              ? AlertCircle
              : Info;
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm transition-all ${
                styles[toast.type] || styles.info
              }`}
            >
              <Icon className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="flex-1 leading-snug">{toast.message}</p>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => removeToast(toast.id)}
                className="opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
