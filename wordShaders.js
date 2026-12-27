// Custom GLSL shaders & multi-language Canvas 2D glyph atlas generator.
// Supports a dual-pass setup:
//   - Stem pass (NormalBlending): slender mossy green stalks without yellow additive blowout
//   - Glow pass (AdditiveBlending): pure-crimson tangent-aligned ribbons + pinpoint anther tips

export function createPhraseAtlas(languages) {
  const cols = 10;
  const rows = Math.ceil(languages.length / cols); // 12 rows for 117 langs
  const cellW = 192;
  const cellH = 64;

  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW;
  canvas.height = rows * cellH;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const fontStack =
    '"Segoe UI", "Noto Sans", "Noto Sans CJK JP", "Noto Sans KR", ' +
    '"Noto Sans Devanagari", "Noto Sans Bengali", "Noto Sans Arabic", ' +
    '"Noto Sans Thai", "Noto Sans Lao", "Noto Sans Myanmar", ' +
    '"Nirmala UI", "Leelawadee UI", "Malgun Gothic", "Microsoft YaHei", sans-serif';

  for (let i = 0; i < languages.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = col * cellW + cellW * 0.5;
    const cy = row * cellH + cellH * 0.5;
    const text = languages[i].text;

    let fontSize = 36;
    ctx.font = `700 ${fontSize}px ${fontStack}`;
    let measured = ctx.measureText(text).width;
    const maxW = cellW - 12;
    while (measured > maxW && fontSize > 13) {
      fontSize -= 1;
      ctx.font = `700 ${fontSize}px ${fontStack}`;
      measured = ctx.measureText(text).width;
    }

    // Soft bright halo keeps mipmaps rich and luminous at Hero viewing distance
    ctx.shadowColor = 'rgba(255, 255, 255, 0.78)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.fillText(text, cx, cy);

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, cx, cy);
  }

  return {
    canvas,
    cols,
    rows,
    aspect: cellW / cellH
  };
}

export const wordVertexShader = /* glsl */ `
  attribute vec3 aOffset;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aLangIndex;
  attribute float aPhase;
  attribute float aPart;
  attribute float aSeed;
  attribute float aAngle;

  uniform float uTime;
  uniform float uCols;
  uniform float uRows;
  uniform float uAspect;
  uniform float uWindStrength;
  uniform float uBloomBoost;

  varying vec2 vUv;
  varying vec2 vLocalUv;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vPart;

  void main() {
    vec3 worldCenter = aOffset;
    float heightFactor = smoothstep(-5.5, 4.0, worldCenter.y);

    if (aPart > 3.5) {
      worldCenter.y += mod(uTime * (0.10 + aSeed * 0.16) + aPhase * 0.8, 7.2) - 3.6;
      worldCenter.x += sin(uTime * 0.35 + aPhase) * 0.24;
      worldCenter.z += cos(uTime * 0.28 + aPhase * 1.3) * 0.20;
    } else {
      float swayWave = sin(uTime * 0.62 + worldCenter.x * 0.42 + worldCenter.z * 0.32 + aPhase * 0.12);
      float swayCross = cos(uTime * 0.45 + worldCenter.z * 0.48 + aPhase * 0.18);
      float partFlex = (aPart > 0.5 && aPart < 2.5) ? 1.40 : (aPart < 0.5 ? 0.58 : 0.18);
      worldCenter.x += swayWave * 0.085 * heightFactor * partFlex * uWindStrength;
      worldCenter.z += swayCross * 0.045 * heightFactor * partFlex * uWindStrength;
    }

    vec4 mvCenter = modelViewMatrix * vec4(worldCenter, 1.0);

    // Anther tips (2.0) and ambient embers (4.0) are square circular sparks (range check avoids ANGLE float drift!)
    bool isDot = ((aPart > 1.5 && aPart < 2.5) || aPart > 3.5);
    float w = isDot ? aSize : (aSize * uAspect);
    float h = aSize;

    // Align phrase along the 3D curve tangent so loops flow seamlessly
    float rotAngle = isDot ? 0.0 : (aAngle + sin(uTime * 0.25 + aPhase) * 0.03);
    float c = cos(rotAngle);
    float s = sin(rotAngle);

    vec2 scaled = vec2(position.x * w, position.y * h);
    vec2 rotated = vec2(scaled.x * c - scaled.y * s, scaled.x * s + scaled.y * c);

    mvCenter.xy += rotated;
    gl_Position = projectionMatrix * mvCenter;

    vLocalUv = uv;

    float col = mod(aLangIndex, uCols);
    float row = floor(aLangIndex / uCols);
    float invRow = (uRows - 1.0) - row;
    vUv = vec2(
      (col + uv.x) / uCols,
      (invRow + uv.y) / uRows
    );

    float dist = max(0.5, -mvCenter.z);
    float depthFade = smoothstep(28.0, 5.5, dist);

    float twinkle = 1.0;
    if (aPart > 1.5 && aPart < 2.5) {
      twinkle = 0.85 + 0.42 * sin(uTime * 2.1 + aPhase * 3.0);
    } else if (aPart > 3.5) {
      twinkle = 0.35 + 0.65 * sin(uTime * 1.4 + aPhase * 4.0);
    } else if (aPart < 0.5) {
      twinkle = 0.92 + 0.12 * sin(uTime * 1.0 + aPhase * 2.0);
    }

    vColor = aColor * twinkle * uBloomBoost;
    vPart = aPart;

    float baseAlpha = (aPart > 1.5 && aPart < 2.5) ? 1.00 :
                      (aPart > 3.5) ? 0.52 :
                      (aPart > 2.5 && aPart < 3.5) ? 0.94 :
                      (aPart > 0.5 && aPart < 1.5) ? 0.18 : 0.42;
    vAlpha = baseAlpha * depthFade;
  }
`;

export const wordFragmentShader = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uIsStem;

  varying vec2 vUv;
  varying vec2 vLocalUv;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vPart;

  void main() {
    // Soft circular glowing spark for stamen anther tips (2) & ambient dust (4)
    // Using range checks avoids exact-float == drift on Windows ANGLE D3D11
    if ((vPart > 1.5 && vPart < 2.5) || vPart > 3.5) {
      vec2 p = vLocalUv - vec2(0.5);
      float d = length(p) * 2.0;
      if (d > 1.0) discard;
      float core = exp(-d * d * 5.6);
      float halo = exp(-d * d * 2.0) * 0.40;
      float strength = core + halo;
      bool isTip = (vPart > 1.5 && vPart < 2.5);
      vec3 tipCol = mix(vColor, vec3(1.0, 0.84, 0.74), core * (isTip ? 0.42 : 0.18));
      float a = strength * vAlpha;
      gl_FragColor = vec4(tipCol * a, a);
      return;
    }

    vec4 tex = texture2D(uAtlas, vUv);
    float mask = tex.a;
    if (mask < 0.015) discard;

    // Stem pass uses NormalBlending (crisp moss-emerald stalk)
    if (uIsStem > 0.5) {
      float a = clamp(mask * vAlpha, 0.0, 1.0);
      gl_FragColor = vec4(vColor, a);
      return;
    }

    // Additive crimson petal & stamen filaments
    vec3 col = vColor * (0.85 + 0.55 * mask);
    float alpha = mask * vAlpha;
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;
