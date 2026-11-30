// Original procedural 3D geometry; used by the live renderer and static SVG generator.
const TAU = Math.PI * 2;

// Semantic color palettes by discipline / chapter theme
const themePalettes = {
  // Metrics & Data Analytics: Cyber Cyan & Electric Blue
  metrics: ['#38bdf8', '#0284c7', '#7dd3fc', '#0369a1', '#bae6fd'],
  analytics: ['#38bdf8', '#0284c7', '#7dd3fc', '#0369a1', '#bae6fd'],

  // AI & Automation: Electric Violet & Indigo
  ai: ['#a855f7', '#6366f1', '#c084fc', '#4f46e5', '#e9d5ff'],

  // Enterprise Systems & Cloud Architecture: Cobalt & High-Tech Sapphire
  architecture: ['#60a5fa', '#2563eb', '#38bdf8', '#1d4ed8', '#93c5fd'],
  enterprise: ['#60a5fa', '#2563eb', '#38bdf8', '#1d4ed8', '#93c5fd'],
  network: ['#38bdf8', '#6366f1', '#818cf8', '#0284c7', '#c7d2fe'],

  // Creative Media & Storytelling: Vibrant Amber, Coral & Orange
  media: ['#f97316', '#ea580c', '#fb923c', '#f43f5e', '#fed7aa'],

  // Credentials, Milestones & Awards: Lustrous Champagne Gold
  credentials: ['#fbbf24', '#d97706', '#f59e0b', '#b45309', '#fef3c7'],
  awards: ['#fbbf24', '#d97706', '#f59e0b', '#b45309', '#fef3c7'],

  // Career Trajectory & Approach: Electric Cyan-to-Violet Spectrum
  journey: ['#38bdf8', '#818cf8', '#a855f7', '#0284c7', '#c084fc'],
  approach: ['#38bdf8', '#818cf8', '#a855f7', '#0284c7', '#c084fc'],

  // Services & Solutions: Multi-Discipline Synthesis
  services: ['#38bdf8', '#a855f7', '#60a5fa', '#f97316', '#c084fc'],
  projects: ['#60a5fa', '#38bdf8', '#818cf8', '#2563eb', '#bfdbfe'],
  portfolio: ['#60a5fa', '#38bdf8', '#818cf8', '#2563eb', '#bfdbfe'],
  product: ['#38bdf8', '#a855f7', '#60a5fa', '#f97316', '#c084fc'],

  // Identity & Philosophy: Deep Holographic Spectrum
  identity: ['#a855f7', '#38bdf8', '#c084fc', '#4f46e5', '#f3e8ff'],
  philosophy: ['#818cf8', '#a855f7', '#38bdf8', '#6366f1', '#e0e7ff'],
  questions: ['#38bdf8', '#818cf8', '#a855f7', '#0284c7', '#c7d2fe'],
  contact: ['#f97316', '#a855f7', '#38bdf8', '#ea580c', '#fed7aa'],
  footer: ['#a855f7', '#38bdf8', '#c084fc', '#6366f1', '#e9d5ff']
};

const defaultPalette = ['#a855f7', '#38bdf8', '#c084fc', '#6366f1', '#f3e8ff'];

const mix = (hex, m) => {
  const n = parseInt(hex.slice(1), 16);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * m))).toString(16).padStart(2, '0')).join('');
};

