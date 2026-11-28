/**
 * app.js
 * Main orchestrator: Webcam + MediaPipe HandLandmarker + Three.js AR Hologram Engine + HUD + Simulation Mode.
 */

import * as THREE from 'three';
import {
  FilesetResolver,
  HandLandmarker,
} from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs';

import { DOMAINS } from './domains.js';
import { GestureEngine } from './gestures.js';
import { holoAudio } from './audio.js';

/* ============================================================================
 * I18N DICTIONARY (Arabic default + English)
 * ========================================================================== */
const I18N = {
  ar: {
    appTitle: 'مختبر الهولوغرام',
    statusInit: 'جاري تهيئة التتبع...',
    statusReady: 'التتبع نشط • الكاميرا جاهزة',
    statusSim: 'وضع المحاكاة نشط',
    infoBtn: 'معلومات',
    camBtn: 'الكاميرا',
    simBtn: 'محاكاة',
    gestureReady: 'ارفع يديك أمام الكاميرا',
    gestureCreate: '✨ تكوين هولوغرام بين اليدين',
    gestureScale: '↔️ تحكم بالمسافة والتكبير',
    gesturePinch: '👌 تبديل المجسم',
    gestureExplode: '🖐️ تفكيك هولوغرافي نشط',
    gestureFist: '✊ إخفاء وتبديد الجسيمات',
    gestureSim: '🖱️ تحكم المحاكاة النشط',
    btnBreakdown: 'تفكيك هولوغرافي',
    guideCreate: 'ضم اليدين للتكوين',
    guideScale: 'المباعدة للتكبير',
    guidePinch: 'القرص للتبديل',
    guideExplode: 'كف مفتوح للتفكيك',
    guideFist: 'قبضة للإخفاء',
    simHintText: 'وضع المحاكاة: اسحب بالماوس للتدوير • عجلة الماوس للتكبير • [Space] تكوين • [N] تبديل • [E] تفكيك • [F] إخفاء',
    startupTitle: 'تهيئة مختبر الواقع المعزز',
    startupDesc: 'يرجى السماح بالوصول إلى الكاميرا لتتبع حركة اليدين وتوليد المجسمات ثلاثية الأبعاد.',
    enableCam: 'تفعيل الكاميرا الآن',
    retryCam: 'إعادة محاولة الكاميرا',
    startSim: 'التشغيل بوضع المحاكاة (بدون كاميرا)',
    camError: 'تعذر الوصول إلى الكاميرا أو تم رفض الإذن. تأكد من السماح للكاميرا في المتصفح أو استخدم وضع المحاكاة.',
    camLoadingModel: 'تم تشغيل الكاميرا! جاري تحميل نموذج تتبع اليدين (AI)...',
  },
  en: {
    appTitle: 'AR Hologram Lab',
    statusInit: 'Initializing Tracking...',
    statusReady: 'Tracking Active • Camera Ready',
    statusSim: 'Simulation Mode Active',
    infoBtn: 'Info',
    camBtn: 'Camera',
    simBtn: 'Simulate',
    gestureReady: 'Raise your hands in front of the camera',
    gestureCreate: '✨ Forming Hologram Between Hands',
    gestureScale: '↔️ Two-Hand Scale & Position',
    gesturePinch: '👌 Switching Entity',
    gestureExplode: '🖐️ Holographic Breakdown Active',
    gestureFist: '✊ Dissipating Hologram',
    gestureSim: '🖱️ Simulation Control Active',
    btnBreakdown: 'Holo Breakdown',
    guideCreate: 'Palms Together to Form',
    guideScale: 'Spread to Scale',
    guidePinch: 'Pinch to Cycle',
    guideExplode: 'Open Palm to Explode',
    guideFist: 'Fist to Dismiss',
    simHintText: 'Sim Mode: Drag to Rotate • Scroll to Scale • [Space] Spawn • [N] Next • [E] Explode • [F] Dismiss',
    startupTitle: 'Initializing AR Hologram Lab',
    startupDesc: 'Please allow camera access to track hand gestures and project 3D holograms.',
    enableCam: 'Enable Camera Now',
    retryCam: 'Retry Camera',
    startSim: 'Launch Simulation Mode (No Camera)',
    camError: 'Camera unavailable or permission denied. Please allow camera access or use Simulation Mode.',
    camLoadingModel: 'Camera active! Loading Hand Tracking AI model...',
  },
};

