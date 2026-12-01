'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';

const COLORS = {
  bg: '#000000',
  rockBase: '#030304',
  rockSpecA: '#eef4ff',
  rockSpecB: '#cfd8e4',
  pool: '#040405',
  ringOuter: '#d9ccff',
  ringCore: '#ffffff',
  magentaA: '#d700fa',
  magentaB: '#ee43f1',
  violetA: '#b454f3',
  violetB: '#c47dfd',
  lavenderA: '#ded6fd',
  lavenderB: '#e1bafd',
  pink: '#fcbddc',
  peach: '#f7c5b4',
  periwinkleA: '#a7bffd',
  periwinkleB: '#b4c9fe',
  electricBlue: '#2e8bff',
  topRim: '#fafdff'
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hash3(x, y, z) {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (z | 0) * 1442695041;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function hash2(x, y) {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise2(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const n00 = hash2(ix, iy);
  const n10 = hash2(ix + 1, iy);
  const n01 = hash2(ix, iy + 1);
  const n11 = hash2(ix + 1, iy + 1);
  return (n00 + (n10 - n00) * ux) * (1 - uy) + (n01 + (n11 - n01) * ux) * uy;
}

function ridged2(x, y, octaves = 4) {
  let sum = 0;
  let freq = 1;
  let amp = 0.56;
  let weight = 1;
  for (let i = 0; i < octaves; i += 1) {
    const n = noise2(x * freq, y * freq);
    let signal = 1 - Math.abs(n * 2 - 1);
    signal *= signal * weight;
    weight = signal > 0.54 ? 1 : signal * 1.85;
    sum += signal * amp;
    freq *= 2.15;
    amp *= 0.48;
  }
  return sum;
}

function noise3(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;
  return (nx00 + (nx10 - nx00) * uy) * (1 - uz) + (nx01 + (nx11 - nx01) * uy) * uz;
}

function ridgedMultifractal(x, y, z, octaves = 5) {
  let sum = 0;
  let freq = 1;
  let amp = 0.56;
  let weight = 1;
  for (let i = 0; i < octaves; i += 1) {
    const n = noise3(x * freq, y * freq, z * freq);
    let signal = 1 - Math.abs(n * 2 - 1);
    signal *= signal * weight;
    weight = clamp01(signal * 1.9);
    sum += signal * amp;
    freq *= 2.15;
    amp *= 0.48;
  }
  return sum;
}

function voronoiCrack2(x, y, period = 8) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let minD1 = 9;
  let minD2 = 9;
  for (let dy = -1; dy <= 1; dy += 1) {
    const cyCell = (((iy + dy) % period) + period) % period;
    for (let dx = -1; dx <= 1; dx += 1) {
      const cxCell = (((ix + dx) % period) + period) % period;
      const rx = ix + dx + hash2(cxCell, cyCell) - x;
      const ry = iy + dy + hash2(cxCell + 19, cyCell + 37) - y;
      const d = Math.sqrt(rx * rx + ry * ry);
      if (d < minD1) {
        minD2 = minD1;
        minD1 = d;
      } else if (d < minD2) {
        minD2 = d;
      }
    }
  }
  return { f1: minD1, edge: clamp01(minD2 - minD1) };
}

function voronoiFacet(x, y, z) {
  const ix = Math.floor(x);
  const iy = Math.floor(y + z * 0.4);
  let minD1 = 9;
  let minD2 = 9;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const cx = ix + dx + hash2(ix + dx, iy + dy);
      const cy = iy + dy + hash2(ix + dx + 13, iy + dy + 29);
      const rx = cx - x;
      const ry = cy - (y + z * 0.4);
      const d = Math.sqrt(rx * rx + ry * ry);
      if (d < minD1) {
        minD2 = minD1;
        minD1 = d;
      } else if (d < minD2) {
        minD2 = d;
      }
    }
  }
  return { f1: minD1, edge: clamp01(minD2 - minD1) };
}

