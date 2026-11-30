'use client';

import { useEffect, useRef, useState } from 'react';

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function voronoiEdge2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  let f1 = 8.0;
  let f2 = 8.0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const rx = i + hash2(ix + i, iy + j) * 0.85 - fx;
      const ry = j + hash2(ix + i + 17.3, iy + j + 9.1) * 0.85 - fy;
      const d = Math.hypot(rx, ry);
      if (d < f1) {
        f2 = f1;
        f1 = d;
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  return Math.min(1, f2 - f1);
}

function ridgedCanyonNoise(x, y) {
  let sum = 0;
  let amp = 0.65;
  let freq = 0.22;
  for (let o = 0; o < 4; o++) {
    const n = 1.0 - Math.abs(valueNoise2(x * freq, y * freq) * 2.0 - 1.0);
    sum += n * n * amp;
    freq *= 2.05;
    amp *= 0.48;
  }
  const facets = voronoiEdge2(x * 0.32, y * 0.24);
  return sum * 1.85 + facets * 1.05;
}

function buildCanyonWallGeometry(THREE, side, segX, segY) {
  const geo = new THREE.PlaneGeometry(36, 114, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const noiseVal = ridgedCanyonNoise(px + side * 13.7, py + side * 4.1);
    const overhang = Math.sin(py * 0.08 + side * 1.2) * 0.45;
    const inward = (noiseVal - 1.35) * 1.4 + overhang;
    pos.setZ(i, inward);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildBoulderGeometry(THREE) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 0.72 + ridgedCanyonNoise(x * 1.6 + y, z * 1.8) * 0.28;
    pos.setXYZ(i, x * n, y * n * 0.75, z * n);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildDimEnvironmentMap(THREE, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x050507);

  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdbe4ff).multiplyScalar(1.25) });
  const topStrip = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.3), stripMat);
  topStrip.position.set(0, 7.5, -2);
  topStrip.rotation.x = Math.PI / 2;
  envScene.add(topStrip);

  const lavMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc9b8ff).multiplyScalar(0.5) });
  const leftFill = new THREE.Mesh(new THREE.PlaneGeometry(2, 10), lavMat);
  leftFill.position.set(-7, 1, 2);
  leftFill.rotation.y = Math.PI / 2;
  const rightFill = new THREE.Mesh(new THREE.PlaneGeometry(2, 10), lavMat);
  rightFill.position.set(7, 1, 2);
  rightFill.rotation.y = -Math.PI / 2;
  envScene.add(leftFill, rightFill);

  const rt = pmrem.fromScene(envScene, 0.04);
  stripMat.dispose();
  lavMat.dispose();
  topStrip.geometry.dispose();
  leftFill.geometry.dispose();
  rightFill.geometry.dispose();
  pmrem.dispose();
  return rt;
}

const SPHERE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SPHERE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;

  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
          mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
          mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.55;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = p * 2.03 + vec3(1.7, -1.3, 0.9);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);

    vec3 flowCoord = vLocalPos * 1.45 + vec3(uTime * 0.14, uTime * 0.11 + uScroll * 1.4, -uTime * 0.12);
    float n1 = fbm(flowCoord);
    float n2 = fbm(flowCoord * 1.35 + vec3(n1 * 1.6));

    vec3 cMagenta = vec3(0.910, 0.235, 0.784);
    vec3 cBlue    = vec3(0.180, 0.545, 1.000);
    vec3 cPeach   = vec3(1.000, 0.820, 0.729);
    vec3 cLav     = vec3(0.788, 0.722, 1.000);

    float midWeight = sin(clamp(uScroll, 0.0, 1.0) * 3.14159265);
    vec3 stopA = mix(cMagenta, cPeach, midWeight * 0.88);
    vec3 stopB = mix(cBlue, cLav, midWeight * 0.9);

    vec3 flowColor = mix(stopA, stopB, smoothstep(0.2, 0.8, n2));
    float ndl = max(dot(N, normalize(vec3(0.45, 0.75, 0.6))), 0.0);
    vec3 coreColor = flowColor * (0.14 + 0.56 * ndl);

    vec3 H = normalize(normalize(vec3(0.4, 0.8, 0.65)) + V);
    float spec = pow(max(dot(N, H), 0.0), 64.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.1);

    vec3 rimCol = mix(cLav, cMagenta, 0.35 + 0.35 * sin(uScroll * 6.2831));
    vec3 finalCol = coreColor + rimCol * (fresnel * 1.18) + vec3(1.0) * (spec * 0.52);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

