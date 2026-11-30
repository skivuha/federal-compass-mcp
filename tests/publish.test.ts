import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkManifest, publishMcp, publishNpm } from '../.github/scripts/publish.mjs';

const pkg = { name: 'example', version: '1.2.3', mcpName: 'io.github.owner/example' };
const artifact = { filename: 'example-1.2.3.tgz', integrity: 'sha512-test' };
const manifest = {
  name: pkg.mcpName, version: pkg.version,
  packages: [{
    registryType: 'npm', identifier: pkg.name, version: pkg.version,
    registryBaseUrl: 'https://registry.npmjs.org', transport: { type: 'stdio' },
  }],
};
const npmRecord = { ...pkg, dist: { integrity: artifact.integrity } };
const mcpRecord = {
  server: manifest,
  _meta: { 'io.modelcontextprotocol.registry/official': { status: 'active' } },
};
const get = vi.fn();
const run = vi.fn();
const reply = (status: number, data = {}) => Response.json(data, { status });
const pack = () => run.mockReturnValueOnce(JSON.stringify([artifact]));
const publishCalls = () => run.mock.calls.filter(([, args]) => args[0] === 'publish');

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', get);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('release publication', () => {
  it('rejects inconsistent release manifests before publishing', () => {
    expect(() => checkManifest(pkg, manifest)).not.toThrow();
    for (const wrong of [
      { ...manifest, name: 'other' }, { ...manifest, version: '1.0.0' },
      { ...manifest, packages: [{ ...manifest.packages[0], version: '1.0.0' }] },
      { ...manifest, packages: [{ ...manifest.packages[0], identifier: 'other' }] },
    ]) expect(() => checkManifest(pkg, wrong)).toThrow();
  });

  it('publishes npm once and waits for the exact public version', async () => {
    pack();
    get.mockResolvedValueOnce(reply(404)).mockResolvedValueOnce(reply(404))
      .mockResolvedValueOnce(reply(503)).mockResolvedValueOnce(reply(200, npmRecord));
    const done = publishNpm(pkg, run);
    await vi.runAllTimersAsync();
    await done;
    expect(publishCalls()).toEqual([['npm', ['publish', artifact.filename, '--provenance', '--access', 'public', '--fetch-retries=0']]]);
    expect(get.mock.calls.every(([url]) => String(url).endsWith('/example/1.2.3'))).toBe(true);
    expect(get).toHaveBeenCalledTimes(4);
  });

  it('only resumes npm if the tarball matches', async () => {
    pack();
    get.mockResolvedValueOnce(reply(200, npmRecord));
    await publishNpm(pkg, run);
    pack();
    get.mockResolvedValueOnce(reply(200, { ...npmRecord, dist: { integrity: 'sha512-other' } }));
    await expect(publishNpm(pkg, run)).rejects.toThrow(/integrity/i);
    expect(publishCalls()).toHaveLength(0);
  });

  it.each(['ETIMEDOUT', 'E503 Service Unavailable', 'EPUBLISHCONFLICT'])(
    'verifies npm after an ambiguous submission: %s', async error => {
      pack();
      run.mockImplementationOnce(() => { throw Error(error); });
      get.mockResolvedValueOnce(reply(404)).mockResolvedValueOnce(reply(200, npmRecord));
      await publishNpm(pkg, run);
      expect(publishCalls()).toHaveLength(1);
    },
  );

  it('stops on npm authorization errors', async () => {
    pack();
    run.mockImplementationOnce(() => { throw Error('E403 Forbidden'); });
    get.mockResolvedValueOnce(reply(404));
    await expect(publishNpm(pkg, run)).rejects.toThrow(/E403/);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('only treats an HTTP 404 as permission to write', async () => {
    pack();
    get.mockResolvedValueOnce(Response.json(null));
    await expect(publishNpm(pkg, run)).rejects.toThrow(/invalid/i);
    expect(publishCalls()).toHaveLength(0);
  });

  it('stops waiting after ten minutes even if npm never exposes the version', async () => {
    pack();
    get.mockImplementation(() => reply(404));
    const start = Date.now();
    const failure = expect(publishNpm(pkg, run)).rejects.toThrow(/timed out/i);
    await vi.runAllTimersAsync();
    await failure;
    expect(Date.now() - start).toBe(600_000);
    expect(publishCalls()).toHaveLength(1);
  });

  it('retries the registry validation lag and temporary outages with backoff', async () => {
    get.mockImplementation(() => reply(404));
    const times: number[] = [];
    run.mockImplementation((_cmd, args) => {
      if (args[0] !== 'publish') return;
      times.push(Date.now());
      if (times.length === 1) throw Error("server returned status 400: NPM package 'example' exists, but version '1.2.3' was not found (status: 404)");
      if (times.length === 2) throw Error('server returned status 503: unavailable');
      get.mockResolvedValueOnce(reply(200, mcpRecord));
    });
    const done = publishMcp(manifest, run);
    await vi.runAllTimersAsync();
    await done;
    expect(times).toHaveLength(3);
    expect(times[2] - times[1]).toBeGreaterThan(times[1] - times[0]);
    expect(get.mock.calls.every(([url]) => String(url).endsWith('/io.github.owner%2Fexample/versions/1.2.3'))).toBe(true);
  });

  it.each(['401: unauthorized', '403: forbidden', '400: invalid manifest', '400: NPM package ownership validation failed'])(
    'stops immediately on a permanent MCP error %s', async error => {
      get.mockResolvedValueOnce(reply(404));
      run.mockReturnValueOnce('').mockImplementation(() => { throw Error('server returned status ' + error); });
      await expect(publishMcp(manifest, run)).rejects.toThrow(error);
      expect(publishCalls()).toHaveLength(1);
    },
  );

  it('makes at most five MCP writes during an outage', async () => {
    get.mockImplementation(() => reply(404));
    run.mockReturnValueOnce('').mockImplementation(() => { throw Error('server returned status 429: throttled'); });
    const failure = expect(publishMcp(manifest, run)).rejects.toThrow(/429/);
    await vi.runAllTimersAsync();
    await failure;
    expect(publishCalls()).toHaveLength(5);
  });

  it('recognizes an earlier successful MCP write after a lost response', async () => {
    get.mockResolvedValueOnce(reply(404)).mockResolvedValueOnce(reply(200, mcpRecord));
    run.mockReturnValueOnce('').mockImplementation(() => { throw Error('connection reset by peer'); });
    const done = publishMcp(manifest, run);
    await vi.runAllTimersAsync();
    await done;
    expect(publishCalls()).toHaveLength(1);
  });

  it.each([
    "NPM rate-limited the metadata request for package 'example' (status: 429). Likely transient, retry later",
    "NPM upstream error fetching metadata for package 'example' (status: 503). Likely transient, retry later",
    "NPM could not confirm package 'example' version '1.2.3' (version status: 404, package check inconclusive). Likely transient, retry later",
    'failed to fetch package metadata from NPM: context deadline exceeded',
  ])('retries a wrapped npm failure: %s', async detail => {
    get.mockImplementation(() => reply(404));
    run.mockReturnValueOnce('').mockImplementationOnce(() => { throw Error('server returned status 400: ' + detail); })
      .mockImplementationOnce(() => { get.mockResolvedValueOnce(reply(200, mcpRecord)); });
    const done = expect(publishMcp(manifest, run)).resolves.toBeUndefined();
    await vi.runAllTimersAsync();
    await done;
    expect(publishCalls()).toHaveLength(2);
  });

  it('recognizes a lost response to the fifth MCP write', async () => {
    get.mockImplementation(() => reply(404));
    run.mockImplementation((_cmd, args) => {
      if (args[0] !== 'publish') return;
      if (publishCalls().length === 5) get.mockResolvedValueOnce(reply(200, mcpRecord));
      throw Error('connection reset by peer');
    });
    const result = publishMcp(manifest, run);
    await vi.runAllTimersAsync();
    await result;
    expect(publishCalls()).toHaveLength(5);
  });

  it.each([true, false])('checks the record after a duplicate-version HTTP 400 (matches: %s)', async matches => {
    const record = matches ? mcpRecord : { ...mcpRecord, server: { ...manifest, packages: [] } };
    get.mockResolvedValueOnce(reply(404)).mockResolvedValueOnce(reply(200, record));
    run.mockReturnValueOnce('').mockImplementation(() => {
      throw Error('server returned status 400: invalid version: cannot publish duplicate version: io.github.owner/example@1.2.3 already exists');
    });
    const result = publishMcp(manifest, run);
    if (matches) await expect(result).resolves.toBeUndefined();
    else await expect(result).rejects.toThrow(/match/i);
    expect(publishCalls()).toHaveLength(1);
  });

  it.each([
    { packages: [...manifest.packages, ...manifest.packages] },
    { remotes: [{ type: 'streamable-http', url: 'https://example.org/mcp' }] },
    { packages: [{ ...manifest.packages[0], registryBaseUrl: 'https://example.org' }] },
    { packages: [{ ...manifest.packages[0], transport: { type: 'sse' } }] },
    { packages: [{ ...manifest.packages[0], packageArguments: [{ type: 'positional', value: 'other' }] }] },
  ])('rejects a different installation configuration', async change => {
    get.mockResolvedValueOnce(reply(200, { ...mcpRecord, server: { ...manifest, ...change } }));
    await expect(publishMcp(manifest, run)).rejects.toThrow(/match/i);
    expect(run).not.toHaveBeenCalled();
  });

  it('accepts the registry serialization of the legacy required field', async () => {
    const variable = { name: 'EXAMPLE', description: 'An example' };
    const local = { ...manifest, packages: [{ ...manifest.packages[0], environmentVariables: [{ ...variable, required: true }] }] };
    const stored = { ...manifest, packages: [{ ...manifest.packages[0], environmentVariables: [variable] }] };
    get.mockResolvedValueOnce(reply(200, { ...mcpRecord, server: stored }));
    await publishMcp(local, run);
    expect(run).not.toHaveBeenCalled();
  });

  it('skips an active matching MCP version and rejects a different package', async () => {
    get.mockResolvedValueOnce(reply(200, mcpRecord));
    await publishMcp(manifest, run);
    get.mockResolvedValueOnce(reply(200, { ...mcpRecord, server: { ...manifest, packages: [] } }));
    await expect(publishMcp(manifest, run)).rejects.toThrow(/match/i);
    expect(run).not.toHaveBeenCalled();
  });
});
