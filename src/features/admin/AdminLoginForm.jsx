import React, { useState } from 'react';
import { Lock, Mail, Eye, EyeOff, ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function AdminLoginForm({ onLoginSuccess, onBackToCustomer }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [isForgotMode, setIsForgotMode] = useState(false);
    const [resetSentMsg, setResetSentMsg] = useState('');

    const handleForgotSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setResetSentMsg('');
        if (!supabase) return setErrorMsg('Koneksi database Supabase belum terkonfigurasi.');
        if (!email.trim()) return setErrorMsg('Masukkan email admin yang terdaftar.');

        setLoading(true);
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                redirectTo: `${window.location.origin}/`,
            });
            if (error) {
                return setErrorMsg(
                    /rate limit/i.test(error.message || '')
                        ? 'Terlalu banyak permintaan. Tunggu beberapa menit lalu coba lagi.'
                        : error.message || 'Gagal mengirim tautan pemulihan kata sandi.'
                );
            }
            setResetSentMsg(
                'Jika email tersebut terdaftar sebagai akun admin, tautan pemulihan kata sandi telah dikirim. Periksa kotak masuk atau folder Spam Anda.'
            );
        } catch {
            setErrorMsg('Terjadi gangguan saat mengirim email pemulihan. Coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        if (!supabase) return setErrorMsg('Koneksi database Supabase belum terkonfigurasi.');
        if (!email.trim() || !password) return setErrorMsg('Masukkan email dan kata sandi admin.');

        setLoading(true);
        try {
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });
            if (authError || !authData?.user) {
                return setErrorMsg('Email atau kata sandi admin tidak valid.');
            }

            const { data: adminRow, error: roleError } = await supabase
                .from('admin_users')
                .select('user_id, email, role')
                .eq('user_id', authData.user.id)
                .eq('role', 'admin')
                .maybeSingle();

            if (roleError || !adminRow) {
                await supabase.auth.signOut();
                return setErrorMsg('Akun ini tidak memiliki hak akses Administrator Chesa Laundry.');
            }

            onLoginSuccess?.(authData.session, adminRow);
        } catch {
            setErrorMsg('Terjadi gangguan saat memverifikasi sesi admin. Coba lagi.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl">
                <div className="mb-6 text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md">
                        <Lock className="h-7 w-7" />
                    </div>
                    <h1 className="text-xl font-extrabold text-slate-900">
                        {isForgotMode ? 'Lupa Kata Sandi Admin' : 'Login Dashboard Admin'}
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                        {isForgotMode
                            ? 'Masukkan email admin untuk menerima tautan pembuatan kata sandi baru'
                            : 'Chesa Laundry Semarang — Masuk menggunakan akun operator resmi'}
                    </p>
                </div>

                {errorMsg && (
                    <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                        <span>{errorMsg}</span>
                    </div>
                )}

                {resetSentMsg && (
                    <div role="status" className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                        <span>{resetSentMsg}</span>
                    </div>
                )}

                {isForgotMode ? (
                    <form onSubmit={handleForgotSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="forgot-admin-email" className="mb-1.5 block text-sm font-semibold text-slate-800">Email Admin</label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                                <input id="forgot-admin-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@chesalaundry.id" className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none" />
                            </div>
                        </div>
                        <button type="submit" disabled={loading} className="min-h-[46px] w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-md hover:bg-blue-700 disabled:opacity-60">
                            {loading ? 'Mengirim Tautan...' : 'Kirim Tautan Pemulihan'}
                        </button>
                        <button type="button" onClick={() => { setIsForgotMode(false); setErrorMsg(''); setResetSentMsg(''); }} className="min-h-[44px] w-full rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                            Kembali ke Halaman Login
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="admin-email" className="mb-1.5 block text-sm font-semibold text-slate-800">Email Admin</label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                                <input id="admin-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@chesalaundry.id" className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none" />
                            </div>
                        </div>
                        <div>
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                                <label htmlFor="admin-password" className="block text-sm font-semibold text-slate-800">Kata Sandi</label>
                                <button type="button" onClick={() => { setIsForgotMode(true); setErrorMsg(''); setResetSentMsg(''); }} className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline">
                                    Lupa kata sandi?
                                </button>
                            </div>
                            <div className="relative">
                                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                                <input id="admin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Masukkan kata sandi" className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-11 pr-11 text-sm text-slate-900 focus:border-blue-600 focus:outline-none" />
                                <button type="button" onClick={() => setShowPassword((prev) => !prev)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'} className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                        <button type="submit" disabled={loading} className="min-h-[46px] w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-md hover:bg-blue-700 disabled:opacity-60">
                            {loading ? 'Memverifikasi Sesi...' : 'Masuk ke Dashboard'}
                        </button>
                    </form>
                )}

                <div className="mt-5 border-t border-slate-100 pt-4 text-center">
                    <button type="button" onClick={onBackToCustomer} className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600">
                        <ArrowLeft className="h-4 w-4" />
                        Kembali ke Halaman Pelanggan
                    </button>
                </div>
            </div>
        </div>
    );
}