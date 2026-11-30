import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function sanitizeFirebaseConfig(rawValue) {
  if (!rawValue) return '';
  let str = String(rawValue).trim();

  // Hapus jika tidak sengaja ikut ter-copy nama variabel di awal
  str = str.replace(/^VITE_FIREBASE_CONFIG\s*=\s*/i, '').trim();
  str = str.replace(/^(export\s+)?(const|let|var)\s+\w+\s*=\s*/i, '').trim();
  str = str.replace(/;+$/, '').trim();

  // Lepas tanda kutip pembungkus luar jika ada ('{...}' atau "{...}")
  for (let i = 0; i < 2; i++) {
    if (
      (str.startsWith("'") && str.endsWith("'")) ||
      (str.startsWith('"') && str.endsWith('"'))
    ) {
      str = str.slice(1, -1).trim();
    }
  }

  // 1. Coba parse sebagai JSON standar
  try {
    const parsed = JSON.parse(str);
    if (typeof parsed === 'string') {
      return JSON.stringify(JSON.parse(parsed));
    }
    if (parsed && typeof parsed === 'object') {
      return JSON.stringify(parsed);
    }
  } catch {
    // Lanjut ke parser objek JavaScript
  }

  // 2. Fallback: parse format objek JS asli bawaan Firebase ({ apiKey: "...", ... })
  try {
    const obj = new Function(`return (${str});`)();
    if (obj && typeof obj === 'object') {
      return JSON.stringify(obj);
    }
  } catch {
    return '';
  }

  return '';
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const cleanConfig = sanitizeFirebaseConfig(env.VITE_FIREBASE_CONFIG);

  return {
    plugins: [react()],
    define: {
      __firebase_config: JSON.stringify(cleanConfig),
      __app_id: JSON.stringify(env.VITE_APP_ID || 'chesa-laundry-semarang'),
    },
  };
});