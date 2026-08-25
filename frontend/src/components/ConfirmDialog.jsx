import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function ConfirmDialog({ 
  show, 
  setShow, 
  title, 
  message, 
  onConfirm, 
  onCancel,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'neutral' 
}) {
  const navigate = useNavigate();
  const [confirmed, setConfirmed] = useState(false);

  const handleConfirm = async () => {
    setConfirmed(true);
    if (onConfirm) {
      await onConfirm();
    }
    setShow(false);
  };

  return (
    <div
      className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4"
      onClick={e => e.stopPropagation}
    >
      <div
        className="bg-white border border-slate-200 rounded-lg shadow-lg w-full max-w-sm transform overflow-hidden"
      >
        <div className="px-6 py-4">
          <h3 className="font-medium text-slate-900 mb-2">{title}</h3>
          <p className="text-slate-500 text-sm mb-6">{message}</p>
          <div className="flex justify-end space-x-2">
            <button
              onClick={() => { setShow(false); if (onCancel) onCancel(); }}
              className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-100/80 text-slate-500 text-sm font-medium"
            >
              {cancelText}
            </button>
            <button
              onClick={handleConfirm}
              className={variant === 'destructive'
                ? 'px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-500 font-medium'
                : 'px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 font-medium'
              }
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}