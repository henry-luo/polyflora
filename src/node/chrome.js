// Find and drive a headless Chrome, Chromium or Edge for PNG renders and
// billboard exports. The DevTools protocol runs over a pipe, so no port is
// opened and no browser download is needed.
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, delimiter, join } from 'node:path';

const exists = (p) => { try { return statSync(p).isFile(); } catch { return false; } };

function installed() {
  const home = homedir();
  if (process.platform === 'darwin') {
    return ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser', 'Google Chrome Canary']
      .flatMap((app) => ['/Applications', join(home, 'Applications')].map((dir) => join(dir, `${app}.app/Contents/MacOS/${app}`)));
  }
  if (process.platform === 'win32') {
    const roots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
    return roots.flatMap((root) => [
      join(root, 'Google/Chrome/Application/chrome.exe'), join(root, 'Microsoft/Edge/Application/msedge.exe'),
      join(root, 'Chromium/Application/chrome.exe'), join(root, 'BraveSoftware/Brave-Browser/Application/brave.exe'),
    ]);
  }
  const path = (process.env.PATH ?? '').split(delimiter).filter(Boolean);
  return ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser']
    .flatMap((name) => path.map((dir) => join(dir, name)));
}

// Browsers installed with `npx puppeteer browsers install chrome-headless-shell`.
function cached() {
  const names = new Set(['chrome-headless-shell', 'chrome-headless-shell.exe', 'chrome', 'chrome.exe', 'Google Chrome for Testing']);
  const version = (s) => (s.match(/\d+(\.\d+)*$/)?.[0] ?? '0').split('.').map(Number);
  const newer = (a, b) => { const x = version(a), y = version(b); for (let i = 0; i < 4; i++) if ((y[i] ?? 0) !== (x[i] ?? 0)) return (y[i] ?? 0) - (x[i] ?? 0); return 0; };
  const find = (dir, depth) => {
    let entries;
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return null; }
    for (const e of entries) if (!e.isDirectory() && names.has(e.name)) return join(dir, e.name);
    if (depth > 0) for (const e of entries) if (e.isDirectory()) { const hit = find(join(dir, e.name), depth - 1); if (hit) return hit; }
    return null;
  };
  const root = process.env.PUPPETEER_CACHE_DIR ?? join(homedir(), '.cache/puppeteer');
  const out = [];
  for (const kind of ['chrome-headless-shell', 'chrome']) {
    let versions = [];
    try { versions = readdirSync(join(root, kind)).sort(newer); } catch {}
    for (const v of versions) { const hit = find(join(root, kind, v), 5); if (hit) out.push(hit); }
  }
  return out;
}

/** The browser to use: `explicit`, POLYFLORA_BROWSER, an installed Chrome-based browser, or one in the puppeteer cache. */
export function findBrowser(explicit = null) {
  const named = explicit ?? process.env.POLYFLORA_BROWSER ?? process.env.PUPPETEER_EXECUTABLE_PATH ?? process.env.CHROME_PATH;
  if (named) {
    if (!exists(named)) throw new Error(`No browser at ${named}`);
    return named;
  }
  const hit = [...installed(), ...cached()].find(exists);
  if (hit) return hit;
  throw new Error('PNG and billboard export need Chrome, Chromium or Edge. Install one, pass --browser <path>, or run ' +
    '"npx @puppeteer/browsers install chrome-headless-shell@stable" and pass the path it prints.');
}

// One DevTools connection: commands return promises, events go to listeners.
class Connection {
  constructor(input, output) {
    this.input = input;
    this.next = 1;
    this.calls = new Map();
    this.listeners = new Set();
    let buffer = '';
    output.setEncoding('utf8');
    output.on('data', (text) => {
      buffer += text;
      let end;
      while ((end = buffer.indexOf('\0')) >= 0) {
        const message = JSON.parse(buffer.slice(0, end));
        buffer = buffer.slice(end + 1);
        const call = message.id != null && this.calls.get(message.id);
        if (call) {
          this.calls.delete(message.id);
          if (message.error) call.reject(new Error(`${call.method}: ${message.error.message}`));
          else call.resolve(message.result);
        } else if (message.method) {
          for (const listen of this.listeners) listen(message);
        }
      }
    });
  }
  send(method, params = {}, sessionId) {
    const id = this.next++;
    return new Promise((resolve, reject) => {
      this.calls.set(id, { resolve, reject, method });
      this.input.write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
    });
  }
  fail(error) {
    for (const call of this.calls.values()) call.reject(error);
    this.calls.clear();
  }
}

