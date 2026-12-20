import { useEffect, useState } from 'react';

// Sinkronkan batas sesi pada pergantian menit dan saat tab dibuka kembali.
export function useOutletClock() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        let timer;
        function tick() {
            clearTimeout(timer);
            const current = new Date();
            setNow(current);
            timer = setTimeout(tick, 60000 - (current.getTime() % 60000));
        }
        tick();
        window.addEventListener('focus', tick);
        document.addEventListener('visibilitychange', tick);
        return () => {
            clearTimeout(timer);
            window.removeEventListener('focus', tick);
            document.removeEventListener('visibilitychange', tick);
        };
    }, []);
    return [now, () => setNow(new Date())];
}
