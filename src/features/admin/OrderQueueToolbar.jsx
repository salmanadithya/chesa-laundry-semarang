import React from 'react';
import { Search, Zap, RotateCcw } from 'lucide-react';

export default function OrderQueueToolbar({
    query,
    onQueryChange,
    sessionFilter,
    onSessionFilterChange,
    onlyPriority,
    onOnlyPriorityChange,
    totalShown,
    totalAll,
}) {
    const hasActiveFilter = Boolean(query.trim()) || sessionFilter !== 'ALL' || onlyPriority;

    return (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="Cari kode order (ORD-...), nama pelanggan, no. WA, atau alamat..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                    {[
                        { id: 'ALL', label: 'Semua Sesi' },
                        { id: 'Pagi', label: 'Sesi Pagi' },
                        { id: 'Sore', label: 'Sesi Sore' },
                    ].map((opt) => (
                        <button
                            key={opt.id}
                            type="button"
                            onClick={() => onSessionFilterChange(opt.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all ${
                                sessionFilter === opt.id
                                    ? 'bg-slate-900 text-amber-300 shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() => onOnlyPriorityChange(!onlyPriority)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border flex items-center gap-1.5 transition-all ${
                        onlyPriority
                            ? 'bg-amber-400 text-slate-950 border-amber-500 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-amber-50'
                    }`}
                >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Prioritas Kilat/1 Hari</span>
                </button>

                {hasActiveFilter && (
                    <button
                        type="button"
                        onClick={() => {
                            onQueryChange('');
                            onSessionFilterChange('ALL');
                            onOnlyPriorityChange(false);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1"
                    >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset</span>
                    </button>
                )}

                <span className="text-[11px] font-bold text-slate-500 ml-1">
                    {totalShown}/{totalAll} order
                </span>
            </div>
        </div>
    );
}
