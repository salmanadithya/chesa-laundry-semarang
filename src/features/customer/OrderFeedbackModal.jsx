import React, { useState } from 'react';
import { Star, Send } from 'lucide-react';
import { FEEDBACK_CATEGORIES } from '../../lib/customerOrderActions';

export default function OrderFeedbackModal({ order, onSubmit, onClose }) {
    const [rating, setRating] = useState(5);
    const [category, setCategory] = useState(FEEDBACK_CATEGORIES[0]);
    const [comment, setComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!order) return null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await onSubmit({ order, rating, category, comment });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-600">
                            Evaluasi &amp; Keluhan Layanan
                        </span>
                        <h3 className="text-base font-extrabold text-slate-900">
                            Nilai Pesanan {order.id}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-xs"
                    >
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-2">
                            Penilaian Anda (1–5 Bintang)
                        </label>
                        <div className="flex items-center gap-2">
                            {[1, 2, 3, 4, 5].map((num) => (
                                <button
                                    key={num}
                                    type="button"
                                    onClick={() => setRating(num)}
                                    className={`p-2 rounded-xl border transition-all ${
                                        num <= rating
                                            ? 'bg-amber-100 border-amber-400 text-amber-500'
                                            : 'bg-slate-50 border-slate-200 text-slate-300'
                                    }`}
                                    aria-label={`Beri ${num} bintang`}
                                >
                                    <Star className="w-5 h-5 fill-current" />
                                </button>
                            ))}
                            <span className="text-xs font-extrabold text-slate-700 ml-1">
                                {rating}/5
                            </span>
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Topik Evaluasi / Keluhan
                        </label>
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500"
                        >
                            {FEEDBACK_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            Catatan, Saran, atau Keluhan (Opsional)
                        </label>
                        <textarea
                            rows={3}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Contoh: Pakaian rapi & wangi, atau sampaikan jika ada kendala..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                        />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-60"
                        >
                            <Send className="w-3.5 h-3.5" />
                            <span>{isSubmitting ? 'Mengirim...' : 'Kirim Evaluasi'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
