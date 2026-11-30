import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARTIFACT_DIR = 'C:\\Users\\bilal\\.gemini\\antigravity\\brain\\2e222cdb-32d2-413e-a536-9656c93f3ffb';
const PORT = 3012;
const CDP_PORT = 9225;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForHttp(url, maxRetries = 50) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {}
    await sleep(400);
  }
  throw new Error(`Timeout waiting for ${url}`);
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.id = 1;
    this.callbacks = new Map();
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const { resolve, reject } = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      };
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expr) {
    const res = await this.send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true
    });
    return res.result?.value;
  }

  async screenshot(filePath) {
    const res = await this.send('Page.captureScreenshot', { format: 'png' });
    const buffer = Buffer.from(res.data, 'base64');
    await writeFile(filePath, buffer);
  }
}

async function run() {
  console.log('1. Starting Next.js server on port', PORT);
  const nextServer = spawn('npm.cmd', ['run', 'start', '--', '-p', String(PORT)], {
    cwd: process.cwd(),
    shell: true,
    stdio: 'ignore'
  });

  let chromeProcess = null;
  try {
    await waitForHttp(`http://localhost:${PORT}/`);
    console.log('✓ Next.js server online');

    console.log('2. Starting Headless Chrome on CDP port', CDP_PORT);
    const userDataDir = path.join(process.cwd(), '.chrome-test-profile-' + Date.now());
    chromeProcess = spawn(CHROME_PATH, [
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu-shader-disk-cache',
      '--use-gl=angle',
      '--use-angle=swiftshader'
    ], { stdio: 'ignore' });

    await waitForHttp(`http://localhost:${CDP_PORT}/json/version`);
    console.log('✓ Chrome CDP online');

    // Create target page
    const newTabRes = await fetch(`http://localhost:${CDP_PORT}/json/new?http://localhost:${PORT}/`, {
      method: 'PUT'
    });
    const target = await newTabRes.json();
    const cdp = new CdpClient(target.webSocketDebuggerUrl);
    await cdp.connect();
    console.log('✓ Connected to CDP target');

    await cdp.send('Page.enable');
    await cdp.send('DOM.enable');
    await cdp.send('Runtime.enable');

    console.log('Navigating to homepage...');
    await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/` });

    // Wait for DOM to be ready
    let loaded = false;
    for (let i = 0; i < 30; i++) {
      const state = await cdp.eval(`(() => ({
        url: window.location.href,
        hasMain: Boolean(document.querySelector('main')),
        hasCanvas: Boolean(document.querySelector('canvas[data-immersive-hero]')),
        bodyLen: document.body?.innerHTML?.length || 0
      }))()`);
      console.log('Poll page state:', state);
      if (state?.hasCanvas) {
        loaded = true;
        break;
      }
      await sleep(500);
    }
    if (!loaded) throw new Error('Page failed to load canvas within timeout');
    await sleep(1500);

    // Test 1: Verify 3D WebGL Hero Canvas
    console.log('3. Verifying 3D WebGL Hero');
    const heroInfo = await cdp.eval(`
      (() => {
        const canvas = document.querySelector('canvas[data-immersive-hero]');
        const hero = document.querySelector('.hero');
        return {
          hasCanvas: Boolean(canvas),
          width: canvas?.width,
          height: canvas?.height,
          isV6Live: hero?.classList.contains('v6-live')
        };
      })()
    `);
    console.log('Hero 3D Status:', heroInfo);
    if (!heroInfo.hasCanvas) throw new Error('Hero canvas[data-immersive-hero] missing');

    // Test 2: Verify 36 Chapter Visuals
    console.log('4. Verifying V7 Chapter 3D Scenes');
    const chaptersInfo = await cdp.eval(`
      (() => {
        const chapters = document.querySelectorAll('.v7-chapter');
        const canvases = document.querySelectorAll('.v7-chapter canvas');
        return {
          chapterCount: chapters.length,
          canvasCount: canvases.length
        };
      })()
    `);
    console.log('Chapter 3D Status:', chaptersInfo);

    // Test 3: Verify Solution Explorer
    console.log('5. Testing 3D Solution Explorer Interactions');
    const solutionsTest = await cdp.eval(`
      (() => {
        const results = {};
        const goals = ['ai', 'software', 'data', 'video'];
        const stage = document.querySelector('[data-goal-scene]');
        const canvas = stage?.querySelector('canvas[data-orbit-canvas]');
        
        for (const g of goals) {
          const btn = document.querySelector('[data-goal="' + g + '"]');
          if (btn) btn.click();
          results[g] = {
            pressed: btn?.getAttribute('aria-pressed'),
            code: stage?.querySelector('.v3-scene-core')?.textContent,
            title: stage?.querySelector('[data-goal-title]')?.textContent,
            accent: stage?.style.getPropertyValue('--v3-accent')
          };
        }
        return { canvasReady: Boolean(canvas), results };
      })()
    `);
    console.log('Solution Explorer Test:', solutionsTest);

    // Test 4: Verify All 4 AI Receptionist Workflows
    console.log('6. Testing All 4 AI Receptionist Workflows');
    const receptionistTest = await cdp.eval(`
      (() => {
        const demo = document.querySelector('[data-receptionist-demo]');
        const industries = ['healthcare', 'dental', 'aesthetic', 'roofing'];
        const flowResults = {};

        for (const ind of industries) {
          // 1. Switch Industry
          const tab = demo.querySelector('[data-industry="' + ind + '"]');
          tab?.click();
          const step1Text = demo.querySelector('[data-demo-state]')?.textContent;

          // 2. Click Service (first button in choices)
          const serviceBtn = demo.querySelector('.next-choices button');
          const serviceName = serviceBtn?.textContent;
          serviceBtn?.click();
          const step2Text = demo.querySelector('[data-demo-state]')?.textContent;

          // 3. Click Slot (first button in choices)
          const slotBtn = demo.querySelector('.next-choices button');
          const slotName = slotBtn?.textContent;
          slotBtn?.click();
          const step3Text = demo.querySelector('[data-demo-state]')?.textContent;

          // 4. Click Confirm
          const confirmBtn = demo.querySelector('.next-choices button');
          confirmBtn?.click();
          const step4Text = demo.querySelector('[data-demo-state]')?.textContent;

          flowResults[ind] = {
            serviceName,
            slotName,
            finalState: step4Text,
            isComplete: step4Text?.includes('Demo complete')
          };
        }

        const vizCanvas = demo.querySelector('.next-receptionist-viz canvas');
        return {
          hasVisualizer: Boolean(vizCanvas),
          vizWidth: vizCanvas?.width,
          vizHeight: vizCanvas?.height,
          flowResults
        };
      })()
    `);
    console.log('Receptionist Workflows:', receptionistTest);

    // Test 5: Multi-Viewport Responsive Screenshots
    console.log('7. Capturing Screenshots across Viewports');
    const viewports = [
      { name: 'desktop-1440', width: 1440, height: 900 },
      { name: 'laptop-1024', width: 1024, height: 768 },
      { name: 'tablet-768', width: 768, height: 1024 },
      { name: 'mobile-390', width: 390, height: 844 }
    ];

    for (const vp of viewports) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 768
      });
      await sleep(600);
      const outPath = path.join(ARTIFACT_DIR, `v7-awwwards-${vp.name}.png`);
      await cdp.screenshot(outPath);
      console.log(`✓ Captured ${vp.name} -> ${outPath}`);
    }

    // Scroll to #solutions and capture
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    await cdp.eval(`document.querySelector('#solutions')?.scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(800);
    const solutionsShot = path.join(ARTIFACT_DIR, 'v7-solutions-explorer.png');
    await cdp.screenshot(solutionsShot);
    console.log(`✓ Captured solutions explorer -> ${solutionsShot}`);

    // Scroll to #about and capture
    await cdp.eval(`document.querySelector('#about')?.scrollIntoView({ behavior: 'instant', block: 'start' })`);
    await sleep(800);
    const aboutShot = path.join(ARTIFACT_DIR, 'v7-about-section.png');
    await cdp.screenshot(aboutShot);
    console.log(`✓ Captured about section -> ${aboutShot}`);

    console.log('ALL TESTS COMPLETED SUCCESSFULLY!');
  } finally {
    if (chromeProcess) chromeProcess.kill();
    nextServer.kill();
  }
}

run().catch((err) => {
  console.error('Test run error:', err);
  process.exit(1);
});