/* ============================================================================
 * HAND SKELETON CONNECTIONS (MediaPipe 21 Landmarks)
 * ========================================================================== */
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

/* ============================================================================
 * DOM ELEMENTS
 * ========================================================================== */
const videoEl = document.getElementById('webcam');
const simBackdropEl = document.getElementById('sim-backdrop');
const canvasEl = document.getElementById('three-canvas');
const labelsContainer = document.getElementById('breakdown-labels');
const handCursorEl = document.getElementById('hand-cursor');
const cursorProgressEl = handCursorEl.querySelector('.cursor-progress');

const domainNavEl = document.getElementById('domain-nav');
const trackingDotEl = document.getElementById('tracking-dot');
const trackingStatusEl = document.getElementById('tracking-status');
const gestureIconEl = document.getElementById('gesture-icon');
const gestureLabelEl = document.getElementById('gesture-label');
const fpsCounterEl = document.getElementById('fps-counter');

const infoCardEl = document.getElementById('info-card');
const infoDomainEl = document.getElementById('info-domain');
const infoTitleEl = document.getElementById('info-title');
const infoClassEl = document.getElementById('info-class');
const infoFactsEl = document.getElementById('info-facts');
const entityCounterEl = document.getElementById('entity-counter');
const btnBreakdownEl = document.getElementById('btn-breakdown');

const startupOverlayEl = document.getElementById('startup-overlay');
const startupMsgEl = document.getElementById('startup-message');
const btnRetryCam = document.getElementById('btn-retry-cam');
const btnStartSim = document.getElementById('btn-start-sim');
const btnCloseStartup = document.getElementById('btn-close-startup');
const btnCamera = document.getElementById('btn-camera');
const btnToggleInfo = document.getElementById('btn-toggle-info');
const btnHideInfo = document.getElementById('btn-hide-info');
const btnSimMode = document.getElementById('btn-sim-mode');
const simHintEl = document.getElementById('sim-hint');
const btnAudio = document.getElementById('btn-audio');
const audioIconEl = document.getElementById('audio-icon');
const btnLang = document.getElementById('btn-lang');
const langLabelEl = document.getElementById('lang-label');

/* ============================================================================
 * APPLICATION STATE
 * ========================================================================== */
const state = {
  lang: 'ar',
  simMode: false,
  cameraReady: false,
  handLandmarker: null,
  lastVideoTime: -1,

  domainIdx: 0,
  entityIdx: 0,
  hologramVisible: false,
  infoCardOpen: false,
  breakdownActive: false,
  breakdownProgress: 0,

  // Smooth interpolation targets
  targetPos: new THREE.Vector3(0, 0, 0),
  targetScale: 1.0,
  targetRot: new THREE.Euler(0.15, 0, 0),
  handDeltaY: 0,
  prevMidY: 0.5,

  // Air-tap hover dwell state
  hoveredPill: null,
  hoverStartMs: 0,
  dwellDurationMs: 650,

  // Simulation mouse drag
  isDragging: false,
  lastMouse: { x: 0, y: 0 },
};

const gestureEngine = new GestureEngine();

/* ============================================================================
 * THREE.JS SCENE SETUP
 * ========================================================================== */
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 5.5);

