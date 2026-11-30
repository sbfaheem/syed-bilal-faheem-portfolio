// Portfolio V7.0 — Awwwards-Inspired 3D Film/Story Experience Engine
// Theme: "A Film in Progress" — continuous cinematic camera move through a dark space.
// Procedural 35mm film frames, spinning reel, soft projector light cone & volumetric dust.
// Strict pause-offscreen IntersectionObserver, full reduced-motion & saveData safeguards.

import * as THREE from './three.module.js';

// Procedural 35mm film negative texture generator
function createFilmStripTexture(sceneNumber, title) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  // Celluloid dark base
  ctx.fillStyle = '#08080c';
  ctx.fillRect(0, 0, 512, 320);

  // Sprocket hole tracks (top & bottom)
  ctx.fillStyle = '#111118';
  ctx.fillRect(0, 0, 512, 38);
  ctx.fillRect(0, 282, 512, 38);

  // Sprocket perforations
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  for (let x = 16; x < 512; x += 40) {
    // Top sprocket
    ctx.beginPath();
    ctx.roundRect(x, 9, 20, 20, 4);
    ctx.fill();
    // Bottom sprocket
    ctx.beginPath();
    ctx.roundRect(x, 291, 20, 20, 4);
    ctx.fill();
  }

  // Exposed negative frame window
  ctx.fillStyle = '#0d0f17';
  ctx.fillRect(32, 44, 448, 230);
  ctx.strokeStyle = 'rgba(249, 115, 22, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 44, 448, 230);

  // Frame metadata
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = 'bold 20px "Space Grotesk", sans-serif';
  ctx.fillText(title || 'SYED BILAL · 35MM', 50, 88);

  ctx.fillStyle = '#f97316';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`SCENE ${String(sceneNumber).padStart(2, '0')} // 24FPS`, 50, 122);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '13px monospace';
  ctx.fillText('EASTMAN KODAK 5219 // EMULSION #842', 50, 150);

  ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
  ctx.font = '13px "Inter", sans-serif';
  ctx.fillText('DIRECTION: SOFTWARE · DATA · AI · MEDIA', 50, 184);

  // Optical soundtrack along left margin
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1;
  for (let y = 46; y < 270; y += 4) {
    const wave = Math.sin(y * 0.15) * 8 + 18;
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(18 + wave, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

// 35mm mechanical film reel
function createFilmReel(THREE) {
  const reelGroup = new THREE.Group();

  const flangeGeo = new THREE.RingGeometry(0.75, 1.75, 48);
  const flangeMat = new THREE.MeshStandardMaterial({
    color: 0x181824,
    metalness: 0.85,
    roughness: 0.25,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92
  });

  const frontFlange = new THREE.Mesh(flangeGeo, flangeMat);
  frontFlange.position.z = 0.14;
  const backFlange = new THREE.Mesh(flangeGeo, flangeMat);
  backFlange.position.z = -0.14;
  reelGroup.add(frontFlange);
  reelGroup.add(backFlange);

  // Central hub / spindle
  const hubGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.28, 32);
  const hubMat = new THREE.MeshStandardMaterial({
    color: 0x08080c,
    metalness: 0.9,
    roughness: 0.2
  });
  const hub = new THREE.Mesh(hubGeo, hubMat);
  hub.rotation.x = Math.PI / 2;
  reelGroup.add(hub);

  // 5 Spokes connecting hub to outer rim
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    const spokeGeo = new THREE.BoxGeometry(0.08, 0.95, 0.04);
    const spokeMat = new THREE.MeshStandardMaterial({
      color: 0x222233,
      metalness: 0.8,
      roughness: 0.3
    });
    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    spoke.position.set(Math.cos(angle) * 1.2, Math.sin(angle) * 1.2, 0);
    spoke.rotation.z = angle - Math.PI / 2;
    reelGroup.add(spoke);
  }

  // Wound celluloid film pack
  const filmPackGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.26, 32);
  const filmPackMat = new THREE.MeshStandardMaterial({
    color: 0x111118,
    metalness: 0.3,
    roughness: 0.7
  });
  const filmPack = new THREE.Mesh(filmPackGeo, filmPackMat);
  filmPack.rotation.x = Math.PI / 2;
  reelGroup.add(filmPack);

  return reelGroup;
}

