#!/usr/bin/env node
/**
 * Downloads the cloudflared binary for macOS (arm64 + x64) and Windows (x64).
 * Run with: node scripts/download-binaries.js
 *
 * Binaries are saved to resources/bin/ and are committed to git or added to .gitignore
 * depending on your preference. They are bundled by electron-builder via extraResources.
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const VERSION = '2024.11.1';
const BASE_URL = `https://github.com/cloudflare/cloudflared/releases/download/${VERSION}`;
const OUT_DIR = path.join(__dirname, '..', 'resources', 'bin');

const TARGETS = [
  { url: `${BASE_URL}/cloudflared-darwin-arm64`,       out: 'cloudflared-mac-arm64', chmod: true  },
  { url: `${BASE_URL}/cloudflared-darwin-amd64`,       out: 'cloudflared-mac-x64',   chmod: true  },
  { url: `${BASE_URL}/cloudflared-windows-amd64.exe`,  out: 'cloudflared-win.exe',   chmod: false },
  { url: `${BASE_URL}/cloudflared-linux-amd64`,        out: 'cloudflared-linux',      chmod: true  },
];

fs.mkdirSync(OUT_DIR, { recursive: true });

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const request = (u) => {
      https.get(u, (res) => {
        if (res.statusCode === 302 || res.statusCode === 301) {
          return request(res.headers.location);
        }
        if (res.statusCode !== 200) {
          return reject(new Error(`HTTP ${res.statusCode} for ${u}`));
        }
        res.pipe(file);
        file.on('finish', () => file.close(resolve));
      }).on('error', reject);
    };
    request(url);
  });
}

(async () => {
  for (const target of TARGETS) {
    const dest = path.join(OUT_DIR, target.out);
    if (fs.existsSync(dest)) {
      console.log(`✓ Already exists: ${target.out}`);
      continue;
    }
    console.log(`↓ Downloading ${target.out}...`);
    try {
      await download(target.url, dest);
      if (target.chmod) {
        fs.chmodSync(dest, 0o755);
      }
      console.log(`✓ Saved: ${target.out}`);
    } catch (e) {
      console.error(`✗ Failed: ${target.out} — ${e.message}`);
    }
  }
  console.log('\nDone! Binaries are in resources/bin/');
  console.log('Remember to set the correct binary path in electron-builder config.');
})();
