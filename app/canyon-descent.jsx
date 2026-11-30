'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';

const COLORS = {
  bg: '#000000',
  rockBase: '#0b0c0e',
  rockSpecA: '#e8eef5',
  rockSpecB: '#d6dfeb',
  pool: '#050505',
  ringOuter: '#d9ccff',
  ringCore: '#ffffff',
  magentaA: '#d700fa',
  magentaB: '#ee43f1',
  violetA: '#b454f3',
  violetB: '#c47dfd',
  lavenderA: '#ded6fd',
  lavenderB: '#e1bafd',
  pink: '#fcbddc',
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

// Fast deterministic integer hash (no Math.sin overhead in large loops)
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
  const nx0 = n00 + (n10 - n00) * ux;
  const nx1 = n01 + (n11 - n01) * ux;
  return nx0 + (nx1 - nx0) * uy;
}

function ridged2(x, y, octaves = 4) {
  let sum = 0;
  let freq = 1;
  let amp = 0.55;
  let weight = 1;
  for (let i = 0; i < octaves; i += 1) {
    const n = noise2(x * freq, y * freq);
    let signal = 1 - Math.abs(n * 2 - 1);
    signal *= signal * weight;
    weight = signal > 0.54 ? 1 : signal * 1.85;
    sum += signal * amp;
    freq *= 2.08;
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
  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

function ridgedMultifractal(x, y, z, octaves = 5) {
  let sum = 0;
  let freq = 1;
  let amp = 0.55;
  let weight = 1;
  for (let i = 0; i < octaves; i += 1) {
    const n = noise3(x * freq, y * freq, z * freq);
    let signal = 1 - Math.abs(n * 2 - 1);
    signal *= signal * weight;
    weight = clamp01(signal * 1.85);
    sum += signal * amp;
    freq *= 2.08;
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

function voronoiCrack3(x, y, z) {
  // Fast 2D+Z shear Voronoi approximation (9 samples) for cliff vertex terracing
  const ix = Math.floor(x);
  const iy = Math.floor(y + z * 0.35);
  let minD1 = 9;
  let minD2 = 9;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const cx = ix + dx + hash2(ix + dx, iy + dy);
      const cy = iy + dy + hash2(ix + dx + 13, iy + dy + 29);
      const rx = cx - x;
      const ry = cy - (y + z * 0.35);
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
  const period = 8;

  for (let y = 0; y < size; y += 1) {
    const ny = (y / size) * period;
    for (let x = 0; x < size; x += 1) {
      const nx = (x / size) * period;
      const r1 = ridged2(nx * 1.15, ny * 1.15, 4);
      const r2 = ridged2(nx * 2.6 + 5.2, ny * 2.6 + 1.9, 3);
      const cell = voronoiCrack2(nx, ny, period);
      const fracture = Math.pow(clamp01(cell.edge * 2.4), 0.65);
      heights[y * size + x] = r1 * 0.55 + r2 * 0.25 + fracture * 0.35;
    }
  }

  const strength = 4.2;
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
  texture.repeat.set(6, 18);
  texture.colorSpace = THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createCameraCurve() {
  return new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 28.0, 12.0),
      new THREE.Vector3(-0.35, 22.0, 8.6),
      new THREE.Vector3(0.32, 15.5, 4.8),
      new THREE.Vector3(-0.28, 9.0, 1.4),
      new THREE.Vector3(0.25, 2.5, -1.6),
      new THREE.Vector3(-0.22, -4.0, -4.2),
      new THREE.Vector3(0.18, -10.5, -6.4),
      new THREE.Vector3(-0.14, -17.2, -8.2),
      new THREE.Vector3(0.06, -23.6, -9.6),
      new THREE.Vector3(0.0, -27.4, -10.4),
      new THREE.Vector3(0.0, -28.65, -11.35)
    ],
    false,
    'catmullrom',
    0.5
  );
}

function buildCliffGeometry(side, curve, segX, segY) {
  // side: -1 for left wall, +1 for right wall
  const geom = new THREE.PlaneGeometry(1, 1, segX, segY);
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;

  for (let iy = 0; iy <= segY; iy += 1) {
    const v = iy / segY; // 0 = bottom (-29), 1 = top (+28) in PlaneGeometry; invert so t=0 top -> t=1 bottom
    const t = 1 - v;
    const pathPt = curve.getPointAt(clamp01(t));
    // Widen cleanly near the hero sky opening and into the bottom landing chamber
    const heroWiden = (1 - smoothstep(0.0, 0.14, t)) * 1.1;
    const chamberWiden = smoothstep(0.84, 1.0, t) * 4.4;
    const halfCorridor = 3.1 + heroWiden + chamberWiden;

    for (let ix = 0; ix <= segX; ix += 1) {
      const i = iy * (segX + 1) + ix;
      const u = ix / segX; // 0 near background wall -> 1 toward camera foreground edge
      // Sweep wall depth in a concave wrap from deep rear (-13) forward past camera (+7)
      const zWrap = -13.5 + u * 21.0;
      const concaveCurve = Math.pow((u - 0.42) * 1.25, 2) * 1.6;
      const baseX = pathPt.x + side * (halfCorridor + concaveCurve * 0.45);
      const baseY = pathPt.y;
      const baseZ = pathPt.z + zWrap;

      const nx = baseX * 0.24;
      const ny = baseY * 0.22;
      const nz = baseZ * 0.22;
      const ridge = ridgedMultifractal(nx + side * 4.1, ny, nz, 5);
      const vCell = voronoiCrack3(nx * 0.85, ny * 0.65, nz * 0.85);
      const terrace = Math.floor(vCell.f1 * 5.0) * 0.16;
      const sharpness = (1 - vCell.edge) * 0.85;
      const disp = (ridge * 2.15 - 0.55 + terrace + sharpness * 0.45);

      // Taper inward intrusion slightly near very center corridor to protect clean silhouette
      const vx = baseX - side * disp * 1.28;
      const vy = baseY + (ridge - 0.5) * 0.9;
      const vz = baseZ - (vCell.edge - 0.3) * 0.65;

      pos.setXYZ(i, vx, vy, vz);
      uv.setXY(i, u, t);
    }
  }

  // Flip indices for right wall so front faces point inward toward the canyon center
  if (side > 0) {
    const index = geom.getIndex();
    if (index) {
      const arr = index.array;
      for (let k = 0; k < arr.length; k += 3) {
        const tmp = arr[k + 1];
        arr[k + 1] = arr[k + 2];
        arr[k + 2] = tmp;
      }
      index.needsUpdate = true;
    }
  }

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
  uniform vec3 uPeriwinkleA;
  uniform vec3 uPeriwinkleB;
  uniform vec3 uBlue;
  uniform vec3 uTopRim;

  varying vec3 vObjNormal;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  // Compact 3D Simplex-style hash/noise (Ashima Arts MIT pattern adapted cleanly)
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

    // Slow fluid domain warping
    vec3 q = vec3(
      fbm(nObj * 1.5 + vec3(0.0, uTime * 0.07, 0.0)),
      fbm(nObj * 1.5 + vec3(5.2, 1.3 - uTime * 0.05, 2.1)),
      fbm(nObj * 1.5 + vec3(2.8, 7.4, uTime * 0.06))
    );
    float swirl = fbm(nObj * 2.0 + q * 1.75);
    float band = clamp(nWorld.y * 0.42 + 0.48 + (swirl - 0.5) * 0.48, 0.0, 1.0);

    // Phase A (Hero & Impact): deep obsidian shadow -> rich magenta/violet + small electric-blue upper-right patch
    vec3 colA = mix(vec3(0.015, 0.01, 0.03), uVioletA * 0.72, smoothstep(0.24, 0.58, band));
    colA = mix(colA, uMagentaA * 0.85, smoothstep(0.45, 0.80, swirl));
    colA = mix(colA, uMagentaB * 0.90, smoothstep(0.66, 0.94, band));
    colA = mix(colA, uVioletB * 0.82, smoothstep(0.48, 0.86, q.x) * 0.44);
    float bluePatch = smoothstep(0.22, 0.76, nWorld.x) * smoothstep(0.10, 0.70, nWorld.y);
    colA = mix(colA, uBlue * 0.96, clamp(bluePatch * (0.68 + q.y * 0.35), 0.0, 0.85));

    // Phase B (Descent sections 3-8): luminous pastel pink / lavender / periwinkle (controlled dynamic range)
    vec3 colB = mix(uPeriwinkleA * 0.65, uLavenderA * 0.78, smoothstep(0.18, 0.68, band));
    colB = mix(colB, uPink * 0.82, smoothstep(0.40, 0.84, swirl));
    colB = mix(colB, uLavenderB * 0.76, smoothstep(0.56, 0.92, q.z) * 0.52);
    colB = mix(colB, uPeriwinkleB * 0.72, smoothstep(-0.3, 0.65, -nWorld.x) * 0.32);

    // Phase C (Finale): saturated magenta -> violet + crisp blue/periwinkle sheen
    vec3 colC = mix(uVioletA * 0.75, uMagentaA * 0.88, smoothstep(0.24, 0.76, swirl));
    colC = mix(colC, uMagentaB * 0.90, smoothstep(0.52, 0.88, band));
    colC = mix(colC, uPeriwinkleA * 0.85, smoothstep(0.22, 0.78, nWorld.y) * 0.42);
    colC = mix(colC, uBlue * 0.92, clamp(bluePatch * 0.72, 0.0, 0.75));

    vec3 baseCol = mix(colA, colB, uPhaseAB);
    baseCol = mix(baseCol, colC, uPhaseBC);

    // Crisp near-white top Fresnel rim (#fafdff) — tight exponent prevents washing out the center
    float fresnel = pow(1.0 - max(dot(nWorld, viewDir), 0.0), 4.2);
    float topWeight = smoothstep(-0.15, 0.92, nWorld.y);
    float innerSheen = pow(max(dot(nWorld, normalize(vec3(0.2, 0.86, 0.48))), 0.0), 6.0) * 0.24;
    vec3 finalCol = mix(baseCol, uTopRim * 1.12, clamp(fresnel * (0.28 + 0.72 * topWeight) + innerSheen, 0.0, 0.95));

    // Three-dimensional shading falloff toward dark lower-left shadow
    float rimFill = smoothstep(-0.85, 0.35, nWorld.y * 0.7 + nWorld.x * 0.3);
    finalCol *= (0.22 + 0.78 * rimFill);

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
    const n = ridgedMultifractal(x * 1.8 + 2.3, y * 1.8 - 1.1, z * 1.8 + 0.7, 3);
    const s = 0.78 + n * 0.52;
    pos.setXYZ(i, x * s, y * s * 0.72, z * s);
  }
  const nonIndexed = geom.toNonIndexed();
  geom.dispose();
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

const BOULDER_LAYOUT = [
  { pos: [-4.1, -29.05, -13.6], scale: [1.5, 1.1, 1.4], rot: [0.2, 0.6, 0.1] },
  { pos: [3.8, -29.0, -14.2], scale: [1.7, 1.25, 1.3], rot: [-0.1, 1.4, 0.2] },
  { pos: [-2.6, -29.2, -16.8], scale: [1.2, 0.9, 1.1], rot: [0.3, 2.2, -0.1] },
  { pos: [2.7, -29.15, -17.4], scale: [1.35, 1.0, 1.2], rot: [-0.2, 0.9, 0.15] },
  { pos: [-5.4, -28.8, -16.0], scale: [2.1, 1.55, 1.8], rot: [0.1, 1.9, -0.2] },
  { pos: [5.5, -28.75, -16.2], scale: [2.2, 1.6, 1.9], rot: [0.15, 2.7, 0.1] },
  { pos: [-1.45, -29.28, -12.9], scale: [0.68, 0.52, 0.72], rot: [0.4, 0.3, 0.2] },
  { pos: [1.55, -29.26, -13.2], scale: [0.74, 0.54, 0.65], rot: [-0.2, 1.1, -0.15] },
  { pos: [-3.3, -29.1, -19.2], scale: [1.8, 1.35, 1.6], rot: [0.1, 0.8, 0.05] },
  { pos: [3.4, -29.05, -19.5], scale: [1.9, 1.4, 1.7], rot: [-0.15, 2.1, -0.1] },
  { pos: [0.1, -29.15, -20.8], scale: [2.4, 1.5, 1.6], rot: [0.05, 0.5, 0.0] }
];

function CanyonScene({
  isDesktop,
  reducedMotion,
  motionPaused,
  scrollTargetRef,
  scrollCurrentRef,
  onTelemetry
}) {
  const { camera, gl } = useThree();
  const sphereGroupRef = useRef(null);
  const sphereMeshRef = useRef(null);
  const ringGroupRef = useRef(null);
  const bouldersRef = useRef(null);
  const fpsCounterRef = useRef({ frames: 0, lastAt: performance.now(), fps: 60 });
  const targetLookRef = useRef(new THREE.Vector3());
  const camPosTmpRef = useRef(new THREE.Vector3());
  const pointerOffsetRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  const curve = useMemo(() => createCameraCurve(), []);

  const segX = isDesktop ? 128 : 48;
  const segY = isDesktop ? 512 : 160;
  const leftCliffGeo = useMemo(() => buildCliffGeometry(-1, curve, segX, segY), [curve, segX, segY]);
  const rightCliffGeo = useMemo(() => buildCliffGeometry(1, curve, segX, segY), [curve, segX, segY]);
  const rockNormalMap = useMemo(
    () => createProceduralRockNormalMap(isDesktop ? 1024 : 512),
    [isDesktop]
  );

  const rockMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: COLORS.rockBase,
        metalness: 0.15,
        roughness: 0.28,
        clearcoat: 1.0,
        clearcoatRoughness: 0.18,
        envMapIntensity: 1.4,
        normalMap: rockNormalMap,
        normalScale: new THREE.Vector2(1.2, 1.2),
        fog: true
      }),
    [rockNormalMap]
  );

  const sphereGeo = useMemo(
    () => new THREE.SphereGeometry(1, isDesktop ? 128 : 64, isDesktop ? 128 : 64),
    [isDesktop]
  );
  const outerRingGeo = useMemo(() => new THREE.TorusGeometry(1.9, 0.011, 24, 160), []);
  const coreRingGeo = useMemo(() => new THREE.TorusGeometry(1.9, 0.004, 16, 160), []);
  const boulderGeo = useMemo(() => buildFacetedBoulderGeometry(), []);

  const boulderMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: COLORS.rockBase,
        metalness: 0.18,
        roughness: 0.24,
        clearcoat: 0.9,
        clearcoatRoughness: 0.2,
        flatShading: true,
        envMapIntensity: 1.35,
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

  // Place instanced boulders cleanly in finale chamber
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

  // Subtle desktop pointer parallax
  useEffect(() => {
    if (reducedMotion) return undefined;
    const onPointerMove = (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerOffsetRef.current.targetX = nx * 0.18;
      pointerOffsetRef.current.targetY = ny * 0.1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [reducedMotion]);

  // GPU resource disposal
  useEffect(() => {
    return () => {
      leftCliffGeo.dispose();
      rightCliffGeo.dispose();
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
    leftCliffGeo,
    rightCliffGeo,
    rockNormalMap,
    rockMaterial,
    sphereGeo,
    outerRingGeo,
    coreRingGeo,
    boulderGeo,
    boulderMaterial,
    sphereMaterial
  ]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const activeMotion = !reducedMotion && !motionPaused;
    if (activeMotion) {
      sphereUniforms.uTime.value += dt;
    }

    // Smooth scroll interpolation
    const targetU = clamp01(scrollTargetRef.current);
    const currU = reducedMotion
      ? targetU
      : THREE.MathUtils.lerp(scrollCurrentRef.current, targetU, 1 - Math.exp(-8.5 * dt));
    scrollCurrentRef.current = currU;

    // Color phase blending:
    // Sec 1-2: Phase A -> ease into B (0.16..0.30) -> Sec 3-8 B -> ease into C (0.72..0.86) -> Finale C
    const ab = smoothstep(0.16, 0.30, currU);
    const bc = smoothstep(0.72, 0.86, currU);
    sphereUniforms.uPhaseAB.value = ab;
    sphereUniforms.uPhaseBC.value = bc;

    // Camera curve + tiny sway & roll; blends into low finale shot looking slightly upward at sphere >88%
    curve.getPointAt(currU, camPosTmpRef.current);
    curve.getPointAt(Math.min(1, currU + 0.03), targetLookRef.current);

    const pRef = pointerOffsetRef.current;
    pRef.x = THREE.MathUtils.lerp(pRef.x, activeMotion ? pRef.targetX : 0, 1 - Math.exp(-4 * dt));
    pRef.y = THREE.MathUtils.lerp(pRef.y, activeMotion ? pRef.targetY : 0, 1 - Math.exp(-4 * dt));

    const swayX = Math.sin(currU * Math.PI * 5) * 0.28 + pRef.x;
    const finaleBlend = smoothstep(0.88, 1.0, currU);

    // Base canyon camera
    const canyonCamX = camPosTmpRef.current.x + swayX * (1 - finaleBlend * 0.8);
    const canyonCamY = camPosTmpRef.current.y - pRef.y * 0.5;
    const canyonCamZ = camPosTmpRef.current.z;

    // Finale low camera just above pool looking slightly up toward hovering sphere
    const finalCamX = pRef.x * 0.35;
    const finalCamY = -28.88;
    const finalCamZ = -10.25;

    camera.position.set(
      THREE.MathUtils.lerp(canyonCamX, finalCamX, finaleBlend),
      THREE.MathUtils.lerp(canyonCamY, finalCamY, finaleBlend),
      THREE.MathUtils.lerp(canyonCamZ, finalCamZ, finaleBlend)
    );

    const sphereLookX = THREE.MathUtils.lerp(targetLookRef.current.x, 0, finaleBlend);
    const sphereLookY = THREE.MathUtils.lerp(targetLookRef.current.y - 0.12, -27.2, finaleBlend);
    const sphereLookZ = THREE.MathUtils.lerp(targetLookRef.current.z - 2.6, -15.8, finaleBlend);
    camera.lookAt(sphereLookX, sphereLookY, sphereLookZ);
    camera.rotateZ(Math.sin(currU * Math.PI * 4) * 0.025 * (1 - finaleBlend));

    // Sphere path anchor: shifts laterally away from text on desktop, crowns upper frame cleanly on mobile
    if (sphereGroupRef.current) {
      const aheadPt = curve.getPointAt(Math.min(1, currU + 0.044));
      const heroBlend = 1 - smoothstep(0.0, 0.14, currU);
      const lateralWave = isDesktop ? -Math.cos(currU * Math.PI * 9) * 0.44 * (1 - finaleBlend) : 0;
      const floatY = activeMotion ? Math.sin(sphereUniforms.uTime.value * 0.95) * 0.06 : 0;
      const desktopHeroX = isDesktop ? -0.38 * heroBlend : 0;
      const mobileHeroLift = !isDesktop ? 0.48 * heroBlend : 0;
      const sx = THREE.MathUtils.lerp(aheadPt.x + desktopHeroX + lateralWave, 0, finaleBlend);
      const sy = THREE.MathUtils.lerp(aheadPt.y + mobileHeroLift + floatY, -26.55 + floatY * 0.8, finaleBlend);
      const sz = THREE.MathUtils.lerp(aheadPt.z - 2.8, -15.8, finaleBlend);
      sphereGroupRef.current.position.set(sx, sy, sz);

      const baseScale = isDesktop ? 1.0 : 0.66;
      const scaleFactor = baseScale * (1.0 + currU * 0.13);
      sphereGroupRef.current.scale.setScalar(scaleFactor);
    }

    if (sphereMeshRef.current && activeMotion) {
      sphereMeshRef.current.rotation.y += dt * 0.085;
      sphereMeshRef.current.rotation.x += dt * 0.032;
    }

    // Ring sweeps diagonally up-right and out top edge within first ~12% of scroll
    if (ringGroupRef.current) {
      const ringProgress = smoothstep(0.0, 0.13, currU);
      const visible = currU <= 0.15;
      ringGroupRef.current.visible = visible;
      if (visible) {
        const sweepX = ringProgress * 3.8;
        const sweepY = ringProgress * 4.2;
        const sweepZ = -ringProgress * 1.4;
        ringGroupRef.current.position.set(sweepX, sweepY, sweepZ);
        ringGroupRef.current.rotation.set(
          0.62 - ringProgress * 0.32,
          -0.36 + ringProgress * 0.58,
          0.44 - ringProgress * 0.48
        );
      }
    }

    // Telemetry + FPS
    const fc = fpsCounterRef.current;
    fc.frames += 1;
    const now = performance.now();
    if (now - fc.lastAt >= 400) {
      fc.fps = Math.round((fc.frames * 1000) / (now - fc.lastAt));
      fc.frames = 0;
      fc.lastAt = now;
      const phase = bc > 0.5 ? 'C (Finale)' : ab > 0.5 ? 'B (Pastel)' : 'A (Hero)';
      const payload = {
        fps: fc.fps,
        scrollProgress: Number(currU.toFixed(3)),
        phase,
        rendererFrames: gl.info.render.frame,
        triangles: gl.info.render.triangles
      };
      window.__canyonTelemetry = payload;
      onTelemetry(payload);
    }
  });

  return (
    <>
      <color attach="background" args={[COLORS.bg]} />
      <fog attach="fog" args={[COLORS.bg, 6, 40]} />

      {/* ZERO ambient fill light — crisp reflections solely from tall cool-white Lightformer strips */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={5.4}
          color={COLORS.rockSpecA}
          scale={[2.6, 26, 1]}
          position={[-9.5, 4, 2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={4.9}
          color={COLORS.rockSpecB}
          scale={[2.4, 26, 1]}
          position={[9.5, 2, -2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color={COLORS.rockSpecA}
          scale={[12, 4, 1]}
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Left and right faceted glossy canyon walls */}
      <mesh geometry={leftCliffGeo} material={rockMaterial} />
      <mesh geometry={rightCliffGeo} material={rockMaterial} />

      {/* Central iridescent shader sphere + hero lavender/white light ring */}
      <group ref={sphereGroupRef}>
        <mesh ref={sphereMeshRef} geometry={sphereGeo} material={sphereMaterial} />
        <group ref={ringGroupRef} rotation={[0.62, -0.36, 0.44]}>
          <mesh geometry={outerRingGeo}>
            <meshBasicMaterial color={COLORS.ringOuter} toneMapped={false} />
          </mesh>
          <mesh geometry={coreRingGeo}>
            <meshBasicMaterial color={COLORS.ringCore} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* Landing chamber finale (>88% scroll): 11 faceted boulders + dark reflective floor */}
      <instancedMesh
        ref={bouldersRef}
        args={[boulderGeo, boulderMaterial, BOULDER_LAYOUT.length]}
        frustumCulled={false}
      />

      <mesh position={[0, -29.38, -15.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[28, 24]} />
        {isDesktop ? (
          <MeshReflectorMaterial
            resolution={512}
            blur={[300, 80]}
            mixBlur={0.9}
            mixStrength={1.65}
            roughness={0.22}
            depthScale={1.1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.4}
            color={COLORS.pool}
            metalness={0.45}
          />
        ) : (
          <meshStandardMaterial color={COLORS.pool} roughness={0.18} metalness={0.5} />
        )}
      </mesh>

      {isDesktop ? (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.85} intensity={0.9} />
          <DepthOfField focusDistance={0.018} focalLength={0.045} bokehScale={1.25} />
          <Noise opacity={0.04} />
          <Vignette eskil={false} offset={0.24} darkness={0.35} />
        </EffectComposer>
      ) : (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.85} intensity={0.75} />
          <Vignette eskil={false} offset={0.24} darkness={0.35} />
        </EffectComposer>
      )}
    </>
  );
}

export default function CanyonDescent() {
  const [webglReady, setWebglReady] = useState(true);
  const [isDesktop, setIsDesktop] = useState(true);
  const [strongDesktop, setStrongDesktop] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const [showDebugHud, setShowDebugHud] = useState(false);
  const [telemetry, setTelemetry] = useState({
    fps: 60,
    scrollProgress: 0,
    phase: 'A (Hero)',
    rendererFrames: 0,
    triangles: 0
  });

  const scrollTargetRef = useRef(0);
  const scrollCurrentRef = useRef(0);

  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 900px)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const isDebugUrl =
      process.env.NODE_ENV !== 'production' &&
      new URLSearchParams(window.location.search).has('debug');

    const updateEnv = () => {
      const desktop = !mobileQuery.matches;
      setIsDesktop(desktop);
      setStrongDesktop(
        desktop && (navigator.hardwareConcurrency || 4) >= 6 && window.devicePixelRatio >= 1.5
      );
      setReducedMotion(motionQuery.matches);
    };

    updateEnv();
    setShowDebugHud(isDebugUrl);

    // Probe WebGL before mounting Canvas
    try {
      const probe = document.createElement('canvas');
      const ctx = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!ctx) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }

    // Listen to motion-enhancements scroll progress & motion toggle
    const syncScroll = () => {
      if (typeof window.__canyonScrollTarget === 'number') {
        scrollTargetRef.current = clamp01(window.__canyonScrollTarget);
      } else {
        const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        scrollTargetRef.current = clamp01(window.scrollY / docH);
      }
    };

    const onScrollEvent = () => syncScroll();
    const onMotionToggle = (e) => {
      if (typeof e.detail?.paused === 'boolean') {
        setMotionPaused(e.detail.paused);
      }
    };

    syncScroll();
    window.addEventListener('scroll', onScrollEvent, { passive: true });
    window.addEventListener('canyon:scroll-progress', onScrollEvent);
    window.addEventListener('canyon:motion-toggle', onMotionToggle);
    mobileQuery.addEventListener?.('change', updateEnv);
    motionQuery.addEventListener?.('change', updateEnv);

    return () => {
      window.removeEventListener('scroll', onScrollEvent);
      window.removeEventListener('canyon:scroll-progress', onScrollEvent);
      window.removeEventListener('canyon:motion-toggle', onMotionToggle);
      mobileQuery.removeEventListener?.('change', updateEnv);
      motionQuery.removeEventListener?.('change', updateEnv);
    };
  }, []);

  if (!webglReady) {
    return <div className="canyon-stage canyon-fallback" aria-hidden="true" />;
  }

  return (
    <>
      <div className="canyon-stage" aria-hidden="true">
        <Canvas
          camera={{ fov: 35, near: 0.1, far: 120, position: [0, 28, 12] }}
          dpr={strongDesktop ? [1, 2] : [1, 1.5]}
          frameloop={reducedMotion ? 'demand' : 'always'}
          gl={{
            antialias: true,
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
            scrollTargetRef={scrollTargetRef}
            scrollCurrentRef={scrollCurrentRef}
            onTelemetry={setTelemetry}
          />
        </Canvas>
      </div>

      {showDebugHud && (
        <aside className="canyon-debug-hud" aria-label="3D Scene Debug Telemetry">
          <div>CANYON R3F HUD</div>
          <div>
            FPS: {telemetry.fps} · Frame: {telemetry.rendererFrames}
          </div>
          <div>
            Scroll: {Math.round(telemetry.scrollProgress * 100)}% · Phase: {telemetry.phase}
          </div>
          <div>Tris: {telemetry.triangles}</div>
        </aside>
      )}
    </>
  );
}
