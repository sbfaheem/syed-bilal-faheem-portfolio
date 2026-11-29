// Portfolio V7.0 — Immersive 3D WebGL Hero Engine
// Powered by Three.js with custom GLSL liquid chrome shader, dual gyroscopic orbit rings,
// reflective horizon grid, and atmospheric stardust constellation.
// Zero layout shifts, pause-offscreen IntersectionObserver, full reduced-motion & saveData support.

import * as THREE from './three.module.js';

export function initImmersiveHero(main) {
  const canvas = main?.querySelector('[data-immersive-hero]');
  const hero = canvas?.closest('.hero');
  if (!canvas || !hero) return () => {};

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const removers = [];

  let renderer = null;
  let scene = null;
  let camera = null;
  let liquidSphere = null;
  let outerRing = null;
  let innerRing = null;
  let sat1 = null, sat2 = null, sat3 = null;
  let gridMesh = null;
  let starField = null;

  let frame = 0;
  let visible = !('IntersectionObserver' in window);
  let dead = false;
  let failed = false;
  let elapsed = 0;
  let last = 0;

  // Track pointer & scroll uniforms for contract and interaction
  const uPointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let uScroll = 0;

  const listen = (target, event, fn, opts) => {
    target?.addEventListener?.(event, fn, opts);
    removers.push(() => target?.removeEventListener?.(event, fn, opts));
  };

  const allowed = () => {
    return !dead && !failed && visible && !document.hidden &&
      !motion.matches && !connection?.saveData &&
      !document.body.classList.contains('modern-motion-off');
  };

  const hide = () => {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    last = 0;
    if (hero.classList.contains('v6-live')) {
      hero.classList.remove('v6-live');
    }
  };

  function setup() {
    try {
      const isMobile = window.innerWidth <= 768;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

      // WebGL Renderer with performance optimization
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: !isMobile,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(dpr);
      renderer.setClearColor(0x000000, 0);

      const rect = hero.getBoundingClientRect();
      const w = Math.max(300, rect.width || window.innerWidth);
      const h = Math.max(300, rect.height || window.innerHeight);
      renderer.setSize(w, h, false);

      // Scene & Camera
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
      camera.position.set(isMobile ? 0 : 0.65, 0.25, isMobile ? 5.8 : 5.1);

      // 1. Organic Liquid Chrome Sphere Shader
      const sphereGeo = new THREE.IcosahedronGeometry(isMobile ? 1.05 : 1.35, isMobile ? 36 : 64);
      const sphereMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uLightPos: { value: new THREE.Vector3(2.5, 3.5, 4.0) },
          uColorA: { value: new THREE.Color(0xa855f7) }, // Electric violet
          uColorB: { value: new THREE.Color(0x06b6d4) }, // Cyber cyan
          uColorC: { value: new THREE.Color(0xf97316) }  // Solar accent
        },
        vertexShader: `
          uniform float uTime;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec3 vWorldPosition;

          void main() {
            vNormal = normalize(normalMatrix * normal);
            // Simplex-harmonic organic liquid displacement
            float wave1 = sin(position.x * 3.2 + uTime * 1.6) * cos(position.y * 3.0 + uTime * 1.3) * sin(position.z * 3.1 + uTime * 1.4);
            float wave2 = sin(position.y * 6.5 + uTime * 2.2) * 0.35;
            float disp = (wave1 + wave2) * 0.13;
            vec3 displaced = position + normal * disp;

            vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
            vWorldPosition = worldPos.xyz;
            vViewDir = normalize(cameraPosition - worldPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uLightPos;
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          uniform vec3 uColorC;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec3 vWorldPosition;

          void main() {
            vec3 n = normalize(vNormal);
            vec3 v = normalize(vViewDir);
            vec3 l = normalize(uLightPos - vWorldPosition);

            // Metallic obsidian base with iridescent reflection
            float fresnel = pow(1.0 - max(0.0, dot(n, v)), 2.6);
            float diff = max(0.0, dot(n, l));
            vec3 r = reflect(-l, n);
            float spec = pow(max(0.0, dot(r, v)), 42.0);

            // Shifting iridescent color spectrum
            float band = sin(dot(n, vec3(2.5, 4.0, 3.2)) + uTime * 0.9) * 0.5 + 0.5;
            vec3 irid = mix(uColorA, uColorB, band);
            irid = mix(irid, uColorC, pow(band, 4.0) * 0.4);

            vec3 baseCol = vec3(0.035, 0.02, 0.065);
            vec3 col = baseCol + irid * (fresnel * 1.3 + diff * 0.35) + vec3(1.0, 0.92, 1.0) * spec * 1.5;
            gl_FragColor = vec4(col, 0.98);
          }
        `,
        transparent: true
      });

      liquidSphere = new THREE.Mesh(sphereGeo, sphereMat);
      liquidSphere.position.set(isMobile ? 0 : 1.25, isMobile ? 0.4 : 0.15, 0);
      scene.add(liquidSphere);

      // 2. Dual Concentric Gyroscopic Rings
      const ringMat1 = new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.82,
        wireframe: false
      });
      const ringMat2 = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.74,
        wireframe: false
      });

      const ringGeo1 = new THREE.TorusGeometry(isMobile ? 1.6 : 2.15, 0.024, 24, 100);
      const ringGeo2 = new THREE.TorusGeometry(isMobile ? 1.35 : 1.8, 0.02, 24, 100);

      outerRing = new THREE.Mesh(ringGeo1, ringMat1);
      innerRing = new THREE.Mesh(ringGeo2, ringMat2);

      outerRing.position.copy(liquidSphere.position);
      innerRing.position.copy(liquidSphere.position);

      scene.add(outerRing);
      scene.add(innerRing);

      // Satellites orbiting the rings
      const satGeo = new THREE.SphereGeometry(0.06, 16, 16);
      sat1 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      sat2 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
      sat3 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0xfb923c }));
      scene.add(sat1);
      scene.add(sat2);
      scene.add(sat3);

      // 3. Infinite Reflective Horizon Ground Grid
      const gridGeo = new THREE.PlaneGeometry(90, 90, isMobile ? 35 : 60, isMobile ? 35 : 60);
      const gridMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSpherePos: { value: liquidSphere.position }
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uSpherePos;
          varying vec3 vWorldPos;

          void main() {
            vec2 coord = vWorldPos.xz;
            vec2 grid = abs(fract(coord * 0.45 - 0.5) - 0.5) / fwidth(coord * 0.45);
            float line = 1.0 - min(min(grid.x, grid.y), 1.0);

            // Distance fog fade
            float dist = length(vWorldPos.xz - vec2(0.65, 0.0));
            float fade = exp(-dist * 0.11);

            // Shimmer pulses moving toward viewer
            float pulse = sin(vWorldPos.z * 1.8 - uTime * 2.2) * 0.5 + 0.5;

            // Orb reflection pool on ground
            float reflDist = length(vWorldPos.xz - uSpherePos.xz);
            float refl = exp(-reflDist * 0.95) * 0.75;

            vec3 gridColor = mix(vec3(0.55, 0.25, 0.95), vec3(0.2, 0.75, 1.0), pulse);
            vec3 col = gridColor * line * 0.45 * fade + vec3(0.6, 0.3, 0.9) * refl * fade;

            gl_FragColor = vec4(col, fade * (line * 0.6 + refl * 0.8));
          }
        `,
        transparent: true,
        depthWrite: false
      });

      gridMesh = new THREE.Mesh(gridGeo, gridMat);
      gridMesh.rotation.x = -Math.PI / 2;
      gridMesh.position.y = isMobile ? -1.8 : -1.65;
      scene.add(gridMesh);

      // 4. Atmospheric Stardust Constellation
      const starCount = isMobile ? 120 : 280;
      const starGeo = new THREE.BufferGeometry();
      const starPositions = new Float32Array(starCount * 3);
      const starColors = new Float32Array(starCount * 3);

      for (let i = 0; i < starCount; i++) {
        starPositions[i * 3] = (Math.random() - 0.5) * 16 + (isMobile ? 0 : 0.6);
        starPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
        starPositions[i * 3 + 2] = (Math.random() - 0.5) * 10;

        const isViolet = Math.random() > 0.4;
        starColors[i * 3] = isViolet ? 0.78 : 0.22;
        starColors[i * 3 + 1] = isViolet ? 0.45 : 0.78;
        starColors[i * 3 + 2] = 1.0;
      }

      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

      const starMat = new THREE.PointsMaterial({
        size: isMobile ? 0.055 : 0.075,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        depthWrite: false
      });

      starField = new THREE.Points(starGeo, starMat);
      scene.add(starField);

      return true;
    } catch (e) {
      console.warn('WebGL hero initialisation fallback:', e);
      failed = true;
      hide();
      return false;
    }
  }

  function resize() {
    if (!renderer || !camera || !hero) return;
    const rect = hero.getBoundingClientRect();
    const isMobile = window.innerWidth <= 768;
    const w = Math.max(300, rect.width || window.innerWidth);
    const h = Math.max(300, rect.height || window.innerHeight);

    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
  }

  function draw(now) {
    frame = 0;
    if (!allowed()) {
      hide();
      return;
    }
    if (!renderer && !setup()) return;

    // Cap at ~60fps
    if (last && now - last < 16) {
      frame = requestAnimationFrame(draw);
      return;
    }

    if (last) elapsed += Math.min(0.06, (now - last) / 1000);
    last = now;

    // Smooth cursor interpolation
    uPointer.x += (uPointer.tx - uPointer.x) * 0.065;
    uPointer.y += (uPointer.ty - uPointer.y) * 0.065;

    // Smooth scroll interpolation
    const rect = hero.getBoundingClientRect();
    const currentScroll = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
    uScroll += (currentScroll - uScroll) * 0.08;

    const isMobile = window.innerWidth <= 768;

    // Animate Liquid Sphere
    if (liquidSphere) {
      liquidSphere.material.uniforms.uTime.value = elapsed;
      liquidSphere.material.uniforms.uLightPos.value.set(
        2.5 + uPointer.x * 2.0,
        3.5 + uPointer.y * 2.0,
        4.0 - uScroll * 2.0
      );
      liquidSphere.rotation.y = elapsed * 0.2 + uPointer.x * 0.4;
      liquidSphere.rotation.x = uPointer.y * 0.3;
    }

    // Animate Gyroscopic Rings
    if (outerRing && innerRing) {
      outerRing.rotation.x = elapsed * 0.42;
      outerRing.rotation.y = elapsed * 0.58 + uPointer.x * 0.3;
      outerRing.rotation.z = Math.sin(elapsed * 0.3) * 0.35;

      innerRing.rotation.x = -elapsed * 0.51 + 0.7;
      innerRing.rotation.y = -elapsed * 0.4 + uPointer.y * 0.3;
      innerRing.rotation.z = Math.cos(elapsed * 0.38) * 0.45;

      // Orbiting Satellites
      const rOuter = isMobile ? 1.6 : 2.15;
      const rInner = isMobile ? 1.35 : 1.8;
      const basePos = liquidSphere.position;

      if (sat1) {
        const a1 = elapsed * 0.9;
        sat1.position.set(
          basePos.x + Math.cos(a1) * rOuter,
          basePos.y + Math.sin(a1) * Math.cos(outerRing.rotation.x) * rOuter,
          basePos.z + Math.sin(a1) * Math.sin(outerRing.rotation.x) * rOuter
        );
      }
      if (sat2) {
        const a2 = elapsed * 1.1 + Math.PI;
        sat2.position.set(
          basePos.x + Math.cos(a2) * rOuter,
          basePos.y + Math.sin(a2) * Math.cos(outerRing.rotation.x) * rOuter,
          basePos.z + Math.sin(a2) * Math.sin(outerRing.rotation.x) * rOuter
        );
      }
      if (sat3) {
        const a3 = -elapsed * 1.3;
        sat3.position.set(
          basePos.x + Math.sin(a3) * Math.sin(innerRing.rotation.y) * rInner,
          basePos.y + Math.sin(a3) * Math.cos(innerRing.rotation.y) * rInner,
          basePos.z + Math.cos(a3) * rInner
        );
      }
    }

    // Animate Reflective Horizon Grid
    if (gridMesh) {
      gridMesh.material.uniforms.uTime.value = elapsed;
    }

    // Animate Star Field
    if (starField) {
      starField.rotation.y = elapsed * 0.025 + uPointer.x * 0.05;
      starField.rotation.x = uPointer.y * 0.04;
    }

    // Camera inertia damping & scroll zoom
    const targetCamX = (isMobile ? 0 : 0.65) + uPointer.x * 0.45;
    const targetCamY = (isMobile ? 0.25 : 0.2) + uPointer.y * 0.35 - uScroll * 0.45;
    const targetCamZ = (isMobile ? 5.8 : 5.1) - uScroll * 1.2;

    camera.position.x += (targetCamX - camera.position.x) * 0.06;
    camera.position.y += (targetCamY - camera.position.y) * 0.06;
    camera.position.z += (targetCamZ - camera.position.z) * 0.06;
    camera.lookAt(isMobile ? 0 : 0.7, -0.1 - uScroll * 0.2, 0);

    renderer.render(scene, camera);

    if (!hero.classList.contains('v6-live')) {
      hero.classList.add('v6-live');
    }

    frame = requestAnimationFrame(draw);
  }

  const sync = () => {
    if (allowed()) {
      if (!frame) frame = requestAnimationFrame(draw);
    } else {
      hide();
    }
  };

  listen(window, 'resize', resize, { passive: true });

  listen(hero, 'pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    uPointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    uPointer.ty = 1 - ((e.clientY - r.top) / r.height) * 2;
  }, { passive: true });

  listen(hero, 'pointerleave', () => {
    uPointer.tx = 0;
    uPointer.ty = 0;
  });

  listen(canvas, 'webglcontextlost', (e) => {
    e.preventDefault();
    failed = true;
    hide();
  });

  listen(canvas, 'webglcontextrestored', () => {
    renderer = null;
    scene = null;
    camera = null;
    failed = false;
    sync();
  });

  listen(motion, 'change', sync);
  listen(connection, 'change', sync);
  listen(document, 'visibilitychange', sync);

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((x) => x.isIntersecting);
      sync();
    }, { threshold: 0.05 });
    io.observe(hero);
    removers.push(() => io.disconnect());
  }

  const mo = new MutationObserver(sync);
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  removers.push(() => mo.disconnect());

  sync();

  return () => {
    dead = true;
    hide();
    removers.forEach((fn) => fn());
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
  };
}
