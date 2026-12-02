import React, { useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';

export default function PrivacyPolicyModal({ open, onClose }) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="privacy-modal-title"
        >
            <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div className="flex items-center gap-2.5">
                        <ShieldCheck className="h-6 w-6 text-blue-600" />
                        <h3 id="privacy-modal-title" className="text-lg font-bold text-slate-900">
                            Kebijakan Privasi & Perlindungan Data (UU PDP)
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup Kebijakan Privasi"
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="space-y-3 overflow-y-auto px-6 py-4 text-sm leading-relaxed text-slate-700">
                    <p>
                        <strong>Chesa Laundry Semarang</strong> (Jl. Durian Raya No. 15A, Pedalangan,
                        Banyumanik, Semarang) berkomitmen melindungi data pribadi Anda sesuai Undang-Undang No.
                        27 Tahun 2022 tentang Perlindungan Data Pribadi (UU PDP).
                    </p>
                    <div>
                        <p className="font-semibold text-slate-900">1. Data yang Kami Kumpulkan</p>
                        <ul className="mt-1 list-disc space-y-1 pl-5">
                            <li>Nama lengkap dan nomor WhatsApp aktif untuk identifikasi serta notifikasi pesanan.</li>
                            <li>Alamat penjemputan/pengantaran dan titik koordinat peta untuk operasional kurir.</li>
                            <li>PIN akun member (disimpan dalam bentuk terenkripsi/hash satu arah di server).</li>
                        </ul>
                    </div>
                    <div>
                        <p className="font-semibold text-slate-900">2. Tujuan Penggunaan Data</p>
                        <p className="mt-1">
                            Data digunakan secara eksklusif untuk penjemputan cucian, penimbangan, penerbitan
                            tagihan, pengantaran kembali, serta layanan bantuan pelanggan. Kami tidak menjual
                            atau membagikan data pribadi Anda kepada pihak ketiga di luar operasional pengantaran.
                        </p>
                    </div>
                    <div>
                        <p className="font-semibold text-slate-900">3. Hak Subjek Data</p>
                        <p className="mt-1">
                            Anda berhak meminta pembaruan atau penghapusan data pribadi Anda kapan saja dengan
                            menghubungi outlet kami melalui WhatsApp resmi di <strong>0812-1960-8267</strong>.
                        </p>
                    </div>
                </div>

                <div className="border-t border-slate-100 px-6 py-4 text-right">
                    <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[44px] rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        Saya Mengerti
                    </button>
                </div>
            </div>
        </div>
    );
}