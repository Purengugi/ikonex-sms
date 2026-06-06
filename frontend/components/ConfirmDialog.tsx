'use client';
import Modal from './Modal';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  title: string;
  message: string;
  onConfirm: () => void;
  onClose: () => void;
  loading?: boolean;
}

export default function ConfirmDialog({ title, message, onConfirm, onClose, loading }: ConfirmDialogProps) {
  return (
    <Modal title={title} onClose={onClose} maxWidth={400}>
      <div style={{ display: 'flex', gap: 14, marginBottom: 20 }}>
        <div style={{
          width: 40, height: 40, background: '#fee2e2', borderRadius: 8,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
        }}>
          <AlertTriangle size={18} color="var(--red)" />
        </div>
        <p style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.6, margin: 0, paddingTop: 4 }}>{message}</p>
      </div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button className="btn-ghost" onClick={onClose} disabled={loading}>Cancel</button>
        <button className="btn-danger" onClick={onConfirm} disabled={loading}>
          {loading ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </Modal>
  );
}
