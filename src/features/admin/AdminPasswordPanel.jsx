import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';

function PasswordInput({ id, label, value, onChange, show, onToggle, placeholder, autoComplete }) {
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-slate-700">
                {label}
            </label>
            <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                    id={id}
                    type={show ? 'text' : 'password'}
                    autoComplete={autoComplete}
                    required
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-11 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
                <button
                    type="button"
                    onClick={onToggle}
                    aria-label={show ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
            </div>
        </div>
    );
}

export function AdminResetPasswordScreen({ onDone, onCancel }) {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        if (!supabase) return setErrorMsg('Koneksi database Supabase belum tersedia.');
        if (newPassword.length < 8) return setErrorMsg('Kata sandi baru minimal 8 karakter.');
        if (newPassword !== confirmPassword) return setErrorMsg('Konfirmasi kata sandi baru tidak cocok.');

        setLoading(true);
        try {
            const { data, error } = await supabase.auth.updateUser({ password: newPassword });
            if (error) return setErrorMsg(error.message || 'Gagal memperbarui kata sandi.');
            const { data: sessionData } = await supabase.auth.getSession();
            onDone?.(sessionData?.session || null, data?.user || null);
        } catch {
            setErrorMsg('Terjadi gangguan saat menyimpan kata sandi baru. Coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl">
                <div className="mb-6 text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-amber-300 shadow-md">
                        <KeyRound className="h-7 w-7" />
                    </div>
                    <h1 className="text-xl font-extrabold text-slate-900">Buat Kata Sandi Baru</h1>
                    <p className="mt-1 text-sm text-slate-600">
                        Tautan pemulihan diterima. Silakan masukkan kata sandi baru untuk akun admin Anda.
                    </p>
                </div>

                {errorMsg && (
                    <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <PasswordInput id="recovery-new-password" label="Kata Sandi Baru (minimal 8 karakter)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} show={showNew} onToggle={() => setShowNew((p) => !p)} placeholder="Masukkan kata sandi baru" autoComplete="new-password" />
                    <PasswordInput id="recovery-confirm-password" label="Konfirmasi Kata Sandi Baru" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} show={showConfirm} onToggle={() => setShowConfirm((p) => !p)} placeholder="Ulangi kata sandi baru" autoComplete="new-password" />
                    <button type="submit" disabled={loading} className="min-h-[46px] w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-md hover:bg-sky-700 disabled:opacity-60">
                        {loading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
                    </button>
                </form>

                <div className="mt-5 border-t border-slate-100 pt-4 text-center">
                    <button type="button" onClick={onCancel} className="min-h-[44px] text-sm font-semibold text-slate-600 hover:text-slate-900">
                        Batal & kembali
                    </button>
                </div>
            </div>
        </div>
    );
}

export function AdminChangePasswordCard({ onNotify }) {
    const [adminEmail, setAdminEmail] = useState('');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    useEffect(() => {
        if (!supabase) return;
        let mounted = true;
        supabase.auth.getUser().then(({ data }) => {
            if (mounted && data?.user?.email) setAdminEmail(data.user.email);
        });
        return () => { mounted = false; };
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setSuccessMsg('');
        if (!supabase) return setErrorMsg('Koneksi database Supabase belum tersedia.');
        if (!adminEmail) return setErrorMsg('Email akun admin tidak terdeteksi. Muat ulang halaman lalu coba lagi.');
        if (!currentPassword) return setErrorMsg('Masukkan kata sandi saat ini untuk verifikasi.');
        if (newPassword.length < 8) return setErrorMsg('Kata sandi baru minimal 8 karakter.');
        if (newPassword === currentPassword) return setErrorMsg('Kata sandi baru harus berbeda dari kata sandi saat ini.');
        if (newPassword !== confirmPassword) return setErrorMsg('Konfirmasi kata sandi baru tidak cocok.');

        setLoading(true);
        try {
            const { error: verifyError } = await supabase.auth.signInWithPassword({ email: adminEmail, password: currentPassword });
            if (verifyError) return setErrorMsg('Kata sandi saat ini salah.');

            const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
            if (updateError) return setErrorMsg(updateError.message || 'Gagal memperbarui kata sandi.');

            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setSuccessMsg('Kata sandi admin berhasil diperbarui.');
            onNotify?.('Kata Sandi Diperbarui', 'Gunakan kata sandi baru saat masuk ke dashboard admin berikutnya.');
        } catch {
            setErrorMsg('Terjadi gangguan saat memperbarui kata sandi. Coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-amber-300">
                    <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-900">Ganti Kata Sandi Admin</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                        Pengganti menu ganti PIN lama. Akun aktif: <strong className="break-all text-slate-700">{adminEmail || '-'}</strong>
                    </p>
                </div>
            </div>

            {errorMsg && (
                <div role="alert" className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{errorMsg}</span>
                </div>
            )}

            {successMsg && (
                <div role="status" className="mb-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{successMsg}</span>
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
                <PasswordInput id="admin-current-password" label="Kata Sandi Saat Ini" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} show={showCurrent} onToggle={() => setShowCurrent((p) => !p)} placeholder="Masukkan kata sandi lama" autoComplete="current-password" />
                <PasswordInput id="admin-new-password" label="Kata Sandi Baru (minimal 8 karakter)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} show={showNew} onToggle={() => setShowNew((p) => !p)} placeholder="Masukkan kata sandi baru" autoComplete="new-password" />
                <PasswordInput id="admin-confirm-password" label="Konfirmasi Kata Sandi Baru" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} show={showConfirm} onToggle={() => setShowConfirm((p) => !p)} placeholder="Ulangi kata sandi baru" autoComplete="new-password" />
                <button type="submit" disabled={loading} className="min-h-[44px] w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-amber-300 shadow-sm hover:bg-slate-800 disabled:opacity-60">
                    {loading ? 'Memperbarui Kata Sandi...' : 'Simpan Kata Sandi Baru'}
                </button>
            </form>
        </div>
    );
}