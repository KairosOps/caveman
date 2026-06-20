'use strict';

const fs = require('fs');

function stripJsonComments(src) {
  if (typeof src !== 'string') return src;
  let out = '';
  let i = 0;
  const n = src.length;
  let inString = false;
  let stringChar = '';
  let inLine = false;
  let inBlock = false;

  while (i < n) {
    const c = src[i];
    const next = i + 1 < n ? src[i + 1] : '';

    if (inLine) {
      if (c === '\n') { inLine = false; out += c; }
      i++;
      continue;
    }

    if (inBlock) {
      if (c === '*' && next === '/') { inBlock = false; i += 2; continue; }
      i++;
      continue;
    }

    if (inString) {
      out += c;
      if (c === '\\') {
        if (i + 1 < n) { out += src[i + 1]; i += 2; continue; }
      }
      if (c === stringChar) inString = false;
      i++;
      continue;
    }

    if (c === '"' || c === "'") {
      inString = true;
      stringChar = c;
      out += c;
      i++;
      continue;
    }

    if (c === '/' && next === '/') { inLine = true; i += 2; continue; }
    if (c === '/' && next === '*') { inBlock = true; i += 2; continue; }
    out += c;
    i++;
  }

  return out.replace(/,(\s*[}\]])/g, '$1');
}

function readSettings(p, options = {}) {
  if (!fs.existsSync(p)) return {};
  let raw;
  try {
    raw = fs.readFileSync(p, 'utf8');
  } catch (e) {
    if (!options.silent) {
      process.stderr.write(`caveman: cannot read ${p}: ${e.message}\n`);
    }
    return null;
  }

  if (raw.charCodeAt(0) === 0xfeff) {
    raw = raw.slice(1);
  }

  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch (_) {
    // Fall through to JSONC parsing.
  }

  try {
    return JSON.parse(stripJsonComments(raw));
  } catch (e) {
    if (!options.silent) {
      process.stderr.write(
        `caveman: warning - ${p} is not valid JSON or JSONC: ${e.message}\n`,
      );
    }
    return null;
  }
}

module.exports = {
  stripJsonComments,
  readSettings,
};
