/**
 * test.js – Basic integration tests for the TypeWriter Sim API
 * Run with: node test.js
 */

const http = require('http');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

function httpPost(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const options = {
      hostname: 'localhost',
      port: 3000,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
      },
    };
    const req = http.request(options, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw) }));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function httpGet(path) {
  return new Promise((resolve, reject) => {
    const req = http.get({ hostname: 'localhost', port: 3000, path }, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw) }));
    });
    req.on('error', reject);
  });
}

async function runTests() {
  console.log('\n🧪 TypeWriter Sim – API Tests\n' + '─'.repeat(40));

  // ── Test 1: Health check ────────────────────────────────────────────────
  console.log('\nTest 1: GET /api/health');
  try {
    const { status, body } = await httpGet('/api/health');
    assert(status === 200, 'Status 200');
    assert(body.status === 'ok', 'Body status is "ok"');
    assert(typeof body.timestamp === 'string', 'Timestamp present');
  } catch (e) {
    console.error('  ❌ FAIL: Server not reachable –', e.message);
    failed++;
  }

  // ── Test 2: Process normal text ─────────────────────────────────────────
  console.log('\nTest 2: POST /api/process – normal text');
  try {
    const text = 'Hello, World!';
    const { status, body } = await httpPost('/api/process', { text });
    assert(status === 200, 'Status 200');
    assert(Array.isArray(body.chars), 'chars is an array');
    assert(body.total === text.length, `total === ${text.length}`);
    assert(body.chars[0].char === 'H', 'First char is "H"');
    assert(body.chars[6].type === 'space', 'Space detected as type=space');
    assert(body.chars[5].type === 'punctuation', 'Comma detected as type=punctuation');
    body.chars.forEach(c => {
      assert(typeof c.delay === 'number' && c.delay >= 20, `delay >= 20 for char "${c.char}"`);
    });
  } catch (e) {
    console.error('  ❌ FAIL:', e.message);
    failed++;
  }

  // ── Test 3: Process text with newlines ──────────────────────────────────
  console.log('\nTest 3: POST /api/process – newlines');
  try {
    const { status, body } = await httpPost('/api/process', { text: 'Line1\nLine2' });
    assert(status === 200, 'Status 200');
    assert(body.chars[5].type === 'newline', 'Newline char detected');
    assert(body.chars[5].delay >= 100, 'Newline has longer delay');
  } catch (e) {
    console.error('  ❌ FAIL:', e.message);
    failed++;
  }

  // ── Test 4: Missing body ─────────────────────────────────────────────────
  console.log('\nTest 4: POST /api/process – missing body → 400');
  try {
    const { status } = await httpPost('/api/process', {});
    assert(status === 400, 'Status 400 for missing text');
  } catch (e) {
    console.error('  ❌ FAIL:', e.message);
    failed++;
  }

  // ── Test 5: Empty string ─────────────────────────────────────────────────
  console.log('\nTest 5: POST /api/process – empty string → 400');
  try {
    const { status } = await httpPost('/api/process', { text: '' });
    assert(status === 400, 'Status 400 for empty string');
  } catch (e) {
    console.error('  ❌ FAIL:', e.message);
    failed++;
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(40));
  console.log(`Results: ${passed} passed, ${failed} failed`);
  if (failed === 0) {
    console.log('🎉 All tests passed!\n');
    process.exit(0);
  } else {
    console.log('⚠️  Some tests failed.\n');
    process.exit(1);
  }
}

runTests();
