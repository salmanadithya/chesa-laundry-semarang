import React from 'react';
import { CalendarClock, Check } from 'lucide-react';
import { OUTLET_CONFIG } from '../../lib/outletConfig';
import { firstPickupDate, formatPickupSchedule, getWibTime, validatePickupSchedule } from '../../lib/pickupSchedule';

export default function PickupSchedulePicker({ now, date, session, onDate, onSession, validation }) {
    const earliest = firstPickupDate(now);
    const todayClosed = earliest > getWibTime(now).date;

    return (
        <fieldset className="min-w-0 space-y-2">
            <legend className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-sky-600" />
                Jadwal penjemputan kurir
            </legend>
            <label htmlFor="pickup-date" className="block text-xs font-bold text-slate-700">
                Tanggal penjemputan (WIB) *
            </label>
            <input
                type="date"
                id="pickup-date"
                required
                min={earliest}
                value={date}
                onChange={(event) => onDate(event.target.value)}
                className="block w-full min-w-0 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:ring-2 focus:ring-sky-500"
            />
            {todayClosed && (
                <p className="text-xs text-slate-600">Pemesanan untuk hari ini sudah ditutup. Penjemputan tersedia mulai besok.</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {OUTLET_CONFIG.pickupSessions.map((slot) => {
                    const available = validatePickupSchedule(date, slot.id, now).valid;
                    const active = available && session === slot.id;
                    const cutoff = [slot.cutoffHour, slot.cutoffMinute].map(n => String(n).padStart(2, '0')).join('.');
                    return (
                        <button
                            key={slot.id}
                            type="button"
                            aria-pressed={active}
                            disabled={!available}
                            onClick={() => onSession(slot.id)}
                            className={`p-3 rounded-xl border text-left transition-colors disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed ${active
                                ? 'bg-sky-700 text-white border-sky-800 shadow-sm'
                                : 'bg-white text-slate-800 border-slate-200 enabled:hover:border-sky-400'}`}
                        >
                            <span className="flex items-center justify-between gap-1 text-xs font-extrabold">
                                {slot.label}
                                {active && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                            </span>
                            <span className="text-[11px] block mt-1">
                                {!date ? 'Pilih tanggal terlebih dahulu' : !available ? 'Sesi ditutup' : `Pesan hingga ${cutoff} WIB pada hari penjemputan`}
                            </span>
                        </button>
                    );
                })}
            </div>
            <p role="status" className={`text-xs font-semibold ${validation.valid ? 'text-sky-800' : 'text-rose-700'}`}>
                {validation.valid ? formatPickupSchedule({ pickupDate: date, pickupSession: session }) : validation.message}
            </p>
            {date < earliest && (
                <button type="button" onClick={() => onDate(earliest)} className="text-xs font-bold text-sky-700 underline">
                    {todayClosed ? 'Pilih besok' : 'Pilih hari ini'}
                </button>
            )}
        </fieldset>
    );
}
