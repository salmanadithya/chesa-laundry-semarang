# Catatan Deployment Vercel & Konfigurasi Environment

Panduan ini merangkum pengaturan deployment untuk hosting **Vercel** berdasarkan konfigurasi di `vercel.json`, `vite.config.js`, dan `.env.example`.

## 1. Pengaturan Build di Vercel

- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm ci`

## 2. Environment Variables Wajib & Opsional

Salin variabel berikut ke **Project Settings → Environment Variables** di dashboard Vercel (untuk environment *Production* dan *Preview*):

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Ya | URL project Supabase tim |
| `VITE_SUPABASE_ANON_KEY` | Ya | Public anon key Supabase |
| `VITE_MAP_PROVIDER` | Tidak | Default `osm` (OpenStreetMap). Isi `google` jika memakai Google Maps API |
| `VITE_GOOGLE_MAPS_API_KEY` | Kondisional | Wajib diisi hanya jika `VITE_MAP_PROVIDER=google` |
| `VITE_NOMINATIM_URL` | Tidak | Default `https://nominatim.openstreetmap.org` |
| `VITE_OSRM_URL` | Tidak | Default `https://router.project-osrm.org` |

> Setelah mengubah atau menambah Environment Variable di Vercel, lakukan **Redeploy** agar Vite menyuntikkan nilai baru ke bundle `dist/`.

## 3. Catatan Cache & Routing (`vercel.json`)

- File `index.html` diatur dengan `Cache-Control: no-cache, no-store, must-revalidate` agar pengguna selalu memuat versi aplikasi terbaru setelah deployment.
- Aset di `/assets/*` di-cache jangka panjang (`max-age=31536000, immutable`) karena Vite memakai hash nama file.
- Halaman statis di folder `public/` seperti `/cek-cucian.html` dapat diakses langsung pada path `/cek-cucian.html`.
