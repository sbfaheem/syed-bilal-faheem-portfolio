// Portfolio V7.0 — Immersive 3D WebGL Hero Engine
// Powered by Three.js with custom GLSL liquid chrome shader, dual gyroscopic orbit rings,
// reflective horizon grid, and atmospheric stardust constellation.
// Mathematically aligned to visual column; zero layout overflow, pause-offscreen IntersectionObserver,
// full reduced-motion & saveData safeguards.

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

  // Computes the exact 3D world coordinates for the visual column
  function getVisualCenter3D() {
    const isMobile = window.innerWidth <= 768;
    if (isMobile || !hero) {
      return { x: 0, y: isMobile ? 0.35 : 0.1, radius: isMobile ? 0.95 : 1.25 };
    }

    const visual = hero.querySelector('.v4-hero-visual') || hero.querySelector('.v4-energy');
    if (!visual) {
      return { x: 1.8, y: 0.1, radius: 1.25 };
    }

    const vRect = visual.getBoundingClientRect();
    const hRect = hero.getBoundingClientRect();

    if (!hRect.width || !hRect.height) {
      return { x: 1.8, y: 0.1, radius: 1.25 };
    }

    // Normalized screen coordinates [-1, 1] for visual center
    const normX = ((vRect.left + vRect.width * 0.5) / hRect.width) * 2 - 1;
    const normY = 1 - ((vRect.top + vRect.height * 0.44) / hRect.height) * 2;

    const vFov = (camera.fov * Math.PI) / 180;
    const visibleH = 2 * Math.tan(vFov / 2) * camera.position.z;
    const visibleW = visibleH * camera.aspect;

    // Constrain so sphere stays cleanly on the right half, never covering hero text
    const worldX = Math.max(0.9, Math.min((normX * visibleW) / 2, visibleW * 0.38));
    const worldY = (normY * visibleH) / 2;

    return { x: worldX, y: worldY, radius: 1.25 };
  }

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
      camera.position.set(0, 0.15, isMobile ? 5.8 : 5.4);

      const center = getVisualCenter3D();

      // 1. Organic Liquid Chrome Sphere Shader
      // High subdivision for silky smooth curvature
      const sphereGeo = new THREE.SphereGeometry(center.radius, isMobile ? 48 : 80, isMobile ? 48 : 80);
      const sphereMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uLightPos: { value: new THREE.Vector3(3.0, 4.0, 4.0) },
          uLightPos2: { value: new THREE.Vector3(-3.0, -2.0, 2.5) },
          uColorViolet: { value: new THREE.Color(0xa855f7) }, // Electric violet
          uColorCyan: { value: new THREE.Color(0x38bdf8) },   // Cyber cyan
          uColorOrange: { value: new THREE.Color(0xf97316) }  // Vibrant orange
        },
        vertexShader: `
          uniform float uTime;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec3 vWorldPosition;

          void main() {
            vNormal = normalize(normalMatrix * normal);
            // Subtle, silky fluid ripples (mercury liquid chrome)
            float wave1 = sin(position.x * 2.8 + uTime * 1.8) * cos(position.y * 2.6 + uTime * 1.4);
            float wave2 = sin(position.z * 3.2 + uTime * 1.6) * 0.45;
            float wave3 = sin((position.x + position.y + position.z) * 4.2 + uTime * 2.2) * 0.25;
            float disp = (wave1 + wave2 + wave3) * 0.042;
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
          uniform vec3 uLightPos2;
          uniform vec3 uColorViolet;
          uniform vec3 uColorCyan;
          uniform vec3 uColorOrange;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          varying vec3 vWorldPosition;

          void main() {
            vec3 n = normalize(vNormal);
            vec3 v = normalize(vViewDir);

            // Light sources
            vec3 l1 = normalize(uLightPos - vWorldPosition);
            vec3 l2 = normalize(uLightPos2 - vWorldPosition);

            // Diffuse & Specular highlights
            float diff1 = max(0.0, dot(n, l1));
            float diff2 = max(0.0, dot(n, l2));

            vec3 r1 = reflect(-l1, n);
            vec3 r2 = reflect(-l2, n);
            float spec1 = pow(max(0.0, dot(r1, v)), 32.0);
            float spec2 = pow(max(0.0, dot(r2, v)), 24.0);

            // Dynamic Chromatic Fresnel rim glow
            float fresnel = pow(1.0 - max(0.0, dot(n, v)), 2.5);
            float colorBand = sin(dot(n, vec3(2.2, 3.8, 2.9)) + uTime * 0.85) * 0.5 + 0.5;

            vec3 rimColor = mix(uColorOrange, uColorCyan, colorBand);
            rimColor = mix(rimColor, uColorViolet, fresnel * 0.8);

            // Liquid chrome metallic base with studio depth
            vec3 baseChrome = mix(vec3(0.065, 0.045, 0.10), vec3(0.18, 0.12, 0.25), fresnel * 0.6);
            vec3 studioSheen = vec3(0.95, 0.92, 1.0) * (spec1 * 0.85 + spec2 * 0.35);

            vec3 col = baseChrome + rimColor * (fresnel * 1.45 + diff1 * 0.25 + diff2 * 0.15) + studioSheen;
            gl_FragColor = vec4(col, 0.98);
          }
        `,
        transparent: true
      });

      liquidSphere = new THREE.Mesh(sphereGeo, sphereMat);
      liquidSphere.position.set(center.x, center.y, 0);
      scene.add(liquidSphere);

      // 2. Dual Concentric Gyroscopic Rings (Aesthetically tilted to frame the sphere)
      const ringMat1 = new THREE.MeshBasicMaterial({
        color: 0x38bdf8, // Cyber cyan
        transparent: true,
        opacity: 0.78,
        wireframe: false
      });
      const ringMat2 = new THREE.MeshBasicMaterial({
        color: 0xc084fc, // Electric violet
        transparent: true,
        opacity: 0.72,
        wireframe: false
      });

      const rOuter = center.radius * 1.65;
      const rInner = center.radius * 1.35;

      const ringGeo1 = new THREE.TorusGeometry(rOuter, 0.02, 24, 100);
      const ringGeo2 = new THREE.TorusGeometry(rInner, 0.018, 24, 100);

      outerRing = new THREE.Mesh(ringGeo1, ringMat1);
      innerRing = new THREE.Mesh(ringGeo2, ringMat2);

      outerRing.position.set(center.x, center.y, 0);
      innerRing.position.set(center.x, center.y, 0);

      // Initial pleasing tilt angles
      outerRing.rotation.set(0.72, 0.3, 0);
      innerRing.rotation.set(-0.65, -0.4, 0.5);

      scene.add(outerRing);
      scene.add(innerRing);

      // Orbiting Satellites
      const satGeo = new THREE.SphereGeometry(0.055, 16, 16);
      sat1 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      sat2 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      sat3 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: 0xc084fc }));
      scene.add(sat1);
      scene.add(sat2);
      scene.add(sat3);

      // 3. Infinite Reflective Horizon Ground Grid
      const gridGeo = new THREE.PlaneGeometry(80, 80, isMobile ? 32 : 50, isMobile ? 32 : 50);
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
            float dist = length(vWorldPos.xz - vec2(uSpherePos.x, 0.0));
            float fade = exp(-dist * 0.12);

            // Subtle shimmer waves
            float pulse = sin(vWorldPos.z * 1.6 - uTime * 1.8) * 0.5 + 0.5;
            float reflDist = length(vWorldPos.xz - uSpherePos.xz);
            float refl = exp(-reflDist * 1.1) * 0.65;

            vec3 gridColor = mix(vec3(0.55, 0.25, 0.95), vec3(0.2, 0.75, 1.0), pulse);
            vec3 col = gridColor * line * 0.4 * fade + vec3(0.65, 0.35, 0.95) * refl * fade;

            gl_FragColor = vec4(col, fade * (line * 0.55 + refl * 0.75));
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
      const starCount = isMobile ? 100 : 220;
      const starGeo = new THREE.BufferGeometry();
      const starPositions = new Float32Array(starCount * 3);
      const starColors = new Float32Array(starCount * 3);

      for (let i = 0; i < starCount; i++) {
        starPositions[i * 3] = (Math.random() - 0.5) * 16 + (isMobile ? 0 : center.x);
        starPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
        starPositions[i * 3 + 2] = (Math.random() - 0.5) * 10;

        const isViolet = Math.random() > 0.4;
        starColors[i * 3] = isViolet ? 0.75 : 0.22;
        starColors[i * 3 + 1] = isViolet ? 0.45 : 0.75;
        starColors[i * 3 + 2] = 1.0;
      }

      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

      const starMat = new THREE.PointsMaterial({
        size: isMobile ? 0.05 : 0.065,
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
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

    // Re-align objects to visual column on resize
    const center = getVisualCenter3D();
    if (liquidSphere) liquidSphere.position.set(center.x, center.y, 0);
    if (outerRing) outerRing.position.set(center.x, center.y, 0);
    if (innerRing) innerRing.position.set(center.x, center.y, 0);
    if (gridMesh) {
      gridMesh.position.y = isMobile ? -1.8 : -1.65;
      gridMesh.material.uniforms.uSpherePos.value.set(center.x, center.y, 0);
    }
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
    uPointer.x += (uPointer.tx - uPointer.x) * 0.06;
    uPointer.y += (uPointer.ty - uPointer.y) * 0.06;

    // Smooth scroll interpolation
    const rect = hero.getBoundingClientRect();
    const currentScroll = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
    uScroll += (currentScroll - uScroll) * 0.08;

    const isMobile = window.innerWidth <= 768;
    const center = getVisualCenter3D();

    // Dynamically track visual column position
    if (liquidSphere) {
      liquidSphere.position.x += (center.x - liquidSphere.position.x) * 0.08;
      liquidSphere.position.y += (center.y - liquidSphere.position.y) * 0.08;

      liquidSphere.material.uniforms.uTime.value = elapsed;
      liquidSphere.material.uniforms.uLightPos.value.set(
        center.x + 2.5 + uPointer.x * 1.5,
        center.y + 3.0 + uPointer.y * 1.5,
        4.0 - uScroll * 1.5
      );
      liquidSphere.material.uniforms.uLightPos2.value.set(
        center.x - 2.5 - uPointer.x * 1.2,
        center.y - 2.0 - uPointer.y * 1.2,
        2.5
      );
      liquidSphere.rotation.y = elapsed * 0.18 + uPointer.x * 0.35;
      liquidSphere.rotation.x = uPointer.y * 0.25;
    }

    // Animate Gyroscopic Rings gracefully around the sphere
    if (outerRing && innerRing && liquidSphere) {
      outerRing.position.copy(liquidSphere.position);
      innerRing.position.copy(liquidSphere.position);

      // Elegant framed rotation (avoids perpendicular screen cuts)
      outerRing.rotation.y = elapsed * 0.35 + uPointer.x * 0.25;
      outerRing.rotation.x = 0.72 + Math.sin(elapsed * 0.25) * 0.15;
      outerRing.rotation.z = Math.cos(elapsed * 0.2) * 0.2;

      innerRing.rotation.y = -elapsed * 0.28 + uPointer.y * 0.2;
      innerRing.rotation.x = -0.65 + Math.cos(elapsed * 0.3) * 0.12;
      innerRing.rotation.z = 0.5 + Math.sin(elapsed * 0.25) * 0.15;

      // Orbiting Satellites
      const basePos = liquidSphere.position;
      const rOuter = center.radius * 1.65;
      const rInner = center.radius * 1.35;

      if (sat1) {
        const a1 = elapsed * 0.75;
        sat1.position.set(
          basePos.x + Math.cos(a1) * rOuter,
          basePos.y + Math.sin(a1) * Math.cos(outerRing.rotation.x) * rOuter,
          basePos.z + Math.sin(a1) * Math.sin(outerRing.rotation.x) * rOuter
        );
      }
      if (sat2) {
        const a2 = elapsed * 0.95 + Math.PI;
        sat2.position.set(
          basePos.x + Math.cos(a2) * rOuter,
          basePos.y + Math.sin(a2) * Math.cos(outerRing.rotation.x) * rOuter,
          basePos.z + Math.sin(a2) * Math.sin(outerRing.rotation.x) * rOuter
        );
      }
      if (sat3) {
        const a3 = -elapsed * 1.1;
        sat3.position.set(
          basePos.x + Math.sin(a3) * Math.sin(innerRing.rotation.y) * rInner,
          basePos.y + Math.sin(a3) * Math.cos(innerRing.rotation.y) * rInner,
          basePos.z + Math.cos(a3) * rInner
        );
      }
    }

    // Animate Horizon Grid
    if (gridMesh) {
      gridMesh.material.uniforms.uTime.value = elapsed;
      if (liquidSphere) {
        gridMesh.material.uniforms.uSpherePos.value.copy(liquidSphere.position);
      }
    }

    // Animate Star Field
    if (starField) {
      starField.rotation.y = elapsed * 0.02 + uPointer.x * 0.03;
      starField.rotation.x = uPointer.y * 0.025;
    }

    // Camera inertia damping & subtle depth zoom
    const targetCamX = uPointer.x * 0.3;
    const targetCamY = 0.15 + uPointer.y * 0.25 - uScroll * 0.35;
    const targetCamZ = (isMobile ? 5.8 : 5.4) - uScroll * 0.8;

    camera.position.x += (targetCamX - camera.position.x) * 0.055;
    camera.position.y += (targetCamY - camera.position.y) * 0.055;
    camera.position.z += (targetCamZ - camera.position.z) * 0.055;
    camera.lookAt(center.x * 0.6, center.y * 0.5, 0);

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