function createProceduralRockNormalMap(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const heights = new Float32Array(size * size);
  const period = 10;

  for (let y = 0; y < size; y += 1) {
    const ny = (y / size) * period;
    for (let x = 0; x < size; x += 1) {
      const nx = (x / size) * period;
      const r1 = ridged2(nx * 1.4, ny * 1.4, 4);
      const r2 = ridged2(nx * 3.4 + 4.1, ny * 3.4 + 2.3, 3);
      const cell = voronoiCrack2(nx, ny, period);
      const sharpCrease = Math.pow(clamp01(cell.edge * 3.2), 0.45);
      heights[y * size + x] = r1 * 0.5 + r2 * 0.28 + sharpCrease * 0.45;
    }
  }

  const strength = 6.8;
  for (let y = 0; y < size; y += 1) {
    const yUp = (y - 1 + size) % size;
    const yDn = (y + 1) % size;
    for (let x = 0; x < size; x += 1) {
      const xLt = (x - 1 + size) % size;
      const xRt = (x + 1) % size;
      const dx = (heights[y * size + xRt] - heights[y * size + xLt]) * strength;
      const dy = (heights[yDn * size + x] - heights[yUp * size + x]) * strength;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((-dx * invLen) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dy * invLen) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(7, 22);
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createCameraCurve() {
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 28.0, 12.0),
      new THREE.Vector3(-0.22, 22.0, 8.6),
      new THREE.Vector3(0.20, 15.5, 4.8),
      new THREE.Vector3(-0.18, 9.0, 1.4),
      new THREE.Vector3(0.16, 2.5, -1.6),
      new THREE.Vector3(-0.14, -4.0, -4.2),
      new THREE.Vector3(0.12, -10.5, -6.4),
      new THREE.Vector3(-0.08, -17.2, -8.2),
      new THREE.Vector3(0.04, -23.6, -9.6),
      new THREE.Vector3(0.0, -27.4, -10.4),
      new THREE.Vector3(0.0, -28.65, -11.35)
    ],
    false,
    'catmullrom',
    0.5
  );
}

