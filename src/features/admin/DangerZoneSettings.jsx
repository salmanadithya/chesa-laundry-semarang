import React, { useState } from 'react';
import { ShieldAlert, Trash2 } from 'lucide-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { supabase } from '../../lib/supabase';

export default function DangerZoneSettings({ onResetCompleted, onNotify }) {
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleConfirmReset = async () => {
        if (!supabase) return;
        setLoading(true);
        try {
            const { error } = await supabase.rpc('admin_reset_operational_data', {
                p_confirm_phrase: 'RESET CHESA LAUNDRY',
            });

            if (error) {
                onNotify?.('Gagal Reset Data', error.message || 'Pastikan sesi admin Anda masih aktif.');
                return;
            }

            setConfirmOpen(false);
            onNotify?.(
                'Data Operasional Direset',
                'Seluruh pesanan, riwayat chat, dan catatan keuangan operasional telah dibersihkan.'
            );
            onResetCompleted?.();
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mt-8 rounded-2xl border-2 border-rose-200 bg-rose-50/60 p-5">
            <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                    <ShieldAlert className="h-5 w-5" />
                </div>
                <div className="flex-1">
                    <h3 className="text-base font-bold text-rose-900">Zona Berbahaya (Danger Zone)</h3>
                    <p className="mt-1 text-sm text-rose-800">
                        Menghapus seluruh transaksi pesanan, riwayat chat, pemasukan manual, dan pengeluaran
                        operasional secara permanen. Data akun member dan katalog layanan tetap dipertahankan.
                    </p>
                    <button
                        type="button"
                        onClick={() => setConfirmOpen(true)}
                        className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-rose-700"
                    >
                        <Trash2 className="h-4 w-4" />
                        Reset Data Operasional
                    </button>
                </div>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                title="Reset Seluruh Data Operasional?"
                description="Tindakan ini akan menghapus seluruh pesanan, item timbangan, percakapan chat, pemasukan manual, dan catatan pengeluaran dari database. Tindakan ini tidak dapat dibatalkan."
                confirmLabel="Hapus Permanen"
                requirePhrase="RESET CHESA LAUNDRY"
                loading={loading}
                onConfirm={handleConfirmReset}
                onCancel={() => !loading && setConfirmOpen(false)}
            />
        </div>
    );
}