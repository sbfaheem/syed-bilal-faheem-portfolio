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
    const worldX = Math.max(1.0, Math.min((normX * visibleW) / 2, visibleW * 0.35));
    const worldY = (normY * visibleH) / 2;

    return { x: worldX, y: worldY, radius: isMobile ? 0.88 : 1.15 };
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
      const sphereGeo = new THREE.SphereGeometry(center.radius, isMobile ? 54 : 96, isMobile ? 54 : 96);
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
          varying vec3 vModelPosition;

          void main() {
            vNormal = normalize(normalMatrix * normal);
            vModelPosition = position;
            // High-precision silky surface tension (perfect sphere silhouette, no oblong egg deformation)
            float wave = sin(position.x * 3.5 + uTime * 1.5) * cos(position.y * 3.2 + uTime * 1.2) * sin(position.z * 3.0 + uTime);
            float disp = wave * 0.012;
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
          varying vec3 vModelPosition;

          void main() {
            vec3 n = normalize(vNormal);
            vec3 v = normalize(vViewDir);

            // Procedural liquid ripple perturbation on normal for realistic reflections
            float rip1 = sin(vModelPosition.x * 5.5 + uTime * 1.8) * cos(vModelPosition.y * 5.0 + uTime * 1.4);
            float rip2 = cos(vModelPosition.z * 4.8 - uTime * 1.6) * 0.45;
            vec3 pertN = normalize(n + vec3(rip1, rip2, rip1 * 0.4) * 0.07);

            // Studio Key & Fill Lights
            vec3 l1 = normalize(uLightPos - vWorldPosition);
            vec3 l2 = normalize(uLightPos2 - vWorldPosition);

            float diff1 = max(0.0, dot(pertN, l1));
            float diff2 = max(0.0, dot(pertN, l2));

            vec3 r1 = reflect(-l1, pertN);
            vec3 r2 = reflect(-l2, pertN);
            float spec1 = pow(max(0.0, dot(r1, v)), 44.0);
            float spec2 = pow(max(0.0, dot(r2, v)), 28.0);

            // Dual-layer Chromatic Fresnel
            float fresnel = pow(1.0 - max(0.0, dot(n, v)), 2.8);
            float rimBand = sin(dot(n, vec3(1.8, 2.5, 2.0)) + uTime * 0.8) * 0.5 + 0.5;

            vec3 rimColor = mix(uColorCyan, uColorViolet, rimBand);
            rimColor = mix(rimColor, uColorOrange, pow(fresnel, 3.2) * 0.55);

            // Deep Obsidian Chrome Metallic Core with Studio Sheen
            vec3 deepObsidian = vec3(0.045, 0.035, 0.07);
            vec3 metallicSheen = vec3(0.96, 0.96, 1.0) * (spec1 * 0.9 + spec2 * 0.35);
            vec3 ambientFill = uColorViolet * diff1 * 0.12 + uColorCyan * diff2 * 0.09;

            vec3 col = deepObsidian + ambientFill + rimColor * (fresnel * 1.55) + metallicSheen;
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
        opacity: 0.82,
        wireframe: false
      });
      const ringMat2 = new THREE.MeshBasicMaterial({
        color: 0xc084fc, // Electric violet
        transparent: true,
        opacity: 0.76,
        wireframe: false
      });

      const rOuter = center.radius * 1.58;
      const rInner = center.radius * 1.34;

      const ringGeo1 = new THREE.TorusGeometry(rOuter, 0.024, 32, 100);
      const ringGeo2 = new THREE.TorusGeometry(rInner, 0.019, 32, 100);

      outerRing = new THREE.Mesh(ringGeo1, ringMat1);
      innerRing = new THREE.Mesh(ringGeo2, ringMat2);

      outerRing.position.set(center.x, center.y, 0);
      innerRing.position.set(center.x, center.y, 0);

      // Initial pleasing tilt angles
      outerRing.rotation.set(0.65, 0.22, 0.35);
      innerRing.rotation.set(-0.58, -0.28, -0.45);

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
      const floatY = Math.sin(elapsed * 1.2) * 0.05;
      liquidSphere.position.x += (center.x - liquidSphere.position.x) * 0.08;
      liquidSphere.position.y += ((center.y + floatY) - liquidSphere.position.y) * 0.08;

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
      liquidSphere.rotation.y = elapsed * 0.16 + uPointer.x * 0.3;
      liquidSphere.rotation.x = uPointer.y * 0.22;
    }

    // Animate Gyroscopic Rings gracefully around the sphere (never flips edge-on into vertical razor lines)
    if (outerRing && innerRing && liquidSphere) {
      outerRing.position.copy(liquidSphere.position);
      innerRing.position.copy(liquidSphere.position);

      const roll1 = elapsed * 0.4;
      const roll2 = -elapsed * 0.35;
      const nutationX = Math.sin(elapsed * 0.5) * 0.08;
      const nutationY = Math.cos(elapsed * 0.4) * 0.07;

      outerRing.rotation.set(0.65 + nutationX, 0.22 + nutationY + uPointer.x * 0.12, roll1);
      innerRing.rotation.set(-0.58 + nutationY, -0.28 - nutationX + uPointer.y * 0.10, roll2);

      // Orbiting Satellites with true 3D elliptical coordinates
      const basePos = liquidSphere.position;
      const rOuter = center.radius * 1.58;
      const rInner = center.radius * 1.34;

      if (sat1) {
        const a1 = elapsed * 0.75;
        sat1.position.set(
          basePos.x + Math.cos(a1) * rOuter * Math.cos(0.22 + nutationY),
          basePos.y + Math.sin(a1) * rOuter * Math.cos(0.65 + nutationX),
          basePos.z + Math.sin(a1) * rOuter * Math.sin(0.65 + nutationX)
        );
      }
      if (sat2) {
        const a2 = elapsed * 0.95 + Math.PI;
        sat2.position.set(
          basePos.x + Math.cos(a2) * rOuter * Math.cos(0.22 + nutationY),
          basePos.y + Math.sin(a2) * rOuter * Math.cos(0.65 + nutationX),
          basePos.z + Math.sin(a2) * rOuter * Math.sin(0.65 + nutationX)
        );
      }
      if (sat3) {
        const a3 = -elapsed * 1.05;
        sat3.position.set(
          basePos.x + Math.cos(a3) * rInner * Math.cos(-0.28 - nutationX),
          basePos.y + Math.sin(a3) * rInner * Math.cos(-0.58 + nutationY),
          basePos.z + Math.sin(a3) * rInner * Math.sin(-0.58 + nutationY)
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
    const targetCamX = uPointer.x * 0.25;
    const targetCamY = 0.15 + uPointer.y * 0.2 - uScroll * 0.35;
    const targetCamZ = (isMobile ? 5.8 : 5.4) - uScroll * 0.8;

    camera.position.x += (targetCamX - camera.position.x) * 0.055;
    camera.position.y += (targetCamY - camera.position.y) * 0.055;
    camera.position.z += (targetCamZ - camera.position.z) * 0.055;
    camera.lookAt(center.x * 0.35, center.y * 0.35, 0);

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
