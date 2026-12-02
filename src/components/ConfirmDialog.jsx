import React, { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDialog({
    open,
    title = 'Konfirmasi Tindakan',
    description,
    confirmLabel = 'Ya, Lanjutkan',
    cancelLabel = 'Batal',
    danger = true,
    requirePhrase = '',
    loading = false,
    onConfirm,
    onCancel,
}) {
    const [typedPhrase, setTypedPhrase] = useState('');

    useEffect(() => {
        if (open) {
            setTypedPhrase('');
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !loading) {
                onCancel?.();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [open, loading, onCancel]);

    if (!open) return null;

    const isPhraseValid =
        !requirePhrase || typedPhrase.trim().toUpperCase() === requirePhrase.trim().toUpperCase();

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
        >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${danger ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
                                }`}
                        >
                            <AlertTriangle className="h-6 w-6" />
                        </div>
                        <h3 id="confirm-dialog-title" className="text-lg font-bold text-slate-900">
                            {title}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        aria-label="Tutup dialog"
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">{description}</p>

                {requirePhrase && (
                    <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3">
                        <label
                            htmlFor="confirm-phrase-input"
                            className="block text-xs font-semibold text-rose-800"
                        >
                            Ketik <span className="font-mono font-bold underline">{requirePhrase}</span> untuk
                            konfirmasi:
                        </label>
                        <input
                            id="confirm-phrase-input"
                            type="text"
                            value={typedPhrase}
                            onChange={(e) => setTypedPhrase(e.target.value)}
                            placeholder={requirePhrase}
                            className="mt-2 w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-rose-500 focus:outline-none"
                        />
                    </div>
                )}

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                        className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={loading || !isPhraseValid}
                        className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50 ${danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-blue-600 hover:bg-blue-700'
                            }`}
                    >
                        {loading ? 'Memproses...' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}