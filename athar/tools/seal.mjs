#!/usr/bin/env node
/* أداة ختم الحل
   ختم:   node tools/seal.mjs case-01
          يقرأ authoring/case-01.secret.json ويكتب public/cases/case-01.sealed.js
   فتح:   node tools/seal.mjs open case-01 reem m4 e3
          يستعيد الملخص من الملف المختوم إن كانت الإجابة صحيحة (لاستعادة نص فُقد) */
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const core = require(path.join(root, 'public/core.js'));

const SAFE_ID = /^[a-z0-9-]+$/;

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

async function loadSealed(id) {
  const src = await readFile(path.join(root, 'public/cases', `${id}.sealed.js`), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(src, sandbox);
  return sandbox.window.ATHAR_SEALED[id];
}

async function seal(id) {
  const secret = JSON.parse(await readFile(path.join(root, 'authoring', `${id}.secret.json`), 'utf8'));
  if (secret.case !== id) fail(`case mismatch: ${secret.case}`);
  const sealed = await core.sealSolution(secret);
  const back = await core.checkVerdict(sealed, secret.solution);
  if (!back.debrief) fail('self-check failed');
  const out =
    '/* مختوم آلياً بواسطة tools/seal.mjs — لا تعدّله يدوياً */\n' +
    'window.ATHAR_SEALED = window.ATHAR_SEALED || {};\n' +
    `window.ATHAR_SEALED[${JSON.stringify(id)}] = ${JSON.stringify(sealed, null, 2)};\n`;
  const file = path.join(root, 'public/cases', `${id}.sealed.js`);
  await writeFile(file, out);
  console.log(`sealed → ${path.relative(root, file)}`);
}

async function open(id, suspect, motive, evidence) {
  const sealed = await loadSealed(id);
  const r = await core.checkVerdict(sealed, { suspect, motive, evidence });
  if (!r.debrief) fail(`wrong: suspect=${r.suspect} motive=${r.motive} evidence=${r.evidence}`);
  console.log(JSON.stringify({ case: id, solution: { suspect, motive, evidence }, debrief: r.debrief }, null, 2));
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'open') {
  if (rest.length !== 4 || !SAFE_ID.test(rest[0])) fail('usage: seal.mjs open <case-id> <suspect> <motive> <evidence>');
  await open(...rest);
} else {
  if (!cmd || !SAFE_ID.test(cmd)) fail('usage: seal.mjs <case-id> | open <case-id> <suspect> <motive> <evidence>');
  await seal(cmd);
}
