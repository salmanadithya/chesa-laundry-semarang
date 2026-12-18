import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

// Vite menyalin public/ apa adanya. Periksa juga halaman di luar bundel React.
const files = readdirSync('public', { recursive: true, withFileTypes: true })
    .filter((file) => file.isFile())
    .map((file) => relative('public', join(file.parentPath, file.name)).replaceAll(sep, '/'));

for (const file of files.filter((name) => /\.m?js$/.test(name))) {
    execFileSync(process.execPath, ['--check', join('dist', file)], { stdio: 'inherit' });
}

const origin = 'https://build.local';
const pages = ['index.html', ...files.filter((name) => name.endsWith('.html'))];
for (const page of pages) {
    const html = readFileSync(join('dist', page), 'utf8');
    assert.ok(html.trim(), `Halaman kosong: ${page}`);
    if (page === 'index.html') {
        assert.match(html, /<script\b[^>]*src=["']\/assets\/.+?\.js["']/i, 'Bundel React tidak ditemukan');
    }

    const assets = html.matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi);
    for (const [, ref] of assets) {
        const url = new URL(ref, new URL(page, origin));
        if (url.origin !== origin) continue;
        const path = join('dist', decodeURIComponent(url.pathname));
        const asset = statSync(path, { throwIfNoEntry: false });
        assert.ok(asset?.isFile() && asset.size > 0, `${page} → aset kosong atau hilang: ${ref}`);
    }
    console.log(`OK: ${page}`);
}
