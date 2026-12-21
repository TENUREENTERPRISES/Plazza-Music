#!/usr/bin/env node
/**
 * Manual OTA build, validate, package, publish, and rollback script for PLAZZA MUSIC.
 * Usage:
 *   node scripts/ota-publish.mjs --dry-run
 *   node scripts/ota-publish.mjs --channel development
 *   node scripts/ota-publish.mjs --channel production --min-native-version 1.0.0
 *   node scripts/ota-publish.mjs --channel production --rollback [version]
 */
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(`--${name}`);
const getArg = (name, fallback = '') => {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith('--')
    ? args[idx + 1]
    : fallback;
};

const dryRun = hasFlag('dry-run');
const rollback = hasFlag('rollback');
const channel = getArg('channel', 'production').toLowerCase();
const minNativeVersion = getArg('min-native-version', '1.0.0');
const rollbackVersion = rollback ? getArg('rollback', '') : '';
const apiUrl = (process.env.OTA_API_URL || 'https://plazza-ota.appfinder2026.workers.dev').replace(/\/+$/, '');
const token = process.env.OTA_PUBLISH_TOKEN || '';

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

if (!['production', 'development'].includes(channel)) {
  console.error(`Invalid channel "${channel}". Use "production" or "development".`);
  process.exit(1);
}

async function runRollback() {
  if (!token) {
    console.error('Missing OTA_PUBLISH_TOKEN environment variable.');
    process.exit(1);
  }
  const body = { channel };
  if (rollbackVersion) body.targetVersion = rollbackVersion;
  const res = await fetch(`${apiUrl}/admin/rollback`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    console.error('Rollback failed:', res.status, json);
    process.exit(1);
  }
  console.log(`Rolled back "${channel}" successfully:`, JSON.stringify(json, null, 2));
}

async function runPublish() {
  console.log(`[1/5] Type-checking & building bundle for channel "${channel}"...`);
  execSync('npm run typecheck', { cwd: rootDir, stdio: 'inherit' });
  execSync('npm run build', { cwd: rootDir, stdio: 'inherit' });

  const distDir = path.join(rootDir, 'dist');
  const indexHtml = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtml) || fs.statSync(indexHtml).size === 0) {
    console.error('Validation failed: dist/index.html is missing or empty.');
    process.exit(1);
  }

  let commitSha = 'local';
  try {
    commitSha = execSync('git rev-parse HEAD', { cwd: rootDir, encoding: 'utf8' }).trim();
  } catch {
    // ignore if git unavailable
  }
  const shortSha = commitSha.slice(0, 7);
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const version = `${pkg.version}-${stamp}-${shortSha}`;
  const zipPath = path.join(os.tmpdir(), `plazza-ota-${version}.zip`);

  console.log(`[2/5] Packaging ${version} -> ${zipPath}`);
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
  execSync(`zip -rq "${zipPath}" .`, { cwd: distDir, stdio: 'inherit' });

  const zipBytes = fs.readFileSync(zipPath);
  const sha256 = crypto.createHash('sha256').update(zipBytes).digest('hex');
  console.log(`[3/5] Validated zip: ${zipBytes.length} bytes | SHA-256: ${sha256}`);

  if (dryRun) {
    console.log(`[4/5] Dry run complete — bundle NOT uploaded.`);
    console.log(
      JSON.stringify(
        { dryRun: true, channel, version, sizeBytes: zipBytes.length, sha256, minNativeVersion, commitSha },
        null,
        2,
      ),
    );
    fs.unlinkSync(zipPath);
    return;
  }

  if (!token) {
    console.error('Missing OTA_PUBLISH_TOKEN environment variable.');
    fs.unlinkSync(zipPath);
    process.exit(1);
  }

  console.log(`[4/5] Uploading bundle to ${apiUrl}/admin/publish ...`);
  const res = await fetch(`${apiUrl}/admin/publish`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/zip',
      'X-Bundle-Version': version,
      'X-Bundle-Sha256': sha256,
      'X-Channel': channel,
      'X-Min-Native-Version': minNativeVersion,
      'X-Commit-Sha': commitSha,
    },
    body: zipBytes,
  });
  const json = await res.json();
  fs.unlinkSync(zipPath);

  if (!res.ok) {
    console.error('Publish failed:', res.status, json);
    process.exit(1);
  }

  console.log(`[5/5] Verifying live /update endpoint for channel "${channel}"...`);
  const verifyRes = await fetch(
    `${apiUrl}/update?appId=com.plazzamusic.app&platform=ios&version=0.0.0&nativeVersion=${encodeURIComponent(minNativeVersion)}&channel=${encodeURIComponent(channel)}`,
    { cache: 'no-store' },
  );
  const verifyJson = await verifyRes.json();
  console.log('Published & verified:', JSON.stringify({ publish: json, verify: verifyJson }, null, 2));
}

if (rollback) {
  runRollback().catch((err) => {
    console.error(err);
    process.exit(1);
  });
} else {
  runPublish().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
