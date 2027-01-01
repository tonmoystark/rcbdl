"use client";

import { useState } from "react";
import { Modal } from "./modal";
import { Button } from "./button";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmText = "Confirm",
  typedConfirmation,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmText?: string;
  typedConfirmation?: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState("");
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="mb-4 text-sm text-neutral">{description}</p>
      {typedConfirmation && (
        <label className="mb-4 block text-sm">
          Type <strong>{typedConfirmation}</strong> to confirm
          <input value={typed} onChange={(event) => setTyped(event.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2" />
        </label>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" disabled={Boolean(typedConfirmation && typed !== typedConfirmation)} onClick={onConfirm}>{confirmText}</Button>
      </div>
    </Modal>
  );
}