const renderer = new THREE.WebGLRenderer({
  canvas: canvasEl,
  alpha: true,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

// Lighting
scene.add(new THREE.AmbientLight(0xffffff, 0.75));
const dirLight = new THREE.DirectionalLight(0x38efff, 1.4);
dirLight.position.set(3, 5, 4);
scene.add(dirLight);
const rimLight = new THREE.PointLight(0xa855f7, 1.8, 12);
rimLight.position.set(-3, -2, 3);
scene.add(rimLight);

// Hologram Root Group
const hologramRoot = new THREE.Group();
hologramRoot.visible = false;
scene.add(hologramRoot);

// Subtle Energy Ring Aura under hologram
const auraGeo = new THREE.RingGeometry(0.95, 1.02, 64);
const auraMat = new THREE.MeshBasicMaterial({
  color: 0x38efff,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.35,
});
const auraRing = new THREE.Mesh(auraGeo, auraMat);
auraRing.rotation.x = Math.PI / 2;
auraRing.position.y = -1.05;
hologramRoot.add(auraRing);

let activeEntityInstance = null;
let activeLabels = [];

/* ============================================================================
 * HAND SKELETON VISUALIZER (2 HANDS)
 * ========================================================================== */
function createHandVisualizer() {
  const linePositions = new Float32Array(HAND_CONNECTIONS.length * 2 * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x38efff,
    transparent: true,
    opacity: 0.72,
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);

  const jointPositions = new Float32Array(21 * 3);
  const jointGeo = new THREE.BufferGeometry();
  jointGeo.setAttribute('position', new THREE.BufferAttribute(jointPositions, 3));
  const jointMat = new THREE.PointsMaterial({
    color: 0x10f5a8,
    size: 0.085,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
  });
  const joints = new THREE.Points(jointGeo, jointMat);

  const group = new THREE.Group();
  group.add(lines, joints);
  group.visible = false;
  scene.add(group);
  return { group, lines, joints };
}

const handVisualizers = [createHandVisualizer(), createHandVisualizer()];

/* ============================================================================
 * TWO-HAND ENERGY TETHER & PALM CORES
 * ========================================================================== */
const tetherCount = 36;
const tetherPos = new Float32Array(tetherCount * 3);
const tetherGeo = new THREE.BufferGeometry();
tetherGeo.setAttribute('position', new THREE.BufferAttribute(tetherPos, 3));
const tetherMat = new THREE.PointsMaterial({
  color: 0x38efff,
  size: 0.09,
  transparent: true,
  opacity: 0.88,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const energyTether = new THREE.Points(tetherGeo, tetherMat);
energyTether.visible = false;
scene.add(energyTether);

function updateEnergyTether(palms, elapsed) {
  if (!palms || palms.length < 2) {
    energyTether.visible = false;
    return;
  }
  energyTether.visible = true;
  const p1 = normalizedToWorld(palms[0].x, palms[0].y, palms[0].z);
  const p2 = normalizedToWorld(palms[1].x, palms[1].y, palms[1].z);
  const arr = energyTether.geometry.attributes.position.array;
  for (let i = 0; i < tetherCount; i++) {
    const t = i / (tetherCount - 1);
    const arc = Math.sin(t * Math.PI) * Math.sin(elapsed * 8 + t * 10) * 0.08;
    arr[i * 3] = THREE.MathUtils.lerp(p1.x, p2.x, t);
    arr[i * 3 + 1] = THREE.MathUtils.lerp(p1.y, p2.y, t) + arc;
    arr[i * 3 + 2] = THREE.MathUtils.lerp(p1.z, p2.z, t);
  }
  energyTether.geometry.attributes.position.needsUpdate = true;
}

/**
 * Convert normalized mirrored screen coordinates [0..1] to 3D world coords at z=0 plane.
 */
function normalizedToWorld(nx, ny, nz = 0) {
  const vFov = (camera.fov * Math.PI) / 180;
  const heightAtZ = 2 * Math.tan(vFov / 2) * camera.position.z;
  const widthAtZ = heightAtZ * camera.aspect;
  return new THREE.Vector3(
    (nx - 0.5) * widthAtZ,
    (0.5 - ny) * heightAtZ,
    -nz * 2.2
  );
}

function updateHandSkeletons(landmarksList) {
  handVisualizers.forEach((vis, hIdx) => {
    const lm = landmarksList && landmarksList[hIdx];
    if (!lm) {
      vis.group.visible = false;
      return;
    }
    vis.group.visible = true;

    const jointArr = vis.joints.geometry.attributes.position.array;
    const worldPts = [];
    for (let i = 0; i < 21; i++) {
      const p = normalizedToWorld(1 - lm[i].x, lm[i].y, lm[i].z || 0);
      worldPts.push(p);
      jointArr[i * 3] = p.x;
      jointArr[i * 3 + 1] = p.y;
      jointArr[i * 3 + 2] = p.z;
    }
    vis.joints.geometry.attributes.position.needsUpdate = true;

    const lineArr = vis.lines.geometry.attributes.position.array;
    HAND_CONNECTIONS.forEach(([a, b], cIdx) => {
      const pa = worldPts[a];
      const pb = worldPts[b];
      lineArr[cIdx * 6] = pa.x;
      lineArr[cIdx * 6 + 1] = pa.y;
      lineArr[cIdx * 6 + 2] = pa.z;
      lineArr[cIdx * 6 + 3] = pb.x;
      lineArr[cIdx * 6 + 4] = pb.y;
      lineArr[cIdx * 6 + 5] = pb.z;
    });
    vis.lines.geometry.attributes.position.needsUpdate = true;
  });
}

/* ============================================================================
 * PARTICLE DISSIPATION EFFECT
 * ========================================================================== */
const bursts = [];
function spawnDissipationBurst(origin) {
  const count = 240;
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = origin.x + (Math.random() - 0.5) * 0.4;
    pos[i * 3 + 1] = origin.y + (Math.random() - 0.5) * 0.4;
    pos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.4;

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const speed = 1.5 + Math.random() * 2.5;
    vel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
    vel[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed;
    vel[i * 3 + 2] = Math.cos(phi) * speed;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0x38efff,
    size: 0.06,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  bursts.push({ pts, vel, life: 1.0 });
}

/* ============================================================================
 * DOMAIN & ENTITY MANAGEMENT
 * ========================================================================== */
function renderDomainPills() {
  domainNavEl.innerHTML = '';
  DOMAINS.forEach((dom, idx) => {
    const btn = document.createElement('button');
    btn.className = `domain-pill ${idx === state.domainIdx ? 'active' : ''}`;
    btn.dataset.domainIdx = idx;
    btn.innerHTML = `<span>${dom.icon}</span><span>${dom.name[state.lang]}</span>`;
    btn.addEventListener('click', () => selectDomain(idx));
    domainNavEl.appendChild(btn);
  });
}

function loadEntity(domainIdx, entityIdx, autoShow = true) {
  if (activeEntityInstance) {
    hologramRoot.remove(activeEntityInstance.group);
    activeEntityInstance = null;
  }
  labelsContainer.innerHTML = '';
  activeLabels = [];

  const domain = DOMAINS[domainIdx];
  const entity = domain.entities[entityIdx];
  activeEntityInstance = entity.build(THREE);
  hologramRoot.add(activeEntityInstance.group);

  // Create DOM breakdown labels
  activeEntityInstance.labels.forEach((lbl) => {
    const el = document.createElement('div');
    el.className = 'holo-label hidden';
    el.textContent = lbl[state.lang];
    labelsContainer.appendChild(el);
    activeLabels.push({ el, anchor: lbl.anchor, data: lbl });
  });

  if (autoShow) {
    showHologram();
  }
  updateInfoCard();
}

function setInfoCardOpen(open) {
  state.infoCardOpen = open;
  if (open && state.hologramVisible) {
    infoCardEl.classList.remove('hidden');
    btnToggleInfo.classList.add('active');
  } else {
    infoCardEl.classList.add('hidden');
    btnToggleInfo.classList.remove('active');
  }
}

function showHologram() {
  if (!state.hologramVisible) {
    state.hologramVisible = true;
    hologramRoot.visible = true;
    hologramRoot.scale.setScalar(0.05);
    holoAudio.playSpawn();
  }
  setInfoCardOpen(state.infoCardOpen);
}

function dismissHologram() {
  if (state.hologramVisible) {
    spawnDissipationBurst(hologramRoot.position);
    holoAudio.playDissipate();
  }
  state.hologramVisible = false;
  state.breakdownActive = false;
  hologramRoot.visible = false;
  infoCardEl.classList.add('hidden');
  btnToggleInfo.classList.remove('active');
  labelsContainer.querySelectorAll('.holo-label').forEach((el) => el.classList.add('hidden'));
  btnBreakdownEl.classList.remove('active');
}

function selectDomain(idx) {
  if (idx === state.domainIdx && state.hologramVisible) return;
  state.domainIdx = idx;
  state.entityIdx = 0;
  holoAudio.playSelect();
  renderDomainPills();
  loadEntity(state.domainIdx, state.entityIdx, true);
}

function cycleEntity(dir = 1) {
  const entities = DOMAINS[state.domainIdx].entities;
  state.entityIdx = (state.entityIdx + dir + entities.length) % entities.length;
  holoAudio.playMorph();
  loadEntity(state.domainIdx, state.entityIdx, true);
}

function updateInfoCard() {
  const domain = DOMAINS[state.domainIdx];
  const entity = domain.entities[state.entityIdx];
  infoDomainEl.textContent = `${domain.icon} ${domain.name[state.lang]}`;
  infoTitleEl.textContent = entity.name[state.lang];
  infoClassEl.textContent = entity.classification[state.lang];
  entityCounterEl.textContent = `${state.entityIdx + 1} / ${domain.entities.length}`;

  infoFactsEl.innerHTML = '';
  entity.facts[state.lang].forEach((fact) => {
    const li = document.createElement('li');
    li.textContent = fact;
    infoFactsEl.appendChild(li);
  });

  // Update breakdown label texts if language changed
  activeLabels.forEach((item) => {
    item.el.textContent = item.data[state.lang];
  });
}

/* ============================================================================
 * AIR-TAP HAND CURSOR FOR TOP DOMAIN PILLS
 * ========================================================================== */
function updateAirTapCursor(pointer, pinchTriggered, nowMs) {
  if (!pointer || state.simMode) {
    handCursorEl.classList.add('hidden');
    return;
  }
  const sx = pointer.x * window.innerWidth;
  const sy = pointer.y * window.innerHeight;
  handCursorEl.classList.remove('hidden');
  handCursorEl.style.left = `${sx}px`;
  handCursorEl.style.top = `${sy}px`;

  // Check collision with domain pills
  let hitPill = null;
  const pills = domainNavEl.querySelectorAll('.domain-pill');
  pills.forEach((pill) => {
    const rect = pill.getBoundingClientRect();
    const inside = sx >= rect.left && sx <= rect.right && sy >= rect.top && sy <= rect.bottom;
    pill.classList.toggle('air-hover', inside);
    if (inside) hitPill = pill;
  });

  if (hitPill) {
    if (state.hoveredPill !== hitPill) {
      state.hoveredPill = hitPill;
      state.hoverStartMs = nowMs;
    }
    const elapsed = nowMs - state.hoverStartMs;
    const progress = Math.min(elapsed / state.dwellDurationMs, 1);
    cursorProgressEl.style.strokeDashoffset = `${125.6 * (1 - progress)}`;

    if (progress >= 1 || pinchTriggered) {
      const idx = Number(hitPill.dataset.domainIdx);
      selectDomain(idx);
      state.hoverStartMs = nowMs + 800; // cooldown
    }
  } else {
    state.hoveredPill = null;
    cursorProgressEl.style.strokeDashoffset = '125.6';
  }
}

/* ============================================================================
 * I18N & UI CONTROLS
 * ========================================================================== */
function applyLanguage() {
  const dict = I18N[state.lang];
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  langLabelEl.textContent = state.lang === 'ar' ? 'EN' : 'AR';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });

  if (state.simMode) trackingStatusEl.textContent = dict.statusSim;
  else if (state.cameraReady) trackingStatusEl.textContent = dict.statusReady;

  renderDomainPills();
  updateInfoCard();
}

btnLang.addEventListener('click', () => {
  state.lang = state.lang === 'ar' ? 'en' : 'ar';
  applyLanguage();
});

btnAudio.addEventListener('click', () => {
  const muted = holoAudio.toggleMute();
  audioIconEl.textContent = muted ? '🔇' : '🔊';
});

document.getElementById('btn-prev-entity').addEventListener('click', () => cycleEntity(-1));
document.getElementById('btn-next-entity').addEventListener('click', () => cycleEntity(1));
btnBreakdownEl.addEventListener('click', () => {
  state.breakdownActive = !state.breakdownActive;
  btnBreakdownEl.classList.toggle('active', state.breakdownActive);
  if (state.breakdownActive) holoAudio.playExplode();
});
btnToggleInfo.addEventListener('click', () => {
  setInfoCardOpen(!state.infoCardOpen);
});
btnHideInfo.addEventListener('click', () => {
  setInfoCardOpen(false);
});

/* ============================================================================
 * SIMULATION MODE (NO WEBCAM FALLBACK / DEBUG)
 * ========================================================================== */
function enableSimMode() {
  state.simMode = true;
  startupOverlayEl.classList.add('hidden');
  videoEl.classList.add('hidden');
  simBackdropEl.classList.remove('hidden');
  simHintEl.classList.remove('hidden');
  btnSimMode.classList.add('active');
  btnCamera.classList.remove('active');
  energyTether.visible = false;
  trackingDotEl.classList.add('active');
  trackingStatusEl.textContent = I18N[state.lang].statusSim;
  gestureIconEl.textContent = '🖱️';
  gestureLabelEl.textContent = I18N[state.lang].gestureSim;
  handVisualizers.forEach((v) => (v.group.visible = false));
  state.targetPos.set(0, 0, 0);
  showHologram();
}

function disableSimMode() {
  state.simMode = false;
  simBackdropEl.classList.add('hidden');
  simHintEl.classList.add('hidden');
  btnSimMode.classList.remove('active');
  if (state.cameraReady) {
    videoEl.classList.remove('hidden');
    trackingStatusEl.textContent = I18N[state.lang].statusReady;
  } else {
    initCameraAndMediaPipe();
  }
}

btnSimMode.addEventListener('click', () => {
  if (state.simMode) disableSimMode();
  else enableSimMode();
});
btnCamera.addEventListener('click', () => {
  if (state.simMode) disableSimMode();
  else initCameraAndMediaPipe();
});
btnStartSim.addEventListener('click', enableSimMode);
btnRetryCam.addEventListener('click', () => initCameraAndMediaPipe());
btnCloseStartup.addEventListener('click', () => startupOverlayEl.classList.add('hidden'));

// Mouse & Keyboard controls for Simulation Mode
canvasEl.addEventListener('pointerdown', (e) => {
  if (!state.simMode) return;
  state.isDragging = true;
  state.lastMouse = { x: e.clientX, y: e.clientY };
});
window.addEventListener('pointermove', (e) => {
  if (!state.simMode || !state.isDragging) return;
  const dx = e.clientX - state.lastMouse.x;
  const dy = e.clientY - state.lastMouse.y;
  state.targetRot.y += dx * 0.008;
  state.targetRot.x += dy * 0.008;
  state.lastMouse = { x: e.clientX, y: e.clientY };
});
window.addEventListener('pointerup', () => {
  state.isDragging = false;
});
canvasEl.addEventListener(
  'wheel',
  (e) => {
    if (!state.simMode) return;
    e.preventDefault();
    state.targetScale = Math.max(0.45, Math.min(2.4, state.targetScale - e.deltaY * 0.001));
  },
  { passive: false }
);

window.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '4') {
    selectDomain(Number(e.key) - 1);
  } else if (e.code === 'Space') {
    e.preventDefault();
    if (state.hologramVisible) dismissHologram();
    else showHologram();
  } else if (e.key.toLowerCase() === 'n') {
    cycleEntity(1);
  } else if (e.key.toLowerCase() === 'p') {
    cycleEntity(-1);
  } else if (e.key.toLowerCase() === 'e') {
    state.breakdownActive = !state.breakdownActive;
    btnBreakdownEl.classList.toggle('active', state.breakdownActive);
    if (state.breakdownActive) holoAudio.playExplode();
  } else if (e.key.toLowerCase() === 'f') {
    dismissHologram();
  } else if (e.key.toLowerCase() === 'm') {
    if (state.simMode) disableSimMode();
    else enableSimMode();
  }
});