// Volumetric soft projector light cone
function createProjectorLightCone(THREE) {
  const coneGeo = new THREE.CylinderGeometry(0.12, 3.2, 9.0, 32, 1, true);
  const coneMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xf97316) },
      uColorCool: { value: new THREE.Color(0x38bdf8) }
    },
    vertexShader: `
      varying vec3 vPosition;
      varying vec2 vUv;
      void main() {
        vPosition = position;
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uColorCool;
      varying vec3 vPosition;
      varying vec2 vUv;

      void main() {
        float flicker = 0.95 + 0.05 * sin(uTime * 48.0) * cos(uTime * 24.0);
        float lengthFade = smoothstep(-4.5, 4.5, -vPosition.y);
        float edgeFade = pow(1.0 - abs(vUv.x - 0.5) * 2.0, 2.2);

        vec3 beamColor = mix(uColor, uColorCool, vUv.y * 0.4);
        float alpha = lengthFade * edgeFade * 0.15 * flicker;

        gl_FragColor = vec4(beamColor, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(2.8, 3.0, -1.0);
  cone.rotation.z = Math.PI * 0.32;
  cone.rotation.y = -Math.PI * 0.18;
  return cone;
}

// Volumetric dust motes
function createProjectorDust(THREE, count = 220) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 6.5 + 1.2;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 5.0 + 0.5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4.0;

    velocities[i * 3] = (Math.random() - 0.5) * 0.003;
    velocities[i * 3 + 1] = Math.random() * 0.004 + 0.001;
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.003;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: 0xffedd5,
    size: 0.045,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const dust = new THREE.Points(geo, mat);
  dust.userData = { velocities, count };
  return dust;
}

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

  // Scene entities
  let liquidSphere = null;
  let outerRing = null;
  let innerRing = null;
  let filmReel = null;
  let projectorCone = null;
  let projectorDust = null;
  let floatingFrames = null;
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

    const normX = ((vRect.left + vRect.width * 0.5) / hRect.width) * 2 - 1;
    const normY = 1 - ((vRect.top + vRect.height * 0.44) / hRect.height) * 2;

    const vFov = (camera.fov * Math.PI) / 180;
    const visibleH = 2 * Math.tan(vFov / 2) * camera.position.z;
    const visibleW = visibleH * camera.aspect;

    const worldX = Math.max(1.0, Math.min((normX * visibleW) / 2, visibleW * 0.35));
    const worldY = (normY * visibleH) / 2;

    return { x: worldX, y: worldY, radius: isMobile ? 0.88 : 1.15 };
  }

  function setup() {
    try {
      const isMobile = window.innerWidth <= 768;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

      // WebGL Renderer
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
      const sphereGeo = new THREE.SphereGeometry(center.radius, isMobile ? 54 : 96, isMobile ? 54 : 96);
      const sphereMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uLightPos: { value: new THREE.Vector3(3.0, 4.0, 4.0) },
          uLightPos2: { value: new THREE.Vector3(-3.0, -2.0, 2.5) },
          uColorViolet: { value: new THREE.Color(0xa855f7) },
          uColorCyan: { value: new THREE.Color(0x38bdf8) },
          uColorOrange: { value: new THREE.Color(0xf97316) }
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

            float rip1 = sin(vModelPosition.x * 5.5 + uTime * 1.8) * cos(vModelPosition.y * 5.0 + uTime * 1.4);
            float rip2 = cos(vModelPosition.z * 4.8 - uTime * 1.6) * 0.45;
            vec3 pertN = normalize(n + vec3(rip1, rip2, rip1 * 0.4) * 0.07);

            vec3 l1 = normalize(uLightPos - vWorldPosition);
            vec3 l2 = normalize(uLightPos2 - vWorldPosition);

            float diff1 = max(0.0, dot(pertN, l1));
            float diff2 = max(0.0, dot(pertN, l2));

            vec3 r1 = reflect(-l1, pertN);
            vec3 r2 = reflect(-l2, pertN);
            float spec1 = pow(max(0.0, dot(r1, v)), 44.0);
            float spec2 = pow(max(0.0, dot(r2, v)), 28.0);

            float fresnel = pow(1.0 - max(0.0, dot(n, v)), 2.8);
            float rimBand = sin(dot(n, vec3(1.8, 2.5, 2.0)) + uTime * 0.8) * 0.5 + 0.5;

            vec3 rimColor = mix(uColorCyan, uColorViolet, rimBand);
            rimColor = mix(rimColor, uColorOrange, pow(fresnel, 3.2) * 0.55);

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

      // 2. Gyroscopic Rings
      const ringMat1 = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.82 });
      const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.76 });

      const rOuter = center.radius * 1.58;
      const rInner = center.radius * 1.34;
      const ringGeo1 = new THREE.TorusGeometry(rOuter, 0.024, 32, 100);
      const ringGeo2 = new THREE.TorusGeometry(rInner, 0.019, 32, 100);

      outerRing = new THREE.Mesh(ringGeo1, ringMat1);
      innerRing = new THREE.Mesh(ringGeo2, ringMat2);
      outerRing.position.set(center.x, center.y, 0);
      innerRing.position.set(center.x, center.y, 0);
      outerRing.rotation.set(0.65, 0.22, 0.35);
      innerRing.rotation.set(-0.58, -0.28, -0.45);
      scene.add(outerRing);
      scene.add(innerRing);

      // 3. Spinning 35mm Film Reel
      filmReel = createFilmReel(THREE);
      filmReel.position.set(center.x + 0.3, center.y - 0.2, -0.6);
      filmReel.scale.set(0.72, 0.72, 0.72);
      scene.add(filmReel);

      // 4. Soft Volumetric Projector Light Cone
      projectorCone = createProjectorLightCone(THREE);
      scene.add(projectorCone);

      // 5. Projector Dust Particles
      projectorDust = createProjectorDust(THREE, isMobile ? 120 : 250);
      scene.add(projectorDust);

      // 6. Floating 35mm Film Frames
      floatingFrames = new THREE.Group();
      const titles = [
        '01 / IMPACT IN NUMBERS',
        '02 / AI RECEPTIONIST LAB',
        '03 / CONNECTED MINDSET',
        '04 / CORE EXPERTISE',
        '05 / ENTERPRISE SHOWCASE'
      ];
      for (let i = 0; i < (isMobile ? 3 : 5); i++) {
        const tex = createFilmStripTexture(i + 1, titles[i]);
        const frameGeo = new THREE.PlaneGeometry(1.2, 0.75);
        const frameMat = new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide
        });
        const fMesh = new THREE.Mesh(frameGeo, frameMat);
        const a = (i / 5) * Math.PI * 2;
        fMesh.position.set(
          center.x + Math.cos(a) * 2.2,
          center.y + Math.sin(a) * 1.3,
          -i * 0.4
        );
        fMesh.rotation.set(0.2, a + Math.PI / 2, 0.1);
        fMesh.userData = {
          baseX: fMesh.position.x,
          baseY: fMesh.position.y,
          speed: 0.8 + i * 0.2,
          phase: i
        };
        floatingFrames.add(fMesh);
      }
      scene.add(floatingFrames);

      // 7. Infinite Reflective Horizon Ground Grid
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

            float dist = length(vWorldPos.xz - vec2(uSpherePos.x, 0.0));
            float fade = exp(-dist * 0.12);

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

      // 8. Distant Constellation
      const starCount = isMobile ? 80 : 180;
      const starGeo = new THREE.BufferGeometry();
      const starPositions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        starPositions[i * 3] = (Math.random() - 0.5) * 16 + (isMobile ? 0 : center.x);
        starPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
        starPositions[i * 3 + 2] = (Math.random() - 0.5) * 10;
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      starField = new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.05, transparent: true, opacity: 0.65 })
      );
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

    const center = getVisualCenter3D();
    if (liquidSphere) liquidSphere.position.set(center.x, center.y, 0);
    if (outerRing) outerRing.position.set(center.x, center.y, 0);
    if (innerRing) innerRing.position.set(center.x, center.y, 0);
    if (filmReel) filmReel.position.set(center.x + 0.3, center.y - 0.2, -0.6);
  }

  function draw(now) {
    frame = 0;
    if (!allowed()) {
      hide();
      return;
    }
    if (!renderer && !setup()) return;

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

    // 1. Liquid Sphere dynamics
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

    // 2. Gyroscopic Rings
    if (outerRing && innerRing && liquidSphere) {
      outerRing.position.copy(liquidSphere.position);
      innerRing.position.copy(liquidSphere.position);

      const roll1 = elapsed * 0.4;
      const roll2 = -elapsed * 0.35;
      const nutationX = Math.sin(elapsed * 0.5) * 0.08;
      const nutationY = Math.cos(elapsed * 0.4) * 0.07;

      outerRing.rotation.set(0.65 + nutationX, 0.22 + nutationY + uPointer.x * 0.12, roll1);
      innerRing.rotation.set(-0.58 + nutationY, -0.28 - nutationX + uPointer.y * 0.10, roll2);
    }

    // 3. Spin Film Reel
    if (filmReel) {
      filmReel.rotation.z = elapsed * 0.65;
      filmReel.rotation.y = Math.sin(elapsed * 0.4) * 0.15;
    }

    // 4. Animate Projector Light Cone
    if (projectorCone) {
      projectorCone.material.uniforms.uTime.value = elapsed;
    }

    // 5. Animate Projector Dust Motes
    if (projectorDust) {
      const positions = projectorDust.geometry.attributes.position.array;
      const { velocities, count } = projectorDust.userData;
      for (let i = 0; i < count; i++) {
        positions[i * 3 + 1] += velocities[i * 3 + 1];
        positions[i * 3] += velocities[i * 3] + Math.sin(elapsed + i) * 0.001;
        if (positions[i * 3 + 1] > 3.0) {
          positions[i * 3 + 1] = -2.0;
        }
      }
      projectorDust.geometry.attributes.position.needsUpdate = true;
    }

    // 6. Animate Floating Film Frames
    if (floatingFrames) {
      floatingFrames.children.forEach((mesh) => {
        const { baseX, baseY, speed, phase } = mesh.userData;
        mesh.position.y = baseY + Math.sin(elapsed * speed + phase) * 0.08;
        mesh.position.x = baseX + Math.cos(elapsed * speed * 0.7 + phase) * 0.05 + uPointer.x * 0.15;
        mesh.rotation.z = Math.sin(elapsed * 0.5 + phase) * 0.06;
      });
    }

    // 7. Grid & Star field
    if (gridMesh) {
      gridMesh.material.uniforms.uTime.value = elapsed;
      if (liquidSphere) {
        gridMesh.material.uniforms.uSpherePos.value.copy(liquidSphere.position);
      }
    }
    if (starField) {
      starField.rotation.y = elapsed * 0.02 + uPointer.x * 0.03;
      starField.rotation.x = uPointer.y * 0.025;
    }

    // Camera Travel along Film-Strip trajectory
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