// Displace & merge left + right cliff walls once into 1 BufferGeometry (1 draw call)
function buildMergedCliffGeometry(curve, segX, segY) {
  const vertsPerWall = (segX + 1) * (segY + 1);
  const totalVerts = vertsPerWall * 2;
  const positions = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const trisPerWall = segX * segY * 2;
  const indices = new Uint32Array(trisPerWall * 3 * 2);

  // Pre-sample curve along vertical steps once
  const pathPoints = [];
  for (let iy = 0; iy <= segY; iy += 1) {
    const t = 1 - iy / segY;
    pathPoints.push({ t, pt: curve.getPointAt(clamp01(t)) });
  }

  for (let wall = 0; wall < 2; wall += 1) {
    const side = wall === 0 ? -1 : 1;
    const vBase = wall * vertsPerWall;

    for (let iy = 0; iy <= segY; iy += 1) {
      const { t, pt } = pathPoints[iy];
      const chamberWiden = smoothstep(0.84, 1.0, t) * 3.4;
      // Wide clean central corridor (guaranteed clear gap ~28-35% down viewport center)
      const corridorHalf = 2.95 + chamberWiden;

      for (let ix = 0; ix <= segX; ix += 1) {
        const localIdx = iy * (segX + 1) + ix;
        const vIdx = vBase + localIdx;
        const u = ix / segX; // 0 deep wall back -> 1 camera foreground edge
        const zWrap = -13.0 + u * 19.5;
        const concaveOffset = Math.pow((u - 0.35) * 1.15, 2) * 1.45;
        const baseX = pt.x + side * (corridorHalf + concaveOffset * 0.4);
        const baseY = pt.y;
        const baseZ = pt.z + zWrap;

        const nx = baseX * 0.32;
        const ny = baseY * 0.28;
        const nz = baseZ * 0.30;
        const ridge = ridgedMultifractal(nx + side * 4.7, ny, nz, 5);
        const vCell = voronoiFacet(nx * 0.95, ny * 0.72, nz * 0.95);
        const terrace = Math.floor(vCell.f1 * 6.5) * 0.20;
        const sharpCrease = (1 - vCell.edge) * 1.05;
        // Hard limit inward protrusion so wall NEVER crosses the center void or clips sphere
        const rawIntrusion = (ridge * 2.3 - 0.6 + terrace + sharpCrease * 0.5) * 0.92;
        const clampedIntrusion = Math.min(1.45, Math.max(-1.6, rawIntrusion));

        const vx = baseX - side * clampedIntrusion;
        const vy = baseY + (ridge - 0.5) * 0.95;
        const vz = baseZ - (vCell.edge - 0.35) * 0.75;

        positions[vIdx * 3] = vx;
        positions[vIdx * 3 + 1] = vy;
        positions[vIdx * 3 + 2] = vz;
        uvs[vIdx * 2] = u;
        uvs[vIdx * 2 + 1] = t;
      }
    }

    let idxOffset = wall * trisPerWall * 3;
    for (let iy = 0; iy < segY; iy += 1) {
      for (let ix = 0; ix < segX; ix += 1) {
        const a = vBase + iy * (segX + 1) + ix;
        const b = a + 1;
        const c = a + (segX + 1);
        const d = c + 1;

        if (side < 0) {
          indices[idxOffset++] = a;
          indices[idxOffset++] = c;
          indices[idxOffset++] = b;
          indices[idxOffset++] = b;
          indices[idxOffset++] = c;
          indices[idxOffset++] = d;
        } else {
          indices[idxOffset++] = a;
          indices[idxOffset++] = b;
          indices[idxOffset++] = c;
          indices[idxOffset++] = b;
          indices[idxOffset++] = d;
          indices[idxOffset++] = c;
        }
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(new THREE.BufferAttribute(indices, 1));
  geom.computeVertexNormals();
  return geom;
}

const SPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vObjNormal;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vObjNormal = normalize(normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPhaseAB;
  uniform float uPhaseBC;

  uniform vec3 uMagentaA;
  uniform vec3 uMagentaB;
  uniform vec3 uVioletA;
  uniform vec3 uVioletB;
  uniform vec3 uLavenderA;
  uniform vec3 uLavenderB;
  uniform vec3 uPink;
  uniform vec3 uPeach;
  uniform vec3 uPeriwinkleA;
  uniform vec3 uPeriwinkleB;
  uniform vec3 uBlue;
  uniform vec3 uTopRim;

  varying vec3 vObjNormal;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  float fbm(vec3 p) {
    float val = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      val += amp * snoise(p);
      p = p * 2.03 + vec3(1.7, 9.2, 4.1);
      amp *= 0.5;
    }
    return val * 0.5 + 0.5;
  }

  void main() {
    vec3 nObj = normalize(vObjNormal);
    vec3 nWorld = normalize(vWorldNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPos);

    vec3 q = vec3(
      fbm(nObj * 1.45 + vec3(0.0, uTime * 0.065, 0.0)),
      fbm(nObj * 1.45 + vec3(5.2, 1.3 - uTime * 0.05, 2.1)),
      fbm(nObj * 1.45 + vec3(2.8, 7.4, uTime * 0.055))
    );
    float swirl = fbm(nObj * 1.95 + q * 1.65);
    float band = clamp(nWorld.y * 0.42 + 0.48 + (swirl - 0.5) * 0.48, 0.0, 1.0);

    // Phase A (0-1.2s Hero): deep shadow + saturated magenta/violet & upper-right blue patch
    vec3 colA = mix(vec3(0.02, 0.012, 0.045), uVioletA * 0.78, smoothstep(0.20, 0.55, band));
    colA = mix(colA, uMagentaA * 0.88, smoothstep(0.42, 0.78, swirl));
    colA = mix(colA, uMagentaB * 0.92, smoothstep(0.65, 0.92, band));
    colA = mix(colA, uVioletB * 0.84, smoothstep(0.45, 0.85, q.x) * 0.42);
    float bluePatch = smoothstep(0.20, 0.75, nWorld.x) * smoothstep(0.10, 0.70, nWorld.y);
    colA = mix(colA, uBlue * 0.98, clamp(bluePatch * (0.68 + q.y * 0.35), 0.0, 0.86));

    // Phase B (1.2-3.8s Mid Descent): pastel peach / lavender / pink / periwinkle
    vec3 colB = mix(uPeriwinkleA * 0.68, uLavenderA * 0.80, smoothstep(0.16, 0.65, band));
    colB = mix(colB, uPeach * 0.84, smoothstep(0.35, 0.78, q.x) * 0.55);
    colB = mix(colB, uPink * 0.82, smoothstep(0.45, 0.85, swirl));
    colB = mix(colB, uLavenderB * 0.78, smoothstep(0.55, 0.92, q.z) * 0.48);
    colB = mix(colB, uPeriwinkleB * 0.74, smoothstep(-0.3, 0.65, -nWorld.x) * 0.30);

    // Phase C (3.8-5.8s Finale): saturated magenta -> violet + crisp blue highlights
    vec3 colC = mix(uVioletA * 0.78, uMagentaA * 0.90, smoothstep(0.22, 0.74, swirl));
    colC = mix(colC, uMagentaB * 0.94, smoothstep(0.50, 0.88, band));
    colC = mix(colC, uPeriwinkleA * 0.88, smoothstep(0.24, 0.78, nWorld.y) * 0.38);
    colC = mix(colC, uBlue * 0.96, clamp(bluePatch * 0.76, 0.0, 0.80));

    vec3 baseCol = mix(colA, colB, uPhaseAB);
    baseCol = mix(baseCol, colC, uPhaseBC);

    // Bright near-white top Fresnel rim (#fafdff) — sharp crisp rim without washing center
    float fresnel = pow(1.0 - max(dot(nWorld, viewDir), 0.0), 4.0);
    float topWeight = smoothstep(-0.1, 0.92, nWorld.y);
    float innerSheen = pow(max(dot(nWorld, normalize(vec3(0.2, 0.86, 0.48))), 0.0), 6.0) * 0.25;
    vec3 finalCol = mix(baseCol, uTopRim * 1.15, clamp(fresnel * (0.28 + 0.72 * topWeight) + innerSheen, 0.0, 0.96));

    float rimFill = smoothstep(-0.88, 0.32, nWorld.y * 0.72 + nWorld.x * 0.28);
    finalCol *= (0.24 + 0.76 * rimFill);

    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

function buildFacetedBoulderGeometry() {
  const geom = new THREE.DodecahedronGeometry(1, 1);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = ridgedMultifractal(x * 1.9 + 2.3, y * 1.9 - 1.1, z * 1.9 + 0.7, 3);
    const s = 0.78 + n * 0.54;
    pos.setXYZ(i, x * s, y * s * 0.70, z * s);
  }
  const nonIndexed = geom.toNonIndexed();
  geom.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

const BOULDER_LAYOUT = [
  { pos: [-3.9, -29.02, -14.2], scale: [1.45, 1.05, 1.35], rot: [0.2, 0.6, 0.1] },
  { pos: [3.7, -28.98, -14.4], scale: [1.55, 1.15, 1.3], rot: [-0.1, 1.4, 0.2] },
  { pos: [-2.4, -29.15, -16.8], scale: [1.15, 0.88, 1.1], rot: [0.3, 2.2, -0.1] },
  { pos: [2.5, -29.12, -17.2], scale: [1.25, 0.95, 1.15], rot: [-0.2, 0.9, 0.15] },
  { pos: [-5.1, -28.8, -16.0], scale: [1.95, 1.45, 1.7], rot: [0.1, 1.9, -0.2] },
  { pos: [5.2, -28.75, -16.2], scale: [2.0, 1.5, 1.8], rot: [0.15, 2.7, 0.1] },
  { pos: [-1.45, -29.24, -14.0], scale: [0.65, 0.48, 0.68], rot: [0.4, 0.3, 0.2] },
  { pos: [1.48, -29.22, -14.1], scale: [0.68, 0.50, 0.64], rot: [-0.2, 1.1, -0.15] },
  { pos: [-3.2, -29.08, -19.2], scale: [1.7, 1.3, 1.5], rot: [0.1, 0.8, 0.05] },
  { pos: [3.3, -29.04, -19.5], scale: [1.8, 1.35, 1.6], rot: [-0.15, 2.1, -0.1] }
];

function CanyonScene({
  isDesktop,
  reducedMotion,
  motionPaused,
  lowQuality,
  showReflector,
  onReflectorToggle,
  onPerfDecline,
  onPerfIncline
}) {
  const { camera, gl, size } = useThree();
  const sphereGroupRef = useRef(null);
  const sphereMeshRef = useRef(null);
  const ringGroupRef = useRef(null);
  const bouldersRef = useRef(null);
  const scrollCurrentRef = useRef(0);
  const reflectorStateRef = useRef(false);
  const fpsCounterRef = useRef({ frames: 0, lastAt: performance.now(), fps: 60 });
  const targetLookRef = useRef(new THREE.Vector3());
  const camPosTmpRef = useRef(new THREE.Vector3());
  const camFwdRef = useRef(new THREE.Vector3());
  const camRightRef = useRef(new THREE.Vector3());
  const camUpRef = useRef(new THREE.Vector3());
  const worldUpRef = useRef(new THREE.Vector3(0, 1, 0));

  const curve = useMemo(() => createCameraCurve(), []);

  // Merged 1-draw-call cliff walls (~97k tris desktop, ~15k tris mobile), baked once
  const segX = isDesktop ? 76 : 32;
  const segY = isDesktop ? 320 : 120;
  const mergedCliffsGeo = useMemo(() => buildMergedCliffGeometry(curve, segX, segY), [curve, segX, segY]);
  const rockNormalMap = useMemo(
    () => createProceduralRockNormalMap(isDesktop ? 1024 : 512),
    [isDesktop]
  );

  // Near-black wet-crinkle basalt catching razor-sharp silver specular highlights along facets
  const rockMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: COLORS.rockBase,
        metalness: 0.42,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.8,
        normalMap: rockNormalMap,
        normalScale: new THREE.Vector2(1.85, 1.85),
        fog: true
      }),
    [rockNormalMap]
  );

  // Sphere radius calibrated to ~17% of desktop viewport width at 7.5 units ahead of fov=35 camera
  const sphereGeo = useMemo(
    () => new THREE.SphereGeometry(0.64, isDesktop ? 96 : 48, isDesktop ? 96 : 48),
    [isDesktop]
  );
  const outerRingGeo = useMemo(() => new THREE.TorusGeometry(1.18, 0.009, 20, 140), []);
  const coreRingGeo = useMemo(() => new THREE.TorusGeometry(1.18, 0.003, 12, 140), []);
  const boulderGeo = useMemo(() => buildFacetedBoulderGeometry(), []);

  const boulderMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: COLORS.rockBase,
        metalness: 0.35,
        roughness: 0.16,
        clearcoat: 0.95,
        clearcoatRoughness: 0.1,
        flatShading: true,
        envMapIntensity: 1.65,
        fog: true
      }),
    []
  );

  const sphereUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPhaseAB: { value: 0 },
      uPhaseBC: { value: 0 },
      uMagentaA: { value: new THREE.Color(COLORS.magentaA) },
      uMagentaB: { value: new THREE.Color(COLORS.magentaB) },
      uVioletA: { value: new THREE.Color(COLORS.violetA) },
      uVioletB: { value: new THREE.Color(COLORS.violetB) },
      uLavenderA: { value: new THREE.Color(COLORS.lavenderA) },
      uLavenderB: { value: new THREE.Color(COLORS.lavenderB) },
      uPink: { value: new THREE.Color(COLORS.pink) },
      uPeach: { value: new THREE.Color(COLORS.peach) },
      uPeriwinkleA: { value: new THREE.Color(COLORS.periwinkleA) },
      uPeriwinkleB: { value: new THREE.Color(COLORS.periwinkleB) },
      uBlue: { value: new THREE.Color(COLORS.electricBlue) },
      uTopRim: { value: new THREE.Color(COLORS.topRim) }
    }),
    []
  );

  const sphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: sphereUniforms,
        vertexShader: SPHERE_VERTEX_SHADER,
        fragmentShader: SPHERE_FRAGMENT_SHADER,
        toneMapped: false
      }),
    [sphereUniforms]
  );

  useEffect(() => {
    const inst = bouldersRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    BOULDER_LAYOUT.forEach((b, i) => {
      dummy.position.set(b.pos[0], b.pos[1], b.pos[2]);
      dummy.scale.set(b.scale[0], b.scale[1], b.scale[2]);
      dummy.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      mergedCliffsGeo.dispose();
      rockNormalMap.dispose();
      rockMaterial.dispose();
      sphereGeo.dispose();
      outerRingGeo.dispose();
      coreRingGeo.dispose();
      boulderGeo.dispose();
      boulderMaterial.dispose();
      sphereMaterial.dispose();
    };
  }, [
    mergedCliffsGeo,
    rockNormalMap,
    rockMaterial,
    sphereGeo,
    outerRingGeo,
    coreRingGeo,
    boulderGeo,
    boulderMaterial,
    sphereMaterial
  ]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const activeMotion = !reducedMotion && !motionPaused;
    if (activeMotion) {
      sphereUniforms.uTime.value += dt;
    }

    // Read shared ref-backed scroll target (no React state updates per frame)
    const targetU =
      typeof window.__canyonScrollTarget === 'number'
        ? clamp01(window.__canyonScrollTarget)
        : 0;

    // Fast ~120ms critically damped camera follow so wheel input responds immediately
    const currU = reducedMotion
      ? targetU
      : THREE.MathUtils.lerp(scrollCurrentRef.current, targetU, 1 - Math.exp(-20 * dt));
    scrollCurrentRef.current = currU;

    // Mount MeshReflectorMaterial ONLY when progress > 0.80
    const needsReflector = isDesktop && currU > 0.8;
    if (needsReflector !== reflectorStateRef.current) {
      reflectorStateRef.current = needsReflector;
      onReflectorToggle(needsReflector);
    }

    // Color choreography matching storyboard:
    // 0-18% Hero: magenta/blue; 18-74% Mid descent: peach/pink/lavender/periwinkle; 74-100% Finale: saturated magenta/violet/blue
    const ab = smoothstep(0.14, 0.30, currU);
    const bc = smoothstep(0.72, 0.88, currU);
    sphereUniforms.uPhaseAB.value = ab;
    sphereUniforms.uPhaseBC.value = bc;

    // Camera curve descent + subtle sway/roll; settles low above pool in finale
    curve.getPointAt(currU, camPosTmpRef.current);
    curve.getPointAt(Math.min(1, currU + 0.03), targetLookRef.current);

    const swayX = Math.sin(currU * Math.PI * 4.5) * 0.24;
    const finaleBlend = smoothstep(0.84, 1.0, currU);

    const canyonCamX = camPosTmpRef.current.x + swayX * (1 - finaleBlend * 0.9);
    const canyonCamY = camPosTmpRef.current.y;
    const canyonCamZ = camPosTmpRef.current.z;

    const finalCamX = 0;
    const finalCamY = -28.72;
    const finalCamZ = -9.6;

    camera.position.set(
      THREE.MathUtils.lerp(canyonCamX, finalCamX, finaleBlend),
      THREE.MathUtils.lerp(canyonCamY, finalCamY, finaleBlend),
      THREE.MathUtils.lerp(canyonCamZ, finalCamZ, finaleBlend)
    );

    // Look ahead down path; pitch slightly toward upper-center hovering sphere at finale
    const lookX = THREE.MathUtils.lerp(targetLookRef.current.x, 0, finaleBlend);
    const lookY = THREE.MathUtils.lerp(targetLookRef.current.y - 0.08, -27.7, finaleBlend);
    const lookZ = THREE.MathUtils.lerp(targetLookRef.current.z - 2.6, -15.8, finaleBlend);
    camera.lookAt(lookX, lookY, lookZ);
    camera.rotateZ(Math.sin(currU * Math.PI * 3.5) * 0.02 * (1 - finaleBlend));

    // Centered sphere (~16-18% viewport width) locked to camera forward axis at d=7.5:
    // Desktop: starts ~62% down screen (-0.54 camUp), rises smoothly to ~50% center (0.0)
    // Mobile portrait: crowns dark upper sky (+0.52 camUp) cleanly above bottom hero copy
    if (sphereGroupRef.current) {
      camera.getWorldDirection(camFwdRef.current);
      camRightRef.current.crossVectors(camFwdRef.current, worldUpRef.current).normalize();
      camUpRef.current.crossVectors(camRightRef.current, camFwdRef.current).normalize();

      const aspect = Math.max(0.45, size.width / Math.max(1, size.height));
      const isPortrait = aspect < 0.95;
      const startY = isPortrait ? 0.95 : -0.54;
      const endY = isPortrait ? 0.34 : 0.0;
      const camOffsetY = THREE.MathUtils.lerp(startY, endY, smoothstep(0.0, 0.78, currU));
      const floatY = activeMotion ? Math.sin(sphereUniforms.uTime.value * 0.9) * 0.032 : 0;

      const pathSx = camera.position.x + camFwdRef.current.x * 7.5 + camUpRef.current.x * (camOffsetY + floatY);
      const pathSy = camera.position.y + camFwdRef.current.y * 7.5 + camUpRef.current.y * (camOffsetY + floatY);
      const pathSz = camera.position.z + camFwdRef.current.z * 7.5 + camUpRef.current.z * (camOffsetY + floatY);

      sphereGroupRef.current.position.set(
        THREE.MathUtils.lerp(pathSx, 0, finaleBlend),
        THREE.MathUtils.lerp(pathSy, -26.82 + floatY * 0.6, finaleBlend),
        THREE.MathUtils.lerp(pathSz, -15.8, finaleBlend)
      );

      const responsiveScale = isPortrait ? Math.max(0.56, aspect * 1.15) : 1.0;
      const growthScale = 1.0 + currU * 0.13;
      sphereGroupRef.current.scale.setScalar(responsiveScale * growthScale);
    }

    if (sphereMeshRef.current && activeMotion) {
      sphereMeshRef.current.rotation.y += dt * 0.08;
      sphereMeshRef.current.rotation.x += dt * 0.03;
    }

    // Thin diagonal ring (lower-left -> upper-right beside sphere) sweeps UP and OUT top edge in first ~18% scroll (~1.5s)
    if (ringGroupRef.current) {
      const ringProgress = smoothstep(0.0, 0.19, currU);
      const visible = currU <= 0.21;
      ringGroupRef.current.visible = visible;
      if (visible) {
        ringGroupRef.current.position.set(
          -0.08 + ringProgress * 2.2,
          -0.04 + ringProgress * 3.6,
          ringProgress * -0.9
        );
        ringGroupRef.current.rotation.set(
          0.48 - ringProgress * 0.28,
          0.32 + ringProgress * 0.45,
          -0.56 - ringProgress * 0.22
        );
      }
    }

    const fc = fpsCounterRef.current;
    fc.frames += 1;
    const now = performance.now();
    if (now - fc.lastAt >= 350) {
      fc.fps = Math.round((fc.frames * 1000) / (now - fc.lastAt));
      fc.frames = 0;
      fc.lastAt = now;
      window.__canyonTelemetry = {
        fps: fc.fps,
        scrollProgress: Number(currU.toFixed(3)),
        phase: bc > 0.5 ? 'C (Finale)' : ab > 0.5 ? 'B (Pastel)' : 'A (Hero)',
        rendererFrames: gl.info.render.frame,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        programs: gl.info.programs?.length || 0
      };
    }
  });

  return (
    <>
      <color attach="background" args={[COLORS.bg]} />
      <fog attach="fog" args={[COLORS.bg, 7.5, 25]} />

      <PerformanceMonitor onDecline={onPerfDecline} onIncline={onPerfIncline} />

      {/* ZERO ambient fill — narrow bright cool-white Lightformer strips make sharp rock facets gleam silver against pure black */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={7.4}
          color={COLORS.rockSpecA}
          scale={[0.55, 34, 1]}
          position={[-11.5, 4, -1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={6.8}
          color={COLORS.rockSpecB}
          scale={[0.55, 34, 1]}
          position={[11.5, 4, -1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.6}
          color={COLORS.rockSpecA}
          scale={[3.0, 0.5, 1]}
          position={[0, 15, -2]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Single merged 1-draw-call cliff mesh */}
      <mesh geometry={mergedCliffsGeo} material={rockMaterial} />

      {/* Centered self-lit iridescent sphere + Hero diagonal lavender/white ring */}
      <group ref={sphereGroupRef}>
        <mesh ref={sphereMeshRef} geometry={sphereGeo} material={sphereMaterial} />
        <group ref={ringGroupRef} rotation={[0.48, 0.32, -0.56]}>
          <mesh geometry={outerRingGeo}>
            <meshBasicMaterial color={COLORS.ringOuter} toneMapped={false} />
          </mesh>
          <mesh geometry={coreRingGeo}>
            <meshBasicMaterial color={COLORS.ringCore} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* Finale boulders + on-demand reflective pool (mounted strictly when progress > 0.8) */}
      <instancedMesh
        ref={bouldersRef}
        args={[boulderGeo, boulderMaterial, BOULDER_LAYOUT.length]}
        frustumCulled={false}
      />

      {showReflector && (
        <mesh position={[0, -29.05, -15.8]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[24, 20]} />
          <MeshReflectorMaterial
            resolution={256}
            blur={[140, 42]}
            mixBlur={0.85}
            mixStrength={2.8}
            roughness={0.14}
            depthScale={1.0}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color={COLORS.pool}
            metalness={0.65}
          />
        </mesh>
      )}

      {/* Lightweight postprocessing: no DepthOfField, multisampling 0, reduced Bloom levels & optional Noise on decline */}
      {lowQuality ? (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur levels={3} luminanceThreshold={0.86} intensity={0.78} />
          <Vignette eskil={false} offset={0.28} darkness={0.42} />
        </EffectComposer>
      ) : (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur levels={5} luminanceThreshold={0.86} intensity={0.85} />
          <Noise opacity={0.032} />
          <Vignette eskil={false} offset={0.28} darkness={0.42} />
        </EffectComposer>
      )}
    </>
  );
}

export default function CanyonDescent() {
  const stageRef = useRef(null);
  const [webglReady, setWebglReady] = useState(true);
  const [isDesktop, setIsDesktop] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [canvasInView, setCanvasInView] = useState(true);
  const [lowQuality, setLowQuality] = useState(false);
  const [showReflector, setShowReflector] = useState(false);
  const [showDebugHud, setShowDebugHud] = useState(false);
  const [hudData, setHudData] = useState(null);

  const handlePerfDecline = useCallback(() => setLowQuality(true), []);
  const handlePerfIncline = useCallback(() => setLowQuality(false), []);

  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 900px)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isDebugUrl =
      process.env.NODE_ENV !== 'production' &&
      new URLSearchParams(window.location.search).has('debug');

    const updateEnv = () => {
      const desktop = !mobileQuery.matches;
      setIsDesktop(desktop);
      setReducedMotion(motionQuery.matches);
      if (!desktop) setLowQuality(true);
    };

    updateEnv();
    setShowDebugHud(isDebugUrl);
    setPageHidden(document.hidden);

    try {
      const probe = document.createElement('canvas');
      const ctx = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!ctx) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }

    const onVisibility = () => setPageHidden(document.hidden);
    const onMotionToggle = (e) => {
      if (typeof e.detail?.paused === 'boolean') {
        setMotionPaused(e.detail.paused);
      }
    };

    let io = null;
    if ('IntersectionObserver' in window && stageRef.current) {
      io = new IntersectionObserver((entries) => {
        setCanvasInView(entries.some((e) => e.isIntersecting));
      });
      io.observe(stageRef.current);
    }

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('canyon:motion-toggle', onMotionToggle);
    mobileQuery.addEventListener?.('change', updateEnv);
    motionQuery.addEventListener?.('change', updateEnv);

    let hudInterval = null;
    if (isDebugUrl) {
      hudInterval = setInterval(() => {
        if (window.__canyonTelemetry) setHudData({ ...window.__canyonTelemetry });
      }, 300);
    }

    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('canyon:motion-toggle', onMotionToggle);
      mobileQuery.removeEventListener?.('change', updateEnv);
      motionQuery.removeEventListener?.('change', updateEnv);
      if (hudInterval) clearInterval(hudInterval);
    };
  }, []);

  if (!webglReady) {
    return <div className="canyon-stage canyon-fallback" aria-hidden="true" />;
  }

  const activeLoop =
    pageHidden || !canvasInView ? 'never' : reducedMotion ? 'demand' : 'always';

  return (
    <>
      <div ref={stageRef} className="canyon-stage" aria-hidden="true">
        <Canvas
          camera={{ fov: 35, near: 0.1, far: 120, position: [0, 28, 12] }}
          dpr={lowQuality || !isDesktop ? 1 : [1, 1.5]}
          frameloop={activeLoop}
          gl={{
            antialias: false,
            alpha: false,
            powerPreference: 'high-performance'
          }}
          onCreated={({ gl, scene }) => {
            gl.setClearColor(COLORS.bg, 1);
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.05;
            gl.outputColorSpace = THREE.SRGBColorSpace;
            scene.background = new THREE.Color(COLORS.bg);
            window.__canyonCanvasReady = true;
            window.dispatchEvent(new CustomEvent('canyon:webgl-ready'));
          }}
        >
          <CanyonScene
            isDesktop={isDesktop}
            reducedMotion={reducedMotion}
            motionPaused={motionPaused}
            lowQuality={lowQuality}
            showReflector={showReflector}
            onReflectorToggle={setShowReflector}
            onPerfDecline={handlePerfDecline}
            onPerfIncline={handlePerfIncline}
          />
        </Canvas>
      </div>

      {showDebugHud && hudData && (
        <aside className="canyon-debug-hud" aria-label="3D Scene Debug Telemetry">
          <div>CANYON R3F HUD</div>
          <div>
            FPS: {hudData.fps} · Calls: {hudData.drawCalls} · Tris: {hudData.triangles}
          </div>
          <div>
            Scroll: {Math.round(hudData.scrollProgress * 100)}% · Phase: {hudData.phase}
          </div>
          <div>Programs: {hudData.programs}</div>
        </aside>
      )}
    </>
  );
}
