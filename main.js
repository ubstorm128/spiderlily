import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { generateSpiderLilyField } from './petalCoordinates.js?v=11';
import {
  createPhraseAtlas,
  wordVertexShader,
  wordFragmentShader
} from './wordShaders.js?v=11';

const CAMERA_PRESETS = {
  hero: { pos: new THREE.Vector3(0, 0.35, 8.2), target: new THREE.Vector3(0, 0.28, -0.5) },
  closeup: { pos: new THREE.Vector3(0.28, 1.15, 1.95), target: new THREE.Vector3(0, 1.05, 0) },
  field: { pos: new THREE.Vector3(-3.8, 2.0, 9.8), target: new THREE.Vector3(0, -0.4, -3.2) }
};

function createAmbientGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0.0, 'rgba(185, 8, 18, 0.32)');
  g.addColorStop(0.4, 'rgba(105, 2, 10, 0.12)');
  g.addColorStop(0.75, 'rgba(30, 0, 4, 0.03)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function buildInstancedGeo(baseGeo, buf) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = baseGeo.index;
  geo.attributes.position = baseGeo.attributes.position;
  geo.attributes.uv = baseGeo.attributes.uv;
  geo.instanceCount = buf.count;

  geo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(buf.positions, 3));
  geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(buf.colors, 3));
  geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(buf.sizes, 1));
  geo.setAttribute('aLangIndex', new THREE.InstancedBufferAttribute(buf.langIndices, 1));
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(buf.phases, 1));
  geo.setAttribute('aPart', new THREE.InstancedBufferAttribute(buf.parts, 1));
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(buf.seeds, 1));
  geo.setAttribute('aAngle', new THREE.InstancedBufferAttribute(buf.angles, 1));
  return geo;
}

