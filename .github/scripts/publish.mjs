import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function command(program, args) {
  const result = spawnSync(program, args, { encoding: 'utf8', timeout: 120_000 });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${program} ${args[0]} failed: ${result.stderr}\n${result.stdout}`);
  }
  return result.stdout;
}

export function checkManifest(pkg, manifest) {
  const [entry] = manifest.packages;
  if (!pkg.name || !pkg.version || !pkg.mcpName || pkg.mcpName !== manifest.name ||
      pkg.version !== manifest.version || manifest.packages.length !== 1 ||
      entry.registryType !== 'npm' || entry.identifier !== pkg.name || entry.version !== pkg.version) {
    throw new Error('package.json and server.json must identify the same npm release');
  }
}

// A confirmed 404 allows a write. An unavailable registry never does.
async function lookup(url, { waitForRecord = false, timeout = 60_000 } = {}) {
  const deadline = Date.now() + timeout;
  let last;
  do {
    let response;
    try {
      response = await fetch(url, {
        cache: 'no-store',
        signal: AbortSignal.timeout(Math.max(1, Math.min(10_000, deadline - Date.now()))),
      });
      if (response.ok) return await response.json();
    } catch (error) {
      last = error.message;
    }
    if (response && !response.ok) {
      const status = response.status;
      if (status === 404 && !waitForRecord) return null;
      if (![404, 408, 429].includes(status) && status < 500) throw new Error(`GET ${url}: HTTP ${status}`);
      last = `HTTP ${status}`;
    }
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    console.log(`Waiting for ${url} (${last})`);
    await sleep(Math.min(15_000, remaining));
  } while (Date.now() < deadline);
  throw new Error(`Timed out waiting for ${url} (${last})`);
}

export async function publishNpm(pkg, run = command) {
  const url = `https://registry.npmjs.org/${encodeURIComponent(pkg.name)}/${encodeURIComponent(pkg.version)}`;
  const [artifact] = JSON.parse(run('npm', ['pack', '--json']));
  let record = await lookup(url);
  if (!record) {
    try {
      run('npm', ['publish', artifact.filename, '--provenance', '--access', 'public']);
    } catch (error) {
      // Another run may have submitted this immutable version before it became visible.
      if (!/EPUBLISHCONFLICT|cannot publish over (?:the )?previously published versions/i.test(error.message)) throw error;
    }
    record = await lookup(url, { waitForRecord: true, timeout: 600_000 });
  }
  if (record.name !== pkg.name || record.version !== pkg.version || record.mcpName !== pkg.mcpName ||
      !artifact.integrity || record.dist?.integrity !== artifact.integrity) {
    throw new Error(`npm release identity or tarball integrity mismatch at ${url}`);
  }
  console.log(`Verified npm release ${pkg.name}@${pkg.version}`);
}

function checkMcp(record, manifest) {
  const entry = record.server?.packages?.find(p => p.registryType === 'npm');
  if (record.server?.name !== manifest.name || record.server.version !== manifest.version ||
      entry?.identifier !== manifest.packages[0].identifier || entry.version !== manifest.version ||
      record._meta?.['io.modelcontextprotocol.registry/official']?.status !== 'active') {
    throw new Error('Existing MCP Registry record does not match this active npm release');
  }
  console.log(`Verified MCP Registry release ${manifest.name}@${manifest.version}`);
}

function temporaryPublishError(message) {
  const status = /server returned status (\d{3})/i.exec(message)?.[1];
  if (status === '400') return /NPM package .* exists, but version .* was not found \(status: 404\)/i.test(message);
  if (status) return ['408', '429'].includes(status) || /^5\d\d$/.test(status);
  return /connection reset|connection refused|timed? ?out|ETIMEDOUT|temporary failure|unexpected EOF|context deadline exceeded/i.test(message);
}

export async function publishMcp(manifest, run = command) {
  const url = `https://registry.modelcontextprotocol.io/v0.1/servers/${encodeURIComponent(manifest.name)}/versions/${encodeURIComponent(manifest.version)}`;
  for (let attempt = 1; attempt <= 5; attempt++) {
    const record = await lookup(url);
    if (record) return checkMcp(record, manifest);
    if (attempt === 1) run('./mcp-publisher', ['login', 'github-oidc']);
    try {
      run('./mcp-publisher', ['publish']);
    } catch (error) {
      if (!/server returned status 409\b/i.test(error.message)) {
        if (attempt === 5 || !temporaryPublishError(error.message)) throw error;
        const delay = 15 * 2 ** (attempt - 1);
        console.log(`MCP publish attempt ${attempt} failed temporarily. Retrying in ${delay}s.`);
        await sleep(delay * 1000);
        continue;
      }
      // A concurrent or previously accepted write can return a conflict.
    }
    return checkMcp(await lookup(url, { waitForRecord: true }), manifest);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const manifest = JSON.parse(readFileSync('server.json', 'utf8'));
  checkManifest(pkg, manifest);
  switch (process.argv[2]) {
    case 'npm': await publishNpm(pkg); break;
    case 'mcp': await publishMcp(manifest); break;
    default: throw new Error('Expected npm or mcp publication phase');
  }
}
