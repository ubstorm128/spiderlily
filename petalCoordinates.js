// Parametric 3D generator for Lycoris radiata (Red Spider Lily) fields.
// Uses a true multi-floret 3D umbel architecture (top crown + radial florets)
// so each bloom forms a plump, ruffled spherical globe of reflexed curly ribbons
// with zero heart-notch distortion, smooth botanical moss-green stems,
// and silky upward-sweeping stamens tipped with glowing anther pinpoints.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rotateXYZ(x, y, z, rx, ry, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  const x1 = x;

  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x2 = x1 * cy + z1 * sy;
  const z2 = -x1 * sy + z1 * cy;
  const y2 = y1;

  const cz = Math.cos(rz), sz = Math.sin(rz);
  const x3 = x2 * cz - y2 * sz;
  const y3 = x2 * sz + y2 * cz;
  return [x3, y3, z2];
}

function normalize3(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function cross3(ax, ay, az, bx, by, bz) {
  return [
    ay * bz - az * by,
    az * bx - ax * bz,
    ax * by - ay * bx
  ];
}

function buildSingleLily(cfg, rand, langCount, glowOut, stemOut, lineOut) {
  const {
    cx, cy, cz,
    scale,
    tiltX, tiltZ, yaw,
    stemLength,
    petalParticles,
    stamenCount,
    stamenParticlesEach,
    stemParticles,
    brightness,
    isHero
  } = cfg;

  const pushGlow = (lx, ly, lz, part, r, g, b, size, phase, seed, angle) => {
    const [rx, ry, rz] = rotateXYZ(lx, ly, lz, tiltX, yaw, tiltZ);
    glowOut.positions.push(cx + rx, cy + ry, cz + rz);
    glowOut.colors.push(r, g, b);
    glowOut.sizes.push(size);
    glowOut.langIndices.push(Math.floor(rand() * langCount));
    glowOut.phases.push(phase);
    glowOut.parts.push(part);
    glowOut.seeds.push(seed);
    glowOut.angles.push(angle);
  };

  const pushStem = (lx, ly, lz, r, g, b, size, phase, seed, angle) => {
    const [rx, ry, rz] = rotateXYZ(lx, ly, lz, tiltX, yaw, tiltZ);
    stemOut.positions.push(cx + rx, cy + ry, cz + rz);
    stemOut.colors.push(r, g, b);
    stemOut.sizes.push(size);
    stemOut.langIndices.push(Math.floor(rand() * langCount));
    stemOut.phases.push(phase);
    stemOut.parts.push(3);
    stemOut.seeds.push(seed);
    stemOut.angles.push(angle);
  };

  // --- 1. Smooth slender mossy-green stem tucked cleanly underneath the umbel ---
  // Tightly aligned vertically (angle ≈ π/2) so there are zero horizontal spikes or twigs!
  const stemCurveX = (rand() - 0.5) * 0.06 * scale;
  const stemCurveZ = (rand() - 0.5) * 0.06 * scale;
  const baseRadius = (isHero ? 0.036 : 0.028) * scale;
  const stemTopY = -0.36 * scale;

  for (let i = 0; i < stemParticles; i++) {
    const t = i / Math.max(1, stemParticles - 1);
    const jitterT = Math.min(1, Math.max(0, t + (rand() - 0.5) * 0.008));
    const y = stemTopY - jitterT * stemLength;
    const rad = baseRadius * (0.96 + 0.14 * jitterT) * (0.2 + 0.8 * Math.sqrt(rand()));
    const ang = rand() * Math.PI * 2;
    const curve = jitterT * jitterT;
    const lx = Math.cos(ang) * rad + stemCurveX * curve;
    const lz = Math.sin(ang) * rad + stemCurveZ * curve - 0.06 * scale;

    // Botanical mossy-emerald green; darker right under calyx, fading smoothly on field stems
    const bottomFade = isHero ? (1.0 - 0.36 * jitterT) : Math.pow(1.0 - jitterT, 0.90);
    const topBlend = Math.min(1.0, jitterT * 5.0);
    const shade = (0.36 + 0.64 * topBlend) * bottomFade * brightness;
    const cyl = 0.74 + 0.34 * (1.0 - Math.abs(Math.cos(ang)));

    const r = Math.min(0.55, (0.06 + rand() * 0.04) * shade * cyl);
    const g = Math.min(0.78, (0.34 + rand() * 0.17) * shade * cyl);
    const b = Math.min(0.40, (0.04 + rand() * 0.03) * shade * cyl);

    const sz = (isHero ? 0.029 : 0.025) * scale * (0.85 + rand() * 0.30);
    const angle = 1.5708 + (rand() - 0.5) * 0.20;
    pushStem(lx, y, lz, r, g, b, sz, rand() * 6.283, jitterT, angle);
  }

  // --- 2. True 3D Multi-Floret Spherical Lycoris radiata Umbel ---
  // 1 top crown floret + 5 radial equatorial florets + 1 lower-front floret
  // gives a plump, symmetrical ruffled round globe with zero heart-shaped notch!
  const florets = [
    { nx: 0.0, ny: 0.96, nz: 0.28 },   // top crown fills upper-center dome!
    { nx: 0.0, ny: -0.32, nz: 0.95 },  // lush lower-front cluster
    { nx: 0.95, ny: 0.18, nz: 0.25 },
    { nx: -0.95, ny: 0.18, nz: 0.25 },
    { nx: 0.65, ny: -0.15, nz: -0.74 },
    { nx: -0.65, ny: -0.15, nz: -0.74 },
    { nx: 0.58, ny: 0.62, nz: -0.52 },
    { nx: -0.58, ny: 0.62, nz: -0.52 }
  ];

  const activeFlorets = isHero ? florets : florets.slice(0, 4);
  const petalsPerFloret = isHero ? 6 : 5;
  const totalPetals = activeFlorets.length * petalsPerFloret;
  const perPetal = Math.max(16, Math.floor(petalParticles / totalPetals));

  for (let f = 0; f < activeFlorets.length; f++) {
    const fl = activeFlorets[f];
    const [fxN, fyN, fzN] = normalize3(
      fl.nx + (rand() - 0.5) * 0.14,
      fl.ny + (rand() - 0.5) * 0.14,
      fl.nz + (rand() - 0.5) * 0.14
    );
    const originR = (isHero ? 0.25 : 0.21) * scale;
    const fx = fxN * originR;
    const fy = fyN * originR + 0.04 * scale;
    const fz = fzN * originR;

    // Build orthonormal tangent frame around floret axis N
    const refUp = Math.abs(fyN) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const [ux, uy, uz] = normalize3(...cross3(fxN, fyN, fzN, refUp[0], refUp[1], refUp[2]));
    const [vx, vy, vz] = normalize3(...cross3(fxN, fyN, fzN, ux, uy, uz));

    for (let p = 0; p < petalsPerFloret; p++) {
      const pAng = (p / petalsPerFloret) * Math.PI * 2 + (rand() - 0.5) * 0.22;
      const cosP = Math.cos(pAng);
      const sinP = Math.sin(pAng);

      // Outward radial direction of this petal in the floret's perpendicular plane
      const rxD = ux * cosP + vx * sinP;
      const ryD = uy * cosP + vy * sinP;
      const rzD = uz * cosP + vz * sinP;

      // Sideways ribbon-width axis perpendicular to both N and R
      const [sxD, syD, szD] = normalize3(...cross3(fxN, fyN, fzN, rxD, ryD, rzD));

      const petalReach = (0.48 + rand() * 0.22) * scale;
      const forwardArch = (0.36 + rand() * 0.16) * scale;
      const curlTight = (2.25 + rand() * 0.55); // curls strongly back into crisp C/S loops!
      const ribbonW = (0.032 + rand() * 0.014) * scale; // tighter ribbon width for crisp lacy loops
      const ruffleFreq = 5.0 + rand() * 2.5;
      const rufflePhase = rand() * Math.PI * 2;

      let prevX = fx, prevY = fy;

      for (let k = 0; k < perPetal; k++) {
        const u = k / Math.max(1, perPetal - 1);

        // Local 2D reflexed spider-lily loop in (forward along N, outward along R):
        const forward = Math.sin(u * Math.PI * 0.85) * forwardArch
          - Math.pow(u, 2.2) * 0.28 * scale;
        const outward = Math.sin(u * Math.PI * 0.78) * petalReach
          + (1.0 - Math.cos(u * curlTight)) * 0.18 * scale * (1.0 - 0.35 * u);

        // Tighter undulating ribbon margin so adjacent loops stay distinct with dark gaps
        const v = (rand() < 0.72)
          ? (rand() < 0.5 ? -1 : 1) * (0.45 + rand() * 0.45)
          : (rand() - 0.5) * 0.65;
        const wEnv = Math.sin(Math.min(1, u * 1.05) * Math.PI);
        const ruffle = Math.sin(u * ruffleFreq * Math.PI + rufflePhase) * 0.028 * scale * wEnv;

        const lx = fx + fxN * forward + rxD * outward + sxD * (v * ribbonW * wEnv + ruffle);
        const ly = fy + fyN * forward + ryD * outward + syD * (v * ribbonW * wEnv + ruffle);
        const lz = fz + fzN * forward + rzD * outward + szD * (v * ribbonW * wEnv + ruffle);

        const dx = lx - prevX;
        const dy = ly - prevY;
        const tangentAngle = Math.atan2(dy, dx + 0.0001) + (rand() - 0.5) * 0.30;
        prevX = lx; prevY = ly;

        // Pure rich crimson RGB with deeper ruby core & bright scarlet curly outer ridges
        const crest = Math.sin(u * Math.PI);
        const edgeGlow = 0.76 + Math.abs(v) * 0.46;
        const lum = brightness * edgeGlow * (0.48 + 0.62 * crest) * (0.84 + rand() * 0.32);

        const r = Math.min(1.0, (isHero ? 0.88 : 0.96) * lum);
        const g = Math.min(0.14, (0.010 + Math.pow(crest, 2.5) * 0.028) * lum);
        const b = Math.min(0.12, (0.012 + rand() * 0.014) * lum);

        const sz = (isHero ? 0.072 : 0.092) * scale * (0.84 + rand() * 0.38);
        pushGlow(lx, ly, lz, 0, r, g, b, sz, rand() * 6.283, u, tangentAngle);
      }
    }
  }

  // --- 2B. Subtle warm golden-amber pollen flecks nestled inside the crimson core ---
  const pollenCount = isHero ? 16 : 9;
  for (let i = 0; i < pollenCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const pr = (0.14 + rand() * 0.36) * scale;
    const px = pr * Math.sin(phi) * Math.cos(theta);
    const py = pr * Math.cos(phi) * 0.85;
    const pz = pr * Math.sin(phi) * Math.sin(theta);
    pushGlow(
      px, py, pz,
      2,
      1.0 * brightness,
      (0.68 + rand() * 0.16) * brightness,
      (0.18 + rand() * 0.12) * brightness,
      (isHero ? 0.044 : 0.040) * scale,
      rand() * 6.28,
      0.5,
      0.0
    );
  }

  // --- 3. Multi-tier sweeping stamens (upward crown + horizontal wide-bowing + downward drooping) ---
  for (let s = 0; s < stamenCount; s++) {
    const az = (s / stamenCount) * Math.PI * 2 + (rand() - 0.5) * 0.20;
    const tierRoll = rand();
    // Hero gets full 360-degree fireworks: ~48% upward, ~30% wide horizontal-droop, ~22% downward-sweeping
    // Field blooms get ~65% upward + ~35% side-sweeping/gentle droop
    const isUpward = isHero ? tierRoll < 0.48 : tierRoll < 0.65;
    const isSideBow = isHero ? (tierRoll >= 0.48 && tierRoll < 0.78) : true;

    let radiusReach, endY, midLift, startY;
    if (isUpward) {
      radiusReach = (isHero ? (1.95 + rand() * 1.55) : (0.65 + rand() * 0.48)) * scale;
      endY = (isHero ? (1.55 + rand() * 1.55) : (1.15 + rand() * 0.75)) * scale;
      midLift = (0.25 + rand() * 0.25) * scale;
      startY = (0.14 + rand() * 0.20) * scale;
    } else if (isSideBow) {
      // Sweeps wide horizontally and bows gently downward at the outer tip!
      radiusReach = (isHero ? (2.25 + rand() * 1.45) : (0.95 + rand() * 0.55)) * scale;
      endY = (isHero ? (-0.55 + rand() * 0.85) : (-0.15 + rand() * 0.45)) * scale;
      midLift = (isHero ? (0.55 + rand() * 0.45) : (0.35 + rand() * 0.25)) * scale;
      startY = (0.02 + rand() * 0.16) * scale;
    } else {
      // Emerges from lower florets and sweeps gracefully outward & downward around the stem
      radiusReach = (1.35 + rand() * 1.15) * scale;
      endY = (-1.65 + rand() * 0.85) * scale;
      midLift = (0.22 + rand() * 0.28) * scale;
      startY = (-0.22 + rand() * 0.18) * scale;
    }

    const startR = (0.28 + rand() * 0.18) * scale;
    const dirX = Math.cos(az);
    const dirZ = Math.sin(az);
    const swayAmt = (rand() - 0.5) * 0.28;

    const sampleStamen = (t) => {
      const rDist = startR + Math.sin(t * Math.PI * 0.54) * radiusReach;
      const arch = Math.pow(t, 1.32) * endY + Math.sin(t * Math.PI) * midLift;
      const sideSway = Math.sin(t * Math.PI) * swayAmt * scale;
      return [
        dirX * rDist - dirZ * sideSway,
        startY + arch,
        dirZ * rDist + dirX * sideSway
      ];
    };

    const segs = isHero ? 22 : 12;
    for (let j = 0; j < segs; j++) {
      const t0 = j / segs;
      const t1 = (j + 1) / segs;
      const [x0, y0, z0] = sampleStamen(t0);
      const [x1, y1, z1] = sampleStamen(t1);
      const [rx0, ry0, rz0] = rotateXYZ(x0, y0, z0, tiltX, yaw, tiltZ);
      const [rx1, ry1, rz1] = rotateXYZ(x1, y1, z1, tiltX, yaw, tiltZ);

      lineOut.positions.push(
        cx + rx0, cy + ry0, cz + rz0,
        cx + rx1, cy + ry1, cz + rz1
      );
      const f0 = (0.62 - 0.26 * t0) * brightness;
      const f1 = (0.62 - 0.26 * t1) * brightness;
      lineOut.colors.push(
        0.84 * f0, 0.03 * f0, 0.04 * f0,
        0.84 * f1, 0.03 * f1, 0.04 * f1
      );
    }

    // Keep stamen phrase particles tucked into the lower half of the filaments
    // in deep crimson so outer sky stays clean & silky like ref.jpeg
    const count = stamenParticlesEach;
    for (let k = 0; k < count; k++) {
      const t = (k + 0.3) / Math.max(1, count) * 0.48;
      const [lx, ly, lz] = sampleStamen(t);
      const [nx, ny] = sampleStamen(t + 0.04);
      const ang = Math.atan2(ny - ly, nx - lx + 0.0001);

      const fade = (0.72 - 0.35 * t) * brightness;
      pushGlow(lx, ly, lz, 1, 0.80 * fade, 0.01 * fade, 0.015 * fade, 0.018 * scale, az + t, t, ang);
    }

    // Delicate softly glowing warm-peach/rose anther tip at filament end (matches ref.jpeg)
    const [tx, ty, tz] = sampleStamen(1.0);
    const glow = brightness * (0.88 + rand() * 0.25);
    pushGlow(
      tx, ty, tz,
      2,
      Math.min(1.0, 1.0 * glow),
      Math.min(1.0, 0.52 * glow),
      Math.min(1.0, 0.40 * glow),
      (isHero ? 0.056 : 0.044) * scale,
      az + rand() * 3.14,
      1.0,
      0.0
    );
  }
}

export function generateSpiderLilyField(langCount = 117) {
  const rand = mulberry32(20261227);
  const glowOut = {
    positions: [], colors: [], sizes: [], langIndices: [],
    phases: [], parts: [], seeds: [], angles: []
  };
  const stemOut = {
    positions: [], colors: [], sizes: [], langIndices: [],
    phases: [], parts: [], seeds: [], angles: []
  };
  const lineOut = {
    positions: [], colors: []
  };

  // --- HERO CENTER RED SPIDER LILY ---
  buildSingleLily(
    {
      cx: 0.0,
      cy: 1.02,
      cz: 0.0,
      scale: 1.18,
      tiltX: 0.05,
      tiltZ: -0.01,
      yaw: 0.20,
      stemLength: 6.0,
      petalParticles: 3800,
      stamenCount: 48,
      stamenParticlesEach: 6,
      stemParticles: 900,
      brightness: 1.06,
      isHero: true
    },
    rand,
    langCount,
    glowOut,
    stemOut,
    lineOut
  );

  // --- 14 HIGH-DENSITY LUSH SURROUNDING SPIDER LILIES (wrapping front, flanks, and midground) ---
  // Concentrated 4-floret globes give each secondary flower rich crimson petal volume like ref.jpeg
  const fieldSpecs = [
    // Prominent foreground front/flank blooms framing the hero
    { cx: -2.05, cy: -1.02, cz: 1.45, scale: 0.96, br: 1.18 },
    { cx: 1.75, cy: -1.28, cz: 1.65, scale: 0.98, br: 1.18 },
    { cx: -3.55, cy: -1.12, cz: 0.75, scale: 0.96, br: 1.12 },
    { cx: 3.45, cy: -0.95, cz: 0.90, scale: 0.96, br: 1.12 },
    { cx: -1.12, cy: -1.95, cz: 1.95, scale: 0.88, br: 1.08 },
    { cx: 1.05, cy: -2.05, cz: 1.75, scale: 0.86, br: 1.08 },

    // Side & midground ring around the hero
    { cx: -2.75, cy: -0.72, cz: -0.75, scale: 0.92, br: 1.08 },
    { cx: 2.70, cy: -0.75, cz: -0.65, scale: 0.92, br: 1.08 },
    { cx: -4.75, cy: -1.15, cz: -1.45, scale: 0.96, br: 1.02 },
    { cx: 4.75, cy: -1.08, cz: -1.35, scale: 0.95, br: 1.02 },

    // Deeper backdrop blooms for parallax depth
    { cx: -3.15, cy: -0.62, cz: -3.35, scale: 0.90, br: 0.96 },
    { cx: 2.15, cy: -0.60, cz: -3.25, scale: 0.90, br: 0.96 },
    { cx: -0.65, cy: -0.82, cz: -3.65, scale: 0.86, br: 0.92 },
    { cx: 0.85, cy: -0.55, cz: -5.50, scale: 0.88, br: 0.86 }
  ];

  const currentCount = glowOut.sizes.length + stemOut.sizes.length;
  const targetTotal = 22000;
  const emberTarget = 110;
  const remaining = Math.max(0, targetTotal - currentCount - emberTarget);
  const perFlowerBudget = Math.floor(remaining / fieldSpecs.length);

  for (let i = 0; i < fieldSpecs.length; i++) {
    const f = fieldSpecs[i];
    const stamenCount = 16 + Math.floor(rand() * 4);
    const stamenParticlesEach = 4;
    const stemParticles = 150;
    const stamenTotal = stamenCount * (stamenParticlesEach + 1);
    const petalParticles = Math.max(500, perFlowerBudget - stemParticles - stamenTotal);

    buildSingleLily(
      {
        cx: f.cx + (rand() - 0.5) * 0.20,
        cy: f.cy + (rand() - 0.5) * 0.16,
        cz: f.cz + (rand() - 0.5) * 0.20,
        scale: f.scale,
        tiltX: (rand() - 0.45) * 0.15,
        tiltZ: (rand() - 0.5) * 0.15,
        yaw: rand() * Math.PI * 2,
        stemLength: 2.8 + rand() * 0.9,
        petalParticles,
        stamenCount,
        stamenParticlesEach,
        stemParticles,
        brightness: f.br,
        isHero: false
      },
      rand,
      langCount,
      glowOut,
      stemOut,
      lineOut
    );
  }

  // --- TINY AMBIENT DRIFTING PINPOINT EMBERS ---
  const neededEmbers = Math.max(40, targetTotal - (glowOut.sizes.length + stemOut.sizes.length));
  for (let i = 0; i < neededEmbers; i++) {
    const x = (rand() - 0.5) * 15.0;
    const y = -1.6 + rand() * 7.0;
    const z = -8.5 + rand() * 11.0;
    const warm = rand() > 0.55;
    glowOut.positions.push(x, y, z);
    glowOut.colors.push(
      warm ? 1.0 : 0.88,
      warm ? 0.68 + rand() * 0.2 : 0.04 + rand() * 0.06,
      warm ? 0.50 + rand() * 0.2 : 0.05 + rand() * 0.06
    );
    glowOut.sizes.push(0.036 + rand() * 0.040);
    glowOut.langIndices.push(Math.floor(rand() * langCount));
    glowOut.phases.push(rand() * Math.PI * 2);
    glowOut.parts.push(4);
    glowOut.seeds.push(rand());
    glowOut.angles.push(0);
  }

  const toTyped = (buf) => ({
    count: buf.sizes.length,
    positions: new Float32Array(buf.positions),
    colors: new Float32Array(buf.colors),
    sizes: new Float32Array(buf.sizes),
    langIndices: new Float32Array(buf.langIndices),
    phases: new Float32Array(buf.phases),
    parts: new Float32Array(buf.parts),
    seeds: new Float32Array(buf.seeds),
    angles: new Float32Array(buf.angles)
  });

  const glow = toTyped(glowOut);
  const stems = toTyped(stemOut);

  return {
    count: glow.count + stems.count,
    glow,
    stems,
    stamenLinePositions: new Float32Array(lineOut.positions),
    stamenLineColors: new Float32Array(lineOut.colors)
  };
}