const FILM_VIGNETTE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.03 },
    uVignette: { value: 0.42 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      float dist = distance(vUv, vec2(0.5));
      float vig = smoothstep(0.88, 0.25, dist * (1.0 + uVignette * 0.45));
      float grain = (rand(vUv * (800.0 + mod(uTime * 19.0, 40.0))) - 0.5) * uGrain;
      vec3 col = base.rgb * mix(0.68, 1.0, vig) + grain;
      gl_FragColor = vec4(max(col, vec3(0.0)), base.a);
    }
  `
};

export default function CanyonDescent() {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const [loaderDone, setLoaderDone] = useState(false);
  const [debugInfo, setDebugInfo] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return undefined;

    const showDebug =
      process.env.NODE_ENV !== 'production' &&
      new URLSearchParams(window.location.search).get('debug') === '1';

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = navigator.connection;
    const isReduced = () =>
      motionQuery.matches ||
      document.body.classList.contains('modern-motion-off');

    const loaderFailsafe = setTimeout(() => setLoaderDone(true), 1600);
    if (motionQuery.matches) setLoaderDone(true);

    let disposed = false;
    let rafId = 0;
    let frameInFlight = false;
    let activeBranch = 'initializing';

    const disposables = [];
    const removers = [];

    const listen = (target, event, fn, opts) => {
      target?.addEventListener?.(event, fn, opts);
      removers.push(() => target?.removeEventListener?.(event, fn, opts));
    };

    const publishDebug = (payload) => {
      if (showDebug && !disposed) setDebugInfo(payload);
    };

    const startAfterPaint = () => {
      requestAnimationFrame(() => {
        if (disposed) return;
        initThree().catch((err) => {
          console.warn('3D Canyon Descent fallback:', err);
          activeBranch = 'css-fallback-error';
          publishDebug({ scroll: 0, fps: 0, branch: activeBranch, frame: 0, calls: 0, tris: 0 });
          setLoaderDone(true);
        });
      });
    };

    async function initThree() {
      const THREE = await import('three');
      if (disposed) return;

      const isMobileOrLowPower =
        window.innerWidth < 900 ||
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
        Boolean(connection?.saveData);

      const testProbe = document.createElement('canvas');
      const hasWebGl = Boolean(
        testProbe.getContext('webgl2', { powerPreference: 'high-performance' }) ||
        testProbe.getContext('webgl', { powerPreference: 'high-performance' })
      );
      if (!hasWebGl) {
        activeBranch = 'css-fallback-no-webgl';
        publishDebug({ scroll: 0, fps: 0, branch: activeBranch, frame: 0, calls: 0, tris: 0 });
        setLoaderDone(true);
        return;
      }

      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: false,
          antialias: !isMobileOrLowPower,
          powerPreference: 'high-performance'
        });
      } catch {
        activeBranch = 'css-fallback-no-webgl';
        publishDebug({ scroll: 0, fps: 0, branch: activeBranch, frame: 0, calls: 0, tris: 0 });
        setLoaderDone(true);
        return;
      }

      if (disposed) {
        renderer.dispose();
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, isMobileOrLowPower ? 1.5 : 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.setClearColor(0x050507, 1);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x050507);
      scene.fog = new THREE.FogExp2(0x050507, 0.028);

      const envRT = buildDimEnvironmentMap(THREE, renderer);
      scene.environment = envRT.texture;
      disposables.push(envRT);

      const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 120);
      camera.position.set(0, 0, 9.0);

      const keyLight = new THREE.DirectionalLight(0xeef2ff, 1.3);
      keyLight.position.set(4, 18, 8);
      scene.add(keyLight);

      const rimLeft = new THREE.DirectionalLight(0xc9b8ff, 0.52);
      rimLeft.position.set(-10, 4, 2);
      scene.add(rimLeft);

      const rimRight = new THREE.DirectionalLight(0xdbeafe, 0.48);
      rimRight.position.set(10, -6, 3);
      scene.add(rimRight);

      // 1. Two Tall Obsidian Canyon Walls (framing edges without crossing nav/center)
      const wallSegX = isMobileOrLowPower ? 28 : 72;
      const wallSegY = isMobileOrLowPower ? 64 : 168;

      const wallMat = new THREE.MeshPhysicalMaterial({
        color: 0x050507,
        roughness: 0.32,
        metalness: 0.25,
        clearcoat: 0.88,
        clearcoatRoughness: 0.22,
        sheen: 0.35,
        sheenColor: new THREE.Color(0x9a9ab5),
        flatShading: true
      });
      disposables.push(wallMat);

      const leftGeo = buildCanyonWallGeometry(THREE, -1, wallSegX, wallSegY);
      const rightGeo = buildCanyonWallGeometry(THREE, 1, wallSegX, wallSegY);
      disposables.push(leftGeo, rightGeo);

      const leftWall = new THREE.Mesh(leftGeo, wallMat);
      leftWall.rotation.y = Math.PI / 2;
      leftWall.position.set(-7.4, -36, -4.0);

      const rightWall = new THREE.Mesh(rightGeo, wallMat);
      rightWall.rotation.y = -Math.PI / 2;
      rightWall.position.set(7.4, -36, -4.0);

      scene.add(leftWall, rightWall);

      // 2. Central Iridescent Sphere (Parented to camera descent)
      const sphereRig = new THREE.Group();
      scene.add(sphereRig);

      const sphereGeo = new THREE.SphereGeometry(0.92, isMobileOrLowPower ? 40 : 72, isMobileOrLowPower ? 40 : 72);
      const sphereMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uScroll: { value: 0 }
        },
        vertexShader: SPHERE_VERTEX,
        fragmentShader: SPHERE_FRAGMENT
      });
      disposables.push(sphereGeo, sphereMat);

      const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
      sphereRig.add(sphereMesh);

      // 3. Thin Emissive Lavender Light Ring (Torus)
      const ringGeo = new THREE.TorusGeometry(1.48, 0.013, 24, isMobileOrLowPower ? 96 : 160);
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xc9b8ff).multiplyScalar(1.5),
        toneMapped: false
      });
      disposables.push(ringGeo, ringMat);

      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.set(1.18, 0.36, -0.35);
      sphereRig.add(ringMesh);

      // 4. Finale: Instanced Low-Poly Obsidian Boulders & Glossy Reflective Floor
      const floorY = -72.2;
      const boulderCount = isMobileOrLowPower ? 10 : 28;
      const boulderGeo = buildBoulderGeometry(THREE);
      disposables.push(boulderGeo);

      const boulders = new THREE.InstancedMesh(boulderGeo, wallMat, boulderCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < boulderCount; i++) {
        const angle = (i / boulderCount) * Math.PI * 2;
        const dist = 2.6 + hash2(i, 1.9) * 4.4;
        const bx = Math.cos(angle) * dist;
        const bz = Math.sin(angle) * dist - 1.0;
        const scale = 0.45 + hash2(i, 7.3) * 1.05;
        dummy.position.set(bx, floorY + scale * 0.32, bz);
        dummy.rotation.set(hash2(i, 2) * 3, hash2(i, 3) * 3, hash2(i, 4) * 3);
        dummy.scale.set(scale * 1.25, scale * 0.72, scale);
        dummy.updateMatrix();
        boulders.setMatrixAt(i, dummy.matrix);
      }
      boulders.instanceMatrix.needsUpdate = true;
      scene.add(boulders);

      let reflectorFloor = null;
      let darkFloorOverlay = null;
      const floorGeo = new THREE.PlaneGeometry(36, 36);
      disposables.push(floorGeo);

      if (!isMobileOrLowPower) {
        const { Reflector } = await import('three/examples/jsm/objects/Reflector.js');
        if (disposed) {
          disposables.forEach((d) => d?.dispose?.());
          renderer.dispose();
          return;
        }
        reflectorFloor = new Reflector(floorGeo, {
          clipBias: 0.003,
          textureWidth: Math.floor(window.innerWidth * 0.35),
          textureHeight: Math.floor(window.innerHeight * 0.35),
          color: 0x1a1a24
        });
        reflectorFloor.rotation.x = -Math.PI / 2;
        reflectorFloor.position.set(0, floorY, -1.0);
        scene.add(reflectorFloor);

        const hazeMat = new THREE.MeshStandardMaterial({
          color: 0x050507,
          roughness: 0.25,
          metalness: 0.35,
          transparent: true,
          opacity: 0.34
        });
        disposables.push(hazeMat);
        darkFloorOverlay = new THREE.Mesh(floorGeo, hazeMat);
        darkFloorOverlay.rotation.x = -Math.PI / 2;
        darkFloorOverlay.position.set(0, floorY + 0.02, -1.0);
        scene.add(darkFloorOverlay);
      } else {
        const simpleFloorMat = new THREE.MeshStandardMaterial({
          color: 0x050507,
          roughness: 0.22,
          metalness: 0.65
        });
        disposables.push(simpleFloorMat);
        darkFloorOverlay = new THREE.Mesh(floorGeo, simpleFloorMat);
        darkFloorOverlay.rotation.x = -Math.PI / 2;
        darkFloorOverlay.position.set(0, floorY, -1.0);
        scene.add(darkFloorOverlay);
      }

      // 5. Light Postprocessing (Desktop only)
      let composer = null;
      let filmPass = null;
      if (!isMobileOrLowPower) {
        const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { ShaderPass }, { OutputPass }] =
          await Promise.all([
            import('three/examples/jsm/postprocessing/EffectComposer.js'),
            import('three/examples/jsm/postprocessing/RenderPass.js'),
            import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
            import('three/examples/jsm/postprocessing/ShaderPass.js'),
            import('three/examples/jsm/postprocessing/OutputPass.js')
          ]);
        if (disposed) {
          disposables.forEach((d) => d?.dispose?.());
          reflectorFloor?.getRenderTarget?.()?.dispose?.();
          renderer.dispose();
          return;
        }

        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));

        const bloomPass = new UnrealBloomPass(
          new THREE.Vector2(window.innerWidth, window.innerHeight),
          0.36,
          0.36,
          0.84
        );
        composer.addPass(bloomPass);

        filmPass = new ShaderPass(FILM_VIGNETTE_SHADER);
        composer.addPass(filmPass);

        composer.addPass(new OutputPass());
        disposables.push(composer, bloomPass, filmPass);
      }

      const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      let targetScroll = 0;
      let smoothScroll = 0;
      let elapsed = 0;
      let lastTime = 0;
      let canvasVisible = true;
      let contextLost = false;
      let readyDispatched = false;
      let debugFrameCounter = 0;
      let fpsEstimate = 60;

      const computeScrollProgress = () => {
        if (typeof window.__canyonScrollTarget === 'number') {
          targetScroll = window.__canyonScrollTarget;
        } else {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          targetScroll = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
        }
      };
      computeScrollProgress();

      const aiCalmFactor = () => {
        const aiSection = document.getElementById('ai-experience');
        if (!aiSection) return 1.0;
        const rect = aiSection.getBoundingClientRect();
        const mid = window.innerHeight * 0.5;
        if (rect.top <= mid && rect.bottom >= mid) return 0.14;
        return 1.0;
      };

      const renderScene = (dt) => {
        const reduced = isReduced();
        const isMobileWidth = window.innerWidth < 960;

        activeBranch = reduced
          ? 'reduced-motion-static'
          : isMobileOrLowPower
            ? 'webgl-mobile'
            : 'webgl-desktop';

        computeScrollProgress();

        if (!reduced) {
          const damp = 1 - Math.exp(-3.2 * Math.min(dt, 0.1));
          smoothScroll += (targetScroll - smoothScroll) * damp;
          pointer.x += (pointer.tx - pointer.x) * 0.05;
          pointer.y += (pointer.ty - pointer.y) * 0.05;
          elapsed += dt;
        } else {
          smoothScroll = 0;
          pointer.x = 0;
          pointer.y = 0;
        }

        const calm = aiCalmFactor();
        const swayAmp = reduced ? 0 : 0.2 * calm;
        const heroWeight = 1 - Math.min(1, smoothScroll / 0.12);
        const finaleBlend = Math.max(0, (smoothScroll - 0.86) / 0.14);

        const camY = -smoothScroll * 70.0;
        const camX = Math.sin(smoothScroll * Math.PI * 2.5) * swayAmp + pointer.x * 0.3 * calm;
        const camZ = 9.0 - smoothScroll * 1.1;

        camera.position.set(camX, camY, camZ);
        camera.lookAt(
          camX * 0.2,
          camY - 0.12 - finaleBlend * 0.65 + pointer.y * 0.16 * calm,
          -0.2
        );

        leftWall.position.y = -36 + smoothScroll * 4.5;
        rightWall.position.y = -36 + smoothScroll * 4.5;

        // Keep Hero sphere clear of text: offset slightly right on desktop hero, elevated above text on mobile hero
        const heroOffsetX = isMobileWidth ? 0 : heroWeight * 0.85;
        const heroOffsetY = isMobileWidth ? heroWeight * 1.5 : heroWeight * 0.1;
        const floatY = reduced ? 0 : Math.sin(elapsed * 0.9) * 0.1;
        const sphereY = camY + heroOffsetY + finaleBlend * 0.35 + floatY;
        const baseScale = isMobileWidth ? 0.78 : 1.0;
        const sphereScale = baseScale * (1.0 + smoothScroll * 0.14);

        sphereRig.position.set(camX * 0.18 + heroOffsetX, sphereY, -0.2);
        sphereRig.scale.setScalar(sphereScale);
        sphereMesh.rotation.y = reduced ? 0.3 : elapsed * 0.18;
        sphereMat.uniforms.uTime.value = elapsed;
        sphereMat.uniforms.uScroll.value = smoothScroll;

        if (reduced) {
          ringMesh.position.set(0, 0, 0);
          ringMesh.rotation.set(1.18, 0.36, -0.35);
          ringMesh.visible = true;
        } else {
          let ringSweepY = 0;
          let ringSweepX = 0;
          if (smoothScroll < 0.22) {
            const p = Math.min(1, smoothScroll / 0.18);
            ringSweepX = p * 5.2;
            ringSweepY = p * 4.6;
          } else if (smoothScroll >= 0.38 && smoothScroll <= 0.52) {
            const p = (smoothScroll - 0.38) / 0.14;
            const arc = Math.sin(p * Math.PI);
            ringSweepX = (1 - arc) * -5.4;
            ringSweepY = (1 - arc) * 3.4;
          } else if (smoothScroll >= 0.86) {
            const p = Math.min(1, (smoothScroll - 0.86) / 0.14);
            ringSweepX = (1 - p) * 5.2;
            ringSweepY = (1 - p) * 3.8;
          } else {
            ringSweepX = 8.0;
            ringSweepY = 8.0;
          }

          ringMesh.position.set(ringSweepX, ringSweepY, 0);
          ringMesh.rotation.set(
            1.18 + Math.sin(elapsed * 0.35) * 0.08,
            0.36 + elapsed * 0.14,
            -0.35 + pointer.x * 0.08 * calm
          );
        }

        if (filmPass) {
          filmPass.uniforms.uTime.value = elapsed;
        }

        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }

        if (showDebug && (debugFrameCounter % 10 === 0 || reduced)) {
          if (dt > 0) fpsEstimate = Math.round(fpsEstimate * 0.85 + (1 / dt) * 0.15);
          publishDebug({
            scroll: smoothScroll.toFixed(3),
            fps: reduced ? 0 : fpsEstimate,
            branch: activeBranch,
            frame: renderer.info.render.frame,
            calls: renderer.info.render.calls,
            tris: renderer.info.render.triangles
          });
        }
        debugFrameCounter++;
      };

      const tick = (now) => {
        rafId = 0;
        if (disposed || !canvasVisible || contextLost || document.hidden) {
          frameInFlight = false;
          return;
        }
        const dt = lastTime ? Math.min(0.06, (now - lastTime) / 1000) : 0.016;
        lastTime = now;

        renderScene(dt);
        stage.classList.add('is-webgl-live');
        setLoaderDone(true);

        if (!readyDispatched) {
          readyDispatched = true;
          window.dispatchEvent(new CustomEvent('canyon:webgl-ready'));
        }

        if (!isReduced()) {
          rafId = requestAnimationFrame(tick);
        } else {
          frameInFlight = false;
        }
      };

      const ensureLoop = () => {
        if (disposed || contextLost || !canvasVisible || document.hidden) return;
        if (isReduced()) {
          renderScene(0);
          stage.classList.add('is-webgl-live');
          setLoaderDone(true);
          if (!readyDispatched) {
            readyDispatched = true;
            window.dispatchEvent(new CustomEvent('canyon:webgl-ready'));
          }
          return;
        }
        if (!frameInFlight) {
          frameInFlight = true;
          lastTime = 0;
          rafId = requestAnimationFrame(tick);
        }
      };

      const onResize = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const nextDpr = Math.min(window.devicePixelRatio || 1, w < 900 ? 1.5 : 2);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(nextDpr);
        renderer.setSize(w, h, false);
        composer?.setSize(w, h);
        ensureLoop();
      };

      listen(window, 'scroll', computeScrollProgress, { passive: true });
      listen(window, 'resize', onResize, { passive: true });
      listen(window, 'pointermove', (e) => {
        pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.ty = 1 - (e.clientY / window.innerHeight) * 2;
      }, { passive: true });
      listen(document, 'visibilitychange', () => {
        if (document.hidden && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
          frameInFlight = false;
        } else {
          ensureLoop();
        }
      });
      listen(motionQuery, 'change', ensureLoop);
      listen(canvas, 'webglcontextlost', (e) => {
        e.preventDefault();
        contextLost = true;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
        frameInFlight = false;
        stage.classList.remove('is-webgl-live');
      });
      listen(canvas, 'webglcontextrestored', () => {
        contextLost = false;
        ensureLoop();
      });

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
          canvasVisible = entries.some((entry) => entry.isIntersecting);
          if (canvasVisible) ensureLoop();
          else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
            frameInFlight = false;
          }
        }, { threshold: 0.01 });
        io.observe(stage);
        removers.push(() => io.disconnect());
      }

      const bodyClassObs = new MutationObserver(ensureLoop);
      bodyClassObs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      removers.push(() => bodyClassObs.disconnect());

      window.__canyonRenderer = renderer;
      ensureLoop();

      removers.push(() => {
        if (rafId) cancelAnimationFrame(rafId);
        if (window.__canyonRenderer === renderer) delete window.__canyonRenderer;
        disposables.forEach((d) => d?.dispose?.());
        reflectorFloor?.getRenderTarget?.()?.dispose?.();
        renderer?.dispose?.();
      });
    }

    startAfterPaint();

    return () => {
      disposed = true;
      clearTimeout(loaderFailsafe);
      if (rafId) cancelAnimationFrame(rafId);
      removers.forEach((fn) => fn());
    };
  }, []);

  return (
    <>
      <div ref={stageRef} className="canyon-stage" aria-hidden="true">
        <canvas ref={canvasRef} data-canyon-canvas />
      </div>
      <div className={`canyon-loader ${loaderDone ? 'is-done' : ''}`} aria-hidden="true">
        <span className="canyon-loader-pill">Descending</span>
      </div>
      {debugInfo && (
        <aside className="canyon-debug-hud" aria-label="3D Debug Overlay">
          <div>branch: {debugInfo.branch}</div>
          <div>scroll: {debugInfo.scroll} · fps: {debugInfo.fps}</div>
          <div>frame: {debugInfo.frame} · calls: {debugInfo.calls} · tris: {debugInfo.tris}</div>
        </aside>
      )}
    </>
  );
}
