import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/common/Modal';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive = true,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-midnight-900/70 p-3.5">
          <AlertTriangle
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              destructive ? 'text-rose-300' : 'text-champagne-300'
            }`}
          />
          <p className="text-xs leading-relaxed text-frost-muted">{message}</p>
        </div>

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-frost-muted hover:text-frost-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`rounded-md border-2 px-4 py-2 text-xs font-bold transition ${
              destructive
                ? 'border-[#7E3033] bg-[#D94B4B] text-[#FFFDF2] shadow-[2px_2px_0_#7E3033] hover:bg-[#B83A45]'
                : 'border-[#7A5710] bg-[#D9B66E] text-[#18384A] shadow-[2px_2px_0_#7A5710] hover:bg-[#E3C892]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
};