/* ============================================================================
 * WEBCAM & MEDIAPIPE INITIALIZATION
 * ========================================================================== */
async function initCameraAndMediaPipe() {
  state.simMode = false;
  simBackdropEl.classList.add('hidden');
  simHintEl.classList.add('hidden');
  videoEl.classList.remove('hidden');
  btnSimMode.classList.remove('active');
  btnCamera.classList.add('active');

  startupOverlayEl.classList.remove('hidden');
  startupMsgEl.textContent = I18N[state.lang].startupDesc;

  try {
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: false,
      });
    } catch {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }
    videoEl.srcObject = stream;
    await videoEl.play();
    state.cameraReady = true;

    if (!state.handLandmarker) {
      startupMsgEl.textContent = I18N[state.lang].camLoadingModel;
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );
      const modelUrl =
        'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
      try {
        state.handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: modelUrl, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numHands: 2,
        });
      } catch (gpuErr) {
        console.warn('GPU delegate unavailable, falling back to CPU:', gpuErr);
        state.handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
          runningMode: 'VIDEO',
          numHands: 2,
        });
      }
    }

    trackingDotEl.classList.add('active');
    trackingStatusEl.textContent = I18N[state.lang].statusReady;
    startupOverlayEl.classList.add('hidden');
  } catch (err) {
    console.warn('Camera/MediaPipe init failed:', err);
    state.cameraReady = false;
    startupMsgEl.textContent = I18N[state.lang].camError;
    btnRetryCam.classList.remove('hidden');
  }
}

