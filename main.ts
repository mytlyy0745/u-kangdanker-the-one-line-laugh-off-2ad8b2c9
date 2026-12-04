// Entry program for make.fun competition u-kangdanker-the-one-line-laugh-off-2ad8b2c9.
// Reads entry.txt, enforces the competition's output gate, writes the text
// byte-identical to $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt),
// reads the output back and exits non-zero unless the bytes match.
// Node 22+, standard library only, deterministic: no network, no randomness.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

function fail(message) {
  console.error('gate failed: ' + message);
  process.exit(1);
}

// Improvement B: the whole output gate lives in one function that runs BEFORE
// any filesystem side effect (no directory is created, no byte is written)
// so a bad entry fails fast with a clear message and leaves nothing behind.
function validateGate(bytes) {
  const text = bytes.toString('utf8');
  // Reject non-UTF-8 input: decoding then re-encoding must round-trip exactly.
  if (!Buffer.from(text, 'utf8').equals(bytes)) {
    fail('entry.txt is not valid UTF-8');
  }
  if (text.trim().length === 0) fail('entry must not be only white space');
  // Gate: 1 to 200 characters, a single line, not only white space.
  const chars = [...text].length;
  if (chars < 1 || chars > 200) fail('entry must be 1 to 200 characters, got ' + chars);
  if (/[\r\n]/.test(text)) fail('entry must be a single line');
  return text;
}

const root = dirname(fileURLToPath(import.meta.url));
const inputPath = join(root, 'entry.txt');
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const outPath = join(outDir, 'entry.txt');

// Improvement A: confirm the input file exists first so a missing entry.txt
// fails with a clear message instead of a raw ENOENT stack trace.
if (!existsSync(inputPath)) fail('entry.txt not found at ' + inputPath);

const bytes = readFileSync(inputPath);
validateGate(bytes);

const text = bytes.toString('utf8');
// Improvement A (continued): make sure the output file's parent directory
// exists before writing (create it if missing), then verify it really is a
// directory — a stale file at that path must fail loudly, not mid-write.
const parentDir = dirname(outPath);
mkdirSync(parentDir, { recursive: true });
if (!existsSync(parentDir) || !statSync(parentDir).isDirectory()) {
  fail('output parent directory is not a usable directory: ' + parentDir);
}
mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, bytes);
const written = readFileSync(outPath);
if (!written.equals(bytes)) {
  console.error('output mismatch: bytes written differ from entry.txt');
  process.exit(1);
}
console.log('ok: wrote ' + written.length + ' bytes to ' + outPath);
