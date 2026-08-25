import React, { useState } from 'react';

const COLORS = {
  success: 'bg-green-500 text-white',
  error: 'bg-red-500 text-white',
  info: 'bg-blue-500 text-white',
  warning: 'bg-yellow-500 text-white',
};

function Toast({ type, message, duration = 5000 }) {
  const [show, setShow] = useState(true);
  const color = COLORS[type] || COLORS.info;

  setTimeout(() => setShow(false), duration);

  if (!show) return null;

  return (
    <div
      className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg ${color} text-white shadow-lg animate-in fade-in-0ase-50`}
    >
      {message}
      <button
        onClick={() => setShow(false)}
        className="absolute right-3 top-3 bg-opacity-80 rounded-full p-1 hover:bg-opacity-100"
        aria-label="Dismiss toast"
      >
        ×
      </button>
    </div>
  );
}

export default function useToast() {
  const [toasts, setToasts] = useState([]);

  const addToast = (toast) => setToasts([...toasts, toast]);

  const removeToast = (id) =>
    setToasts(toasts.filter((t) => t.id !== id));

  return {
    toasts,
    addToast,
    removeToast,
  };
}

export function ToastProvider({ children }) {
  const { toasts, addToast } = useToast();

  // Auto-remove toast when transition completes
  React.useEffect(() => {
    toasts.forEach((toast) => {
      const id = toast.id;
      setTimeout(() => removeToast(id), toast.duration || 5000);
    });
  }, [toasts, removeToast]);

  return (
    <div>{children}</div>
    {toasts.map((toast) => (
      <Toast key={toast.id} type={toast.type} message={toast.message} duration={toast.duration} />
    ))}
  );
}