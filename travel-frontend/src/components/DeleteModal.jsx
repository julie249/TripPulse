import React from "react";
import { AlertTriangle } from "lucide-react";
import Modal from "./ui/Modal";
import Button from "./ui/Button";

export default function DeleteModal({ isOpen, onClose, onConfirm, loading = false }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Delete Trip?">
      <div className="flex items-start gap-3 mb-6">
        <div className="p-2.5 rounded-full bg-[var(--color-danger-soft)] text-[var(--color-danger)] shrink-0">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Are you sure you want to delete this saved trip? This action cannot be undone.
        </p>
      </div>

      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>
          Delete Trip
        </Button>
      </div>
    </Modal>
  );
}
