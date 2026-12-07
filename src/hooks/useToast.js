import { useState, useRef, useCallback, useEffect } from 'react';

export function useToast(defaultDurationMs = 4000) {
    const [toast, setToast] = useState(null);
    const timerRef = useRef(null);

    const dismissToast = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        setToast(null);
    }, []);

    const triggerToast = useCallback(
        (title, message, variant = 'info', durationMs = defaultDurationMs) => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
            setToast({ id: Date.now(), title, message, variant });
            timerRef.current = setTimeout(() => {
                setToast(null);
                timerRef.current = null;
            }, durationMs);
        },
        [defaultDurationMs]
    );

    useEffect(() => {
        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };
    }, []);

    return { toast, triggerToast, dismissToast };
}