async function init() {
  const container = document.getElementById('scene-container');
  const loaderEl = document.getElementById('loader');
  const statsPill = document.getElementById('stats-pill');
  const livePhraseEl = document.getElementById('live-phrase');

  // 1. Load 117 languages
  const res = await fetch('./languageData.json?v=3');
  const languages = await res.json();

  // 2. Renderer setup
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 1);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    80
  );
  camera.position.copy(CAMERA_PRESETS.hero.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.target.copy(CAMERA_PRESETS.hero.target);
  controls.minDistance = 0.9;
  controls.maxDistance = 18.0;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.24;

  // 3. Soft radial crimson depth halos behind hero & field horizon
  const glowTex = createAmbientGlowTexture();
  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.34
  });
  const heroHalo = new THREE.Sprite(haloMat);
  heroHalo.position.set(0, 1.08, -0.9);
  heroHalo.scale.set(4.2, 4.2, 1);
  scene.add(heroHalo);

  const fieldHaloMat = haloMat.clone();
  fieldHaloMat.opacity = 0.24;
  const fieldHalo = new THREE.Sprite(fieldHaloMat);
  fieldHalo.position.set(0, -1.35, -5.2);
  fieldHalo.scale.set(17.0, 4.8, 1);
  scene.add(fieldHalo);

  // 4. Generate 22,000 word-particle coordinates for the spider lily field
  const data = generateSpiderLilyField(languages.length);
  statsPill.textContent = `${data.count.toLocaleString()} phrases · ${languages.length} languages`;

  // 5. Generate crisp Canvas 2D multi-language glyph atlas
  const atlasInfo = createPhraseAtlas(languages);
  const atlasTexture = new THREE.CanvasTexture(atlasInfo.canvas);
  atlasTexture.generateMipmaps = true;
  atlasTexture.minFilter = THREE.LinearMipmapLinearFilter;
  atlasTexture.magFilter = THREE.LinearFilter;
  atlasTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  atlasTexture.needsUpdate = true;

  const baseGeo = new THREE.PlaneGeometry(1, 1);
  const sharedTime = { value: 0 };

  // 6A. Stem mesh (NormalBlending -> crisp emerald green, zero yellow overlap)
  const stemGeo = buildInstancedGeo(baseGeo, data.stems);
  const stemMat = new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlasTexture },
      uTime: sharedTime,
      uCols: { value: atlasInfo.cols },
      uRows: { value: atlasInfo.rows },
      uAspect: { value: atlasInfo.aspect },
      uWindStrength: { value: 1.0 },
      uBloomBoost: { value: 1.35 },
      uIsStem: { value: 1.0 }
    },
    vertexShader: wordVertexShader,
    fragmentShader: wordFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending
  });
  const stemMesh = new THREE.Mesh(stemGeo, stemMat);
  stemMesh.frustumCulled = false;
  stemMesh.renderOrder = 1;
  scene.add(stemMesh);

  // 6B. Gossamer stamen filament curves
  if (data.stamenLinePositions && data.stamenLinePositions.length > 0) {
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(data.stamenLinePositions, 3));
    lineGeo.setAttribute('color', new THREE.BufferAttribute(data.stamenLineColors, 3));
    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.30,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const stamenLines = new THREE.LineSegments(lineGeo, lineMat);
    stamenLines.renderOrder = 2;
    scene.add(stamenLines);
  }

  // 6C. Petals, stamen micro-words, pinpoint anther tips, ambient sparks (AdditiveBlending)
  const glowGeo = buildInstancedGeo(baseGeo, data.glow);
  const glowMat = new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: atlasTexture },
      uTime: sharedTime,
      uCols: { value: atlasInfo.cols },
      uRows: { value: atlasInfo.rows },
      uAspect: { value: atlasInfo.aspect },
      uWindStrength: { value: 1.0 },
      uBloomBoost: { value: 1.24 },
      uIsStem: { value: 0.0 }
    },
    vertexShader: wordVertexShader,
    fragmentShader: wordFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glowMesh.frustumCulled = false;
  glowMesh.renderOrder = 3;
  scene.add(glowMesh);

  // Fade out loader once first frame is ready
  renderer.render(scene, camera);
  requestAnimationFrame(() => loaderEl.classList.add('is-done'));

  // 7. Smooth camera preset transitions
  let targetCamPos = null;
  let targetLookAt = null;
  const presetBtns = document.querySelectorAll('[data-preset]');
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.preset;
      const preset = CAMERA_PRESETS[key];
      if (!preset) return;
      targetCamPos = preset.pos.clone();
      targetLookAt = preset.target.clone();
      presetBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  controls.addEventListener('start', () => {
    targetCamPos = null;
    targetLookAt = null;
  });

  // 8. Orbit toggle
  const orbitBtn = document.getElementById('toggle-orbit');
  orbitBtn.addEventListener('click', () => {
    controls.autoRotate = !controls.autoRotate;
    orbitBtn.classList.toggle('is-active', controls.autoRotate);
  });

  // 8B. Background audio (fool.mp3) with smooth fade-in & autoplay-unlock on first gesture
  const bgAudio = document.getElementById('bg-audio');
  const audioBtn = document.getElementById('toggle-audio');
  const TARGET_VOLUME = 0.55;
  let userMuted = false;
  let fadeTimer = null;

  const updateAudioUI = (playing) => {
    audioBtn.classList.toggle('is-active', playing);
    audioBtn.textContent = playing ? 'Audio' : 'Muted';
  };

  const fadeAudioTo = (targetVol, onDone) => {
    clearInterval(fadeTimer);
    fadeTimer = setInterval(() => {
      const diff = targetVol - bgAudio.volume;
      if (Math.abs(diff) <= 0.03) {
        bgAudio.volume = targetVol;
        clearInterval(fadeTimer);
        if (onDone) onDone();
      } else {
        bgAudio.volume = Math.max(0, Math.min(1, bgAudio.volume + Math.sign(diff) * 0.04));
      }
    }, 35);
  };

  const startBgAudio = async () => {
    if (!bgAudio || userMuted) return false;
    try {
      bgAudio.volume = 0;
      await bgAudio.play();
      fadeAudioTo(TARGET_VOLUME);
      updateAudioUI(true);
      return true;
    } catch {
      updateAudioUI(false);
      return false;
    }
  };

  const toggleBgAudio = async () => {
    if (!bgAudio) return;
    if (bgAudio.paused) {
      userMuted = false;
      await startBgAudio();
    } else {
      userMuted = true;
      updateAudioUI(false);
      fadeAudioTo(0, () => bgAudio.pause());
    }
  };

  audioBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleBgAudio();
  });

  // Attempt immediate autoplay; if blocked by browser policy, unlock on first interaction
  startBgAudio().then((started) => {
    if (started) return;
    const unlock = () => {
      if (!userMuted && bgAudio.paused) {
        startBgAudio();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  });

  // 9. Hide/Restore HUD & keyboard shortcuts (H = HUD, M = Audio)
  const hud = document.getElementById('hud');
  const hideHudBtn = document.getElementById('hide-hud');
  const restoreHudBtn = document.getElementById('restore-hud');
  const setHudHidden = (hidden) => {
    hud.classList.toggle('is-hidden', hidden);
    restoreHudBtn.classList.toggle('is-visible', hidden);
  };
  hideHudBtn.addEventListener('click', () => setHudHidden(true));
  restoreHudBtn.addEventListener('click', () => setHudHidden(false));
  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'h') {
      setHudHidden(!hud.classList.contains('is-hidden'));
    } else if (key === 'm') {
      toggleBgAudio();
    }
  });

  // 10. Live cycling phrase preview in top-left corner
  let phraseIdx = 12;
  const phraseTextEl = livePhraseEl.querySelector('.phrase-text');
  const langLabelEl = livePhraseEl.querySelector('.lang-label');
  setInterval(() => {
    livePhraseEl.style.opacity = '0';
    setTimeout(() => {
      phraseIdx = (phraseIdx + 1) % languages.length;
      const item = languages[phraseIdx];
      phraseTextEl.textContent = item.text;
      langLabelEl.textContent = item.lang;
      livePhraseEl.style.opacity = '1';
    }, 320);
  }, 2800);

  // 11. Code drawer (languageData.json / petalCoordinates.js / wordShaders.js)
  const drawer = document.getElementById('code-drawer');
  const toggleCodeBtn = document.getElementById('toggle-code');
  const closeCodeBtn = document.getElementById('close-code');
  const codeBody = document.getElementById('code-body');
  const codeMeta = document.getElementById('code-meta');
  const codeTabs = document.querySelectorAll('.code-tab');
  const sourceCache = {};

  async function loadSourceTab(file) {
    if (!sourceCache[file]) {
      const r = await fetch(`./${file}?v=9`);
      sourceCache[file] = await r.text();
    }
    const text = sourceCache[file];
    const lines = text.split('\n');
    const esc = (s) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const highlightLine = (raw) => {
      const safe = esc(raw);
      if (file.endsWith('.json')) {
        return safe
          .replace(/("(?:lang|text)")/g, '<span class="tok-key">$1</span>')
          .replace(/:\s*(".*?")/g, ': <span class="tok-str">$1</span>');
      }
      return safe
        .replace(/(\/\/.*)$/g, '<span class="tok-cmt">$1</span>')
        .replace(/\b(import|export|from|const|let|function|return|for|if|else|bool|float|vec2|vec3|vec4|uniform|varying|attribute|void)\b/g, '<span class="tok-kw">$1</span>')
        .replace(/('[^']*'|"[^"]*")/g, '<span class="tok-str">$1</span>');
    };

    codeBody.innerHTML = lines
      .map((line, i) => `<div class="code-line"><span class="ln">${i + 1}</span><span class="lc">${highlightLine(line)}</span></div>`)
      .join('');

    codeMeta.textContent =
      file === 'languageData.json'
        ? `JSON · UTF-8 · ${languages.length} languages`
        : `${file.endsWith('.js') ? 'JavaScript' : 'UTF-8'} · ${lines.length} lines`;
  }

  toggleCodeBtn.addEventListener('click', async () => {
    const opening = !drawer.classList.contains('is-open');
    drawer.classList.toggle('is-open', opening);
    toggleCodeBtn.classList.toggle('is-active', opening);
    if (opening) {
      const active = document.querySelector('.code-tab.is-active');
      await loadSourceTab(active.dataset.file);
    }
  });

  closeCodeBtn.addEventListener('click', () => {
    drawer.classList.remove('is-open');
    toggleCodeBtn.classList.remove('is-active');
  });

  codeTabs.forEach((tab) => {
    tab.addEventListener('click', async () => {
      codeTabs.forEach((t) => t.classList.toggle('is-active', t === tab));
      await loadSourceTab(tab.dataset.file);
    });
  });

  // 12. Resize handling
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  });

  // 13. Animation loop
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    sharedTime.value += dt;

    if (targetCamPos && targetLookAt) {
      camera.position.lerp(targetCamPos, 1 - Math.exp(-3.8 * dt));
      controls.target.lerp(targetLookAt, 1 - Math.exp(-3.8 * dt));
      if (
        camera.position.distanceTo(targetCamPos) < 0.02 &&
        controls.target.distanceTo(targetLookAt) < 0.02
      ) {
        targetCamPos = null;
        targetLookAt = null;
      }
    }

    controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

init().catch((err) => {
  console.error(err);
  const loaderText = document.querySelector('.loader-text');
  if (loaderText) loaderText.textContent = `Error: ${err.message}`;
});