export class Browser {
  /** Launch a headless browser. */
  static async launch({ executable = findBrowser(), args = [] } = {}) {
    const profile = mkdtempSync(join(tmpdir(), 'polyflora-browser-'));
    const shell = /headless-shell/i.test(basename(executable));
    const gpu = process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'];
    const child = spawn(executable, [
      '--remote-debugging-pipe', `--user-data-dir=${profile}`, shell ? '--headless' : '--headless=new',
      '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-component-update',
      '--disable-background-networking', '--disable-default-apps', '--mute-audio', '--hide-scrollbars', '--ignore-gpu-blocklist',
      ...gpu, ...args, 'about:blank',
    ], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
    let log = '';
    child.stderr.on('data', (d) => { log = (log + d).slice(-4000); });
    const browser = new Browser(child, new Connection(child.stdio[3], child.stdio[4]), profile);
    const exited = new Promise((_, reject) => child.once('exit', (code) =>
      reject(new Error(`The browser exited (${code}) before it was ready${log ? ':\n' + log.trim() : ''}`))));
    child.once('error', (error) => browser.connection.fail(error));
    child.once('exit', () => browser.connection.fail(new Error('The browser closed')));
    let timer;
    try {
      await Promise.race([browser.connection.send('Browser.getVersion'), exited,
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('The browser did not start within 30 s')), 30000); })]);
    } catch (error) {
      await browser.close();
      throw error;
    } finally {
      clearTimeout(timer);
    }
    exited.catch(() => {});
    return browser;
  }
  constructor(child, connection, profile) {
    Object.assign(this, { child, connection, profile });
    this.cleanup = () => { try { child.kill('SIGKILL'); } catch {} };
    process.once('exit', this.cleanup);
  }
  /** A new tab of the given viewport size. */
  async page({ width = 1024, height = 1024 } = {}) {
    const { targetId } = await this.connection.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.connection.send('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this.connection, sessionId);
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.resize(width, height);
    return page;
  }
  async close() {
    process.removeListener('exit', this.cleanup);
    if (this.child.exitCode == null) {
      const gone = new Promise((resolve) => this.child.once('exit', resolve));
      this.connection.send('Browser.close').catch(() => {});
      let timer;
      await Promise.race([gone, new Promise((resolve) => { timer = setTimeout(resolve, 3000); })]);
      clearTimeout(timer);
      this.cleanup();
    }
    rmSync(this.profile, { recursive: true, force: true, maxRetries: 3 });
  }
}

export class Page {
  constructor(connection, sessionId) {
    Object.assign(this, { connection, sessionId });
    this.errors = [];
    connection.listeners.add((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Runtime.exceptionThrown') this.errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') this.errors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
    });
  }
  send(method, params) { return this.connection.send(method, params, this.sessionId); }
  resize(width, height) {
    return this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  }
  event(method, timeout = 60000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.connection.listeners.delete(listen); reject(new Error(`Timed out waiting for ${method}`)); }, timeout);
      const listen = (m) => {
        if (m.sessionId !== this.sessionId || m.method !== method) return;
        clearTimeout(timer);
        this.connection.listeners.delete(listen);
        resolve(m.params);
      };
      this.connection.listeners.add(listen);
    });
  }
  async goto(url, timeout) {
    const loaded = this.event('Page.loadEventFired', timeout);
    const { errorText } = await this.send('Page.navigate', { url });
    if (errorText) throw new Error(`Could not open ${url}: ${errorText}`);
    await loaded;
  }
  /** Run `fn(arg)` in the page and return its JSON result. */
  async evaluate(fn, arg) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', {
      expression: `(${fn})(${JSON.stringify(arg)})`, awaitPromise: true, returnByValue: true,
    });
    if (exceptionDetails) {
      const text = exceptionDetails.exception?.description ?? exceptionDetails.text;
      throw new Error(text.replace(/^Error: /, '').split('\n    at ')[0]);
    }
    return result.value;
  }
}