/* ============================================================================
 * MAIN 60 FPS RENDER & TRACKING LOOP
 * ========================================================================== */
let prevTime = performance.now();
let fpsFrames = 0;
let fpsLastTime = prevTime;
let wasOpenPalm = false;

function updateBreakdownLabels() {
  if (!state.hologramVisible || state.breakdownProgress < 0.25) {
    activeLabels.forEach((l) => l.el.classList.add('hidden'));
    return;
  }

  const tempVec = new THREE.Vector3();
  activeLabels.forEach((item) => {
    tempVec.copy(item.anchor);
    hologramRoot.localToWorld(tempVec);
    tempVec.project(camera);

    if (tempVec.z > 1) {
      item.el.classList.add('hidden');
      return;
    }

    const x = (tempVec.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-tempVec.y * 0.5 + 0.5) * window.innerHeight;
    item.el.classList.remove('hidden');
    item.el.style.left = `${x}px`;
    item.el.style.top = `${y}px`;
    item.el.style.opacity = `${Math.min(1, state.breakdownProgress * 1.4)}`;
  });
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;
  const elapsed = now / 1000;

  // FPS counter
  fpsFrames++;
  if (now - fpsLastTime >= 500) {
    const fps = Math.round((fpsFrames * 1000) / (now - fpsLastTime));
    fpsCounterEl.textContent = `${fps} FPS`;
    fpsFrames = 0;
    fpsLastTime = now;
  }

  // Hand Tracking Inference
  if (!state.simMode && state.cameraReady && state.handLandmarker && videoEl.readyState >= 2) {
    if (videoEl.currentTime !== state.lastVideoTime) {
      state.lastVideoTime = videoEl.currentTime;
      const results = state.handLandmarker.detectForVideo(videoEl, now);
      const landmarks = results.landmarks || [];

      updateHandSkeletons(landmarks);
      const g = gestureEngine.process(landmarks, now);
      updateEnergyTether(g.palms, elapsed);
      updateAirTapCursor(g.pointer, g.pinchTriggered, now);

      const dict = I18N[state.lang];
      if (g.handsCount === 0) {
        gestureIconEl.textContent = '✨';
        gestureLabelEl.textContent = dict.gestureReady;
      } else {
        if (g.midpoint) {
          const worldMid = normalizedToWorld(g.midpoint.x, g.midpoint.y, g.midpoint.z);
          state.targetPos.copy(worldMid);
          state.handDeltaY = state.prevMidY - g.midpoint.y;
          state.prevMidY = g.midpoint.y;
        }
        if (g.handsCount >= 2) {
          state.targetScale = g.scaleFactor;
        }
        if (g.rotation) {
          state.targetRot.set(g.rotation.x, g.rotation.y, g.rotation.z);
        }

        if (g.pose === 'FIST_DISMISS') {
          gestureIconEl.textContent = '✊';
          gestureLabelEl.textContent = dict.gestureFist;
          dismissHologram();
        } else if (g.pose === 'PINCH_MORPH') {
          gestureIconEl.textContent = '👌';
          gestureLabelEl.textContent = dict.gesturePinch;
          if (!state.hoveredPill) cycleEntity(1);
        } else if (g.pose === 'ENERGY_SPHERE_CREATE' || g.pose === 'TWO_HAND_CONTROL') {
          gestureIconEl.textContent = g.pose === 'ENERGY_SPHERE_CREATE' ? '🤲' : '↔️';
          gestureLabelEl.textContent =
            g.pose === 'ENERGY_SPHERE_CREATE' ? dict.gestureCreate : dict.gestureScale;
          showHologram();
        }

        if (g.isOpenPalm) {
          gestureIconEl.textContent = '🖐️';
          gestureLabelEl.textContent = dict.gestureExplode;
          if (!wasOpenPalm) holoAudio.playExplode();
          state.breakdownActive = true;
          btnBreakdownEl.classList.add('active');
        } else if (wasOpenPalm && !state.simMode) {
          state.breakdownActive = false;
          btnBreakdownEl.classList.remove('active');
        }
        wasOpenPalm = g.isOpenPalm;
      }
    }
  }

  // Smooth Lerp for Hologram Transform
  const lerpFactor = 1 - Math.exp(-10 * dt);
  if (state.hologramVisible) {
    hologramRoot.position.lerp(state.targetPos, lerpFactor);
    const s = THREE.MathUtils.lerp(hologramRoot.scale.x, state.targetScale, lerpFactor);
    hologramRoot.scale.setScalar(s);

    hologramRoot.rotation.x = THREE.MathUtils.lerp(hologramRoot.rotation.x, state.targetRot.x, lerpFactor);
    hologramRoot.rotation.y = THREE.MathUtils.lerp(hologramRoot.rotation.y, state.targetRot.y, lerpFactor);
    hologramRoot.rotation.z = THREE.MathUtils.lerp(hologramRoot.rotation.z, state.targetRot.z, lerpFactor);
  }

  // Smooth Breakdown Progress
  const targetBreakdown = state.breakdownActive ? 1 : 0;
  state.breakdownProgress = THREE.MathUtils.lerp(state.breakdownProgress, targetBreakdown, lerpFactor);

  if (activeEntityInstance && state.hologramVisible) {
    activeEntityInstance.update(dt, elapsed, state.breakdownProgress, state.handDeltaY);
    auraRing.rotation.z += dt * 0.6;
  }

  // Update Particle Dissipation Bursts
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i];
    b.life -= dt * 1.4;
    if (b.life <= 0) {
      scene.remove(b.pts);
      b.pts.geometry.dispose();
      b.pts.material.dispose();
      bursts.splice(i, 1);
      continue;
    }
    const pos = b.pts.geometry.attributes.position.array;
    for (let j = 0; j < pos.length; j += 3) {
      pos[j] += b.vel[j] * dt;
      pos[j + 1] += b.vel[j + 1] * dt;
      pos[j + 2] += b.vel[j + 2] * dt;
    }
    b.pts.geometry.attributes.position.needsUpdate = true;
    b.pts.material.opacity = b.life;
  }

  updateBreakdownLabels();
  renderer.render(scene, camera);
}

/* ============================================================================
 * WINDOW RESIZE & BOOTSTRAP
 * ========================================================================== */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Initialize UI, first entity (immediately visible), and start AR loop
renderDomainPills();
loadEntity(0, 0, true);
applyLanguage();
simBackdropEl.classList.remove('hidden');
initCameraAndMediaPipe();
requestAnimationFrame(animate);