export function chapterGeometry(kind) {
  const palette = themePalettes[kind] || defaultPalette;
  const faces = [], lines = [], dots = [];

  const poly = (v, c = 0) => faces.push({ v, c: palette[c % palette.length] });
  const line = (a, b, c = 0) => lines.push({ a, b, c: palette[c % palette.length] });
  const cube = (x, y, z, w, h, d, c = 0) => {
    const v = Array.from({ length: 8 }, (_, i) => [x + (i & 1 ? w : 0), y + (i & 2 ? h : 0), z + (i & 4 ? d : 0)]);
    for (const f of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3]]) {
      poly(f.map((i) => v[i]), c);
    }
  };
  const ring = (r, tilt = 0, center = [0, 0, 0], c = 0) => {
    const v = Array.from({ length: 48 }, (_, i) => {
      let a = (i * TAU) / 48;
      return [center[0] + r * Math.cos(a), center[1] + r * Math.sin(a) * Math.cos(tilt), center[2] + r * Math.sin(a) * Math.sin(tilt)];
    });
    v.forEach((p, i) => line(p, v[(i + 1) % v.length], c));
  };
  const gem = (x, y, z, r, c = 0) => {
    let top = [x, y + r, z], bot = [x, y - r, z], v = Array.from({ length: 6 }, (_, i) => [x + r * 0.76 * Math.cos((i * TAU) / 6), y, z + r * 0.76 * Math.sin((i * TAU) / 6)]);
    v.forEach((p, i) => {
      poly([top, p, v[(i + 1) % 6]], c);
      poly([bot, v[(i + 1) % 6], p], c + 1);
    });
  };
  const nodes = (count = 8) => Array.from({ length: count }, (_, i) => {
    let a = i * 2.399963, b = Math.acos(1 - 2 * (i + 0.5) / count);
    return [1.5 * Math.sin(b) * Math.cos(a), 1.15 * Math.cos(b), 1.2 * Math.sin(b) * Math.sin(a)];
  });

  switch (kind) {
    case 'metrics':
    case 'analytics':
      [0.6, 1.1, 1.55, 1.0, 2.1].forEach((h, i) => cube(-1.7 + i * 0.69, -1, -0.35, 0.42, h, 0.7, i));
      ring(1.95, Math.PI / 2, [0, -1.04, 0], 0);
      break;
    case 'ai': {
      const v = nodes(12);
      gem(0, 0, 0, 0.47, 0);
      v.forEach((p, i) => {
        gem(...p, 0.15, i % 3);
        line([0, 0, 0], p, 0);
        line(p, v[(i + 3) % v.length], 1);
      });
      ring(1.8, 0.8, [0, 0, 0], 2);
      break;
    }
    case 'network': {
      let v = nodes(14);
      v.forEach((p, i) => {
        gem(...p, 0.17, i % 3);
        line(p, v[(i + 1) % v.length], 0);
        line(p, v[(i + 5) % v.length], 1);
      });
      break;
    }
    case 'identity':
      gem(0, 0, 0, 1.02, 0);
      ring(1.52, 0.5, [0, 0, 0], 2);
      ring(1.52, 1.5, [0, 0, 0], 1);
      break;
    case 'architecture':
    case 'enterprise':
      for (let i = 0; i < 4; i++) {
        cube(-1.65 + i * 0.86, -0.95, -0.58, 0.64, 0.7 + i * 0.33, 1.16, i);
      }
      line([-1.8, -1.02, 0], [1.9, -1.02, 0], 2);
      break;
    case 'projects':
    case 'product':
    case 'portfolio':
      for (let i = 0; i < 3; i++) {
        const x = -1.35 + i * 0.45, y = -0.82 + i * 0.35, z = -0.62 + i * 0.64;
        cube(x, y, z, 2.02, 1.13, 0.09, i);
        for (let j = 0; j < 3; j++) {
          line([x + 0.19, y + 0.29 + j * 0.18, z + 0.1], [x + 1.72 - j * 0.28, y + 0.29 + j * 0.18, z + 0.1], 2);
        }
      }
      break;
    case 'services':
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4;
        let x = Math.cos(a) * 1.02, z = Math.sin(a) * 1.02;
        cube(x - 0.36, -0.43, z - 0.36, 0.72, 0.86, 0.72, i);
        line([0, 0, 0], [x, 0, z], 2);
      }
      gem(0, 0, 0, 0.37, 0);
      break;
    case 'journey':
    case 'approach': {
      let prev;
      for (let i = 0; i < 7; i++) {
        let p = [-1.8 + i * 0.59, -0.75 + i * 0.25, 0.5 * Math.sin(i * 1.6)];
        cube(p[0] - 0.19, p[1] - 0.14, p[2] - 0.25, 0.38, 0.28, 0.5, i);
        if (prev) line(prev, p, 2);
        prev = p;
      }
      break;
    }
    case 'credentials':
    case 'awards': {
      gem(0, 0.05, 0, 1.15, 0);
      for (let i = 0; i < 3; i++) ring(1.28 + i * 0.19, i * 0.55 + 0.3, [0, 0, 0], i);
      cube(-0.58, -1.18, -0.58, 1.16, 0.18, 1.16, 1);
      break;
    }
    case 'media': {
      for (let i = 0; i < 4; i++) {
        let x = -1.35 + i * 0.73;
        cube(x, -0.72, -0.38, 0.56, 1.44, 0.1, i);
        poly([[x + 0.13, -0.21, -0.27], [x + 0.13, 0.21, -0.27], [x + 0.43, 0, -0.27]], 0);
      }
      ring(1.82, 1.4, [0, -0.5, 0], 1);
      break;
    }
    case 'questions':
      for (let i = 0; i < 3; i++) {
        let y = -0.72 + i * 0.63;
        cube(-1.28, y, -0.36 + i * 0.26, 2.56, 0.36, 0.12, i);
        line([-0.96, y + 0.18, -0.22 + i * 0.26], [0.52, y + 0.18, -0.22 + i * 0.26], 2);
        gem(0.92, y + 0.18, -0.18 + i * 0.26, 0.09, 0);
      }
      break;
    case 'contact':
    case 'footer': {
      for (let i = 0; i < 3; i++) {
        ring(1.05 + i * 0.27, 0.25 + i * 0.62, [0, 0, 0], i);
      }
      gem(0, 0, 0, 0.55, 0);
      for (let i = 0; i < 5; i++) {
        let a = (i * TAU) / 5;
        let p = [1.72 * Math.cos(a), 0.4 * Math.sin(a * 2), 1.72 * Math.sin(a)];
        gem(...p, 0.11, i);
        line([0, 0, 0], p, 1);
      }
      break;
    }
    case 'philosophy': {
      for (let i = 0; i < 3; i++) ring(0.72 + i * 0.45, 0.5 + i * 0.48, [0, 0, 0], i);
      gem(0, 0, 0, 0.72, 0);
      break;
    }
    default: {
      gem(0, 0, 0, 0.72, 0);
      ring(1.6, 0.4, [0, 0, 0], 2);
      ring(1.45, 1.3, [0, 0, 0], 1);
    }
  }
  return { faces, lines, dots };
}

export function projectChapter(geometry, width, height, yaw = 0.65, pitch = 0.27, offset = 0) {
  const scale = Math.min(width * 0.22, height * 0.34), cx = width * 0.5, cy = height * 0.5;
  const rotate = ([x, y, z]) => {
    let X = x * Math.cos(yaw) + z * Math.sin(yaw), Z = -x * Math.sin(yaw) + z * Math.cos(yaw);
    return [X, y * Math.cos(pitch) - Z * Math.sin(pitch), y * Math.sin(pitch) + Z * Math.cos(pitch)];
  };
  const project = ([x, y, z]) => {
    let k = 6 / (6 - z);
    return [cx + x * k * scale, cy - y * k * scale + offset, z];
  };
  const face = ({ v, c }) => {
    let r = v.map(rotate), p = r.map(project);
    let a = r[0], b = r[1], d = r[2], u = b.map((n, i) => n - a[i]), w = d.map((n, i) => n - a[i]);
    let normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], len = Math.hypot(...normal) || 1;
    let light = 0.55 + 0.55 * Math.abs((normal[0] * -0.3 + normal[1] * 0.55 + normal[2] * 0.65) / len);
    return { p, fill: mix(c, light), depth: r.reduce((s, v) => s + v[2], 0) / r.length };
  };
  const drawables = [
    ...geometry.faces.map((f) => ({ type: 'face', ...face(f) })),
    ...geometry.lines.map((l) => {
      const a = project(rotate(l.a)), b = project(rotate(l.b));
      return { type: 'line', p: [a, b], fill: l.c, depth: (a[2] + b[2]) / 2 };
    })
  ];
  return drawables.sort((a, b) => a.depth - b.depth);
}
