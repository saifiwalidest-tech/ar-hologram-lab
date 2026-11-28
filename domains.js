/**
 * domains.js
 * Modular Domain Registry & Procedural 3D Hologram Generators (Three.js).
 * Zero external .glb/.png assets required — 100% procedural geometries, shaders, and particle systems.
 */

import * as THREE from 'three';

function makeGlowMaterial(colorHex, opacity = 0.85, wireframe = false) {
  return new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.55,
    transparent: true,
    opacity,
    wireframe,
  });
}

function makeAdditiveParticles(positions, colors, size = 0.045) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

function makeAmbientAura(colorHex, count = 180, radius = 1.65) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const c = new THREE.Color(colorHex);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = radius * (0.55 + Math.random() * 0.65);
    pos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    pos[i * 3 + 1] = Math.cos(phi) * r;
    pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  return makeAdditiveParticles(pos, col, 0.028);
}

/* ============================================================================
 * 1. ASTRONOMY BUILDERS (Inspired by Solar-System-AR & Sorcha)
 * ========================================================================== */

function buildObservableUniverse() {
  const group = new THREE.Group();

  // Layer 1: Inner Earth + Solar System core
  const innerCore = new THREE.Group();
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 24, 24),
    makeGlowMaterial(0xfbbf24, 1.0)
  );
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 16, 16),
    makeGlowMaterial(0x38bdf8, 1.0)
  );
  earth.position.set(0.32, 0, 0);
  const earthOrbit = new THREE.Mesh(
    new THREE.RingGeometry(0.315, 0.325, 48),
    new THREE.MeshBasicMaterial({ color: 0x38efff, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
  );
  earthOrbit.rotation.x = Math.PI / 2;
  innerCore.add(sun, earth, earthOrbit);
  group.add(innerCore);

  // Layer 2: Milky Way Spiral Galaxy
  const mwCount = 2400;
  const mwPos = new Float32Array(mwCount * 3);
  const mwCol = new Float32Array(mwCount * 3);
  const cIn = new THREE.Color(0xfef08a);
  const cMid = new THREE.Color(0xa855f7);
  const cOut = new THREE.Color(0x38efff);
  for (let i = 0; i < mwCount; i++) {
    const r = Math.pow(Math.random(), 1.3) * 1.15;
    const arm = ((i % 4) / 4) * Math.PI * 2;
    const spin = r * 3.1;
    const scatter = (Math.random() - 0.5) * (0.16 + r * 0.12);
    mwPos[i * 3] = Math.cos(arm + spin) * r + scatter;
    mwPos[i * 3 + 1] = (Math.random() - 0.5) * 0.12 * (1 - r / 1.3);
    mwPos[i * 3 + 2] = Math.sin(arm + spin) * r + scatter;
    const c = cIn.clone().lerp(cMid, Math.min(r / 0.7, 1)).lerp(cOut, r / 1.15);
    mwCol[i * 3] = c.r;
    mwCol[i * 3 + 1] = c.g;
    mwCol[i * 3 + 2] = c.b;
  }
  const milkyWay = makeAdditiveParticles(mwPos, mwCol, 0.03);
  group.add(milkyWay);

  // Layer 3: Hundreds of Galaxies (Virgo Supercluster & Local Group)
  const galCount = 900;
  const galPos = new Float32Array(galCount * 3);
  const galCol = new Float32Array(galCount * 3);
  const nodes = [];
  for (let i = 0; i < galCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 0.55 + Math.pow(Math.random(), 0.75) * 1.35;
    const x = Math.sin(phi) * Math.cos(theta) * r;
    const y = Math.cos(phi) * r;
    const z = Math.sin(phi) * Math.sin(theta) * r;
    galPos[i * 3] = x;
    galPos[i * 3 + 1] = y;
    galPos[i * 3 + 2] = z;
    if (i < 90) nodes.push(new THREE.Vector3(x, y, z));

    const c = new THREE.Color().setHSL(0.52 + Math.random() * 0.28, 0.9, 0.68);
    galCol[i * 3] = c.r;
    galCol[i * 3 + 1] = c.g;
    galCol[i * 3 + 2] = c.b;
  }
  const galaxiesField = makeAdditiveParticles(galPos, galCol, 0.055);
  group.add(galaxiesField);

  // Layer 4: Cosmic Web Filaments connecting Galaxy Superclusters
  const webPts = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (nodes[i].distanceTo(nodes[j]) < 0.78) {
        webPts.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
      }
    }
  }
  const webGeo = new THREE.BufferGeometry();
  webGeo.setAttribute('position', new THREE.Float32BufferAttribute(webPts, 3));
  const webMat = new THREE.LineBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
  });
  const cosmicWeb = new THREE.LineSegments(webGeo, webMat);
  group.add(cosmicWeb);

  // Layer 5: Observable Universe Horizon Sphere (93 Billion Light-Years)
  const horizon = new THREE.Mesh(
    new THREE.SphereGeometry(1.95, 28, 28),
    makeGlowMaterial(0x38efff, 0.14, true)
  );
  group.add(horizon);

  const labels = [
    { anchor: new THREE.Vector3(0, 0.22, 0), ar: 'النظام الشمسي ودرب التبانة', en: 'Solar System & Milky Way' },
    { anchor: new THREE.Vector3(1.15, 0.45, 0), ar: 'العناقيد المجرية والشبكة الكونية', en: 'Galaxy Superclusters & Cosmic Web' },
    { anchor: new THREE.Vector3(0, 1.95, 0), ar: 'أفق الكون المرئي (93 مليار سنة ضوئية)', en: 'Observable Universe Horizon (93B ly)' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      // Smooth continuous dive-in / zoom-out cycle + manual breakdown boost
      const cycle = Math.sin(elapsed * 0.55) * 0.5 + 0.5; // 0 (deep inside) -> 1 (full universe)
      const zoomOut = Math.min(1, cycle * 0.78 + breakdown * 0.65);

      // Rotate galaxies & cosmic web
      innerCore.rotation.y += dt * 1.4;
      earth.position.set(Math.cos(elapsed * 2.2) * 0.32, 0, Math.sin(elapsed * 2.2) * 0.32);
      milkyWay.rotation.y += dt * 0.35;
      galaxiesField.rotation.y += dt * 0.08;
      cosmicWeb.rotation.y += dt * 0.08;
      horizon.rotation.y -= dt * 0.05;

      // Scale transitions simulating entering (zooming in) & exiting (zooming out)
      const coreScale = THREE.MathUtils.lerp(2.3, 0.28, zoomOut);
      innerCore.scale.setScalar(coreScale);

      const mwScale = THREE.MathUtils.lerp(1.55, 0.42, zoomOut);
      milkyWay.scale.setScalar(mwScale);
      milkyWay.material.opacity = THREE.MathUtils.lerp(0.95, 0.45, zoomOut);

      const univScale = THREE.MathUtils.lerp(2.6, 0.92, zoomOut);
      galaxiesField.scale.setScalar(univScale);
      cosmicWeb.scale.setScalar(univScale);
      horizon.scale.setScalar(THREE.MathUtils.lerp(2.4, 0.96, zoomOut));

      galaxiesField.material.opacity = THREE.MathUtils.lerp(0.25, 0.95, zoomOut);
      webMat.opacity = THREE.MathUtils.lerp(0.06, 0.42, zoomOut);
    },
  };
}

function buildSolarSystem() {
  const group = new THREE.Group();

  // Glowing Sun Core
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 32, 32),
    makeGlowMaterial(0xfbbf24, 0.98)
  );
  group.add(sun);

  const planets = [
    { r: 0.55, size: 0.055, color: 0x94a3b8, speed: 2.6, ar: 'عطارد', en: 'Mercury' },
    { r: 0.78, size: 0.085, color: 0xfde047, speed: 1.9, ar: 'الزهرة', en: 'Venus' },
    { r: 1.05, size: 0.095, color: 0x38bdf8, speed: 1.4, ar: 'الأرض', en: 'Earth' },
    { r: 1.32, size: 0.075, color: 0xf87171, speed: 1.05, ar: 'المريخ', en: 'Mars' },
    { r: 1.68, size: 0.16, color: 0xfdba74, speed: 0.65, ar: 'المشتري', en: 'Jupiter' },
  ];

  const orbiters = planets.map((p, idx) => {
    const orbit = new THREE.Mesh(
      new THREE.RingGeometry(p.r - 0.008, p.r + 0.008, 64),
      new THREE.MeshBasicMaterial({
        color: 0x38efff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.32,
      })
    );
    orbit.rotation.x = Math.PI / 2;
    group.add(orbit);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(p.size, 20, 20),
      makeGlowMaterial(p.color, 0.95)
    );
    group.add(mesh);
    return { ...p, mesh, orbit, phase: idx * 1.3 };
  });

  const stardust = makeAmbientAura(0x38efff, 220, 1.9);
  group.add(stardust);
  group.rotation.x = 0.42;

  const labels = [
    { anchor: new THREE.Vector3(0, 0.45, 0), ar: 'الشمس (مركز الجاذبية)', en: 'The Sun (Gravity Core)' },
    { anchor: new THREE.Vector3(1.05, 0.25, 0), ar: 'مدارات الكواكب الصخرية', en: 'Planetary Orbits' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      sun.rotation.y += dt * 0.4;
      stardust.rotation.y += dt * 0.08;
      const spread = 1 + breakdown * 0.28;
      orbiters.forEach((o) => {
        const a = elapsed * o.speed + o.phase;
        const r = o.r * spread;
        o.mesh.position.set(Math.cos(a) * r, breakdown * 0.08 * Math.sin(a * 2), Math.sin(a) * r);
        o.orbit.scale.setScalar(spread);
      });
    },
  };
}

function buildSaturn() {
  const group = new THREE.Group();

  // Planet core with banded shader
  const planetGeo = new THREE.SphereGeometry(0.68, 48, 48);
  const planetMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      void main() {
        float bands = sin(vUv.y * 28.0 + sin(vUv.x * 6.0 + uTime * 0.4) * 0.4) * 0.5 + 0.5;
        vec3 colA = vec3(0.92, 0.78, 0.52);
        vec3 colB = vec3(0.65, 0.48, 0.30);
        vec3 base = mix(colB, colA, bands);
        float rim = pow(1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 2.5);
        vec3 glow = base + vec3(0.25, 0.85, 1.0) * rim * 0.65;
        gl_FragColor = vec4(glow, 0.95);
      }
    `,
    transparent: true,
  });
  const planet = new THREE.Mesh(planetGeo, planetMat);
  group.add(planet);

  // Procedural Particle Rings with Cassini Division
  const ringCount = 3200;
  const positions = new Float32Array(ringCount * 3);
  const colors = new Float32Array(ringCount * 3);
  const baseRadii = new Float32Array(ringCount);
  const angles = new Float32Array(ringCount);

  for (let i = 0; i < ringCount; i++) {
    let r = 0.95 + Math.random() * 0.85;
    if (r > 1.32 && r < 1.42) r += 0.14; // Cassini division gap
    const a = Math.random() * Math.PI * 2;
    baseRadii[i] = r;
    angles[i] = a;

    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 0.03;
    positions[i * 3 + 2] = Math.sin(a) * r;

    const c = new THREE.Color().setHSL(0.11 + Math.random() * 0.08, 0.7, 0.68);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const rings = makeAdditiveParticles(positions, colors, 0.032);
  rings.rotation.z = 0.38;
  rings.rotation.x = 0.25;
  group.add(rings);

  const labels = [
    { anchor: new THREE.Vector3(0, 0.85, 0), ar: 'الغلاف الغازي (هيدروجين وهيليوم)', en: 'Gas Envelope (H₂ & He)' },
    { anchor: new THREE.Vector3(1.45, 0.2, 0), ar: 'حلقات زحل الجليدية', en: 'Icy Planetary Rings' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      planetMat.uniforms.uTime.value = elapsed;
      planet.rotation.y += dt * 0.35;
      rings.rotation.y += dt * 0.18;

      const posAttr = rings.geometry.attributes.position;
      const spread = 1 + breakdown * 0.45;
      for (let i = 0; i < ringCount; i++) {
        const r = baseRadii[i] * spread;
        const a = angles[i];
        posAttr.array[i * 3] = Math.cos(a) * r;
        posAttr.array[i * 3 + 2] = Math.sin(a) * r;
      }
      posAttr.needsUpdate = true;
    },
  };
}

function buildEarth() {
  const group = new THREE.Group();

  const earthGeo = new THREE.SphereGeometry(0.72, 48, 48);
  const earthMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPos;
      void main() {
        vUv = uv;
        vPos = position;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vPos;
      float hash(vec3 p) {
        return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453);
      }
      float noise(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z
        );
      }
      void main() {
        float n = noise(vPos * 3.2) * 0.65 + noise(vPos * 7.0) * 0.35;
        vec3 ocean = vec3(0.03, 0.25, 0.62);
        vec3 land = vec3(0.08, 0.65, 0.38);
        vec3 col = mix(ocean, land, smoothstep(0.48, 0.56, n));
        float clouds = smoothstep(0.58, 0.78, noise(vPos * 4.5 + vec3(uTime * 0.15)));
        col = mix(col, vec3(0.95), clouds * 0.55);
        float rim = pow(1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 2.2);
        col += vec3(0.22, 0.85, 1.0) * rim * 0.85;
        gl_FragColor = vec4(col, 0.96);
      }
    `,
    transparent: true,
  });
  const earth = new THREE.Mesh(earthGeo, earthMat);
  group.add(earth);

  // Atmosphere wireframe shell (expands on breakdown)
  const atmoGeo = new THREE.SphereGeometry(0.84, 24, 24);
  const atmo = new THREE.Mesh(atmoGeo, makeGlowMaterial(0x38efff, 0.2, true));
  group.add(atmo);

  // Orbiting Moon
  const moonPivot = new THREE.Group();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 24, 24),
    makeGlowMaterial(0xcbd5e1, 0.95)
  );
  moon.position.set(1.45, 0.15, 0);
  moonPivot.add(moon);

  // Orbit Ring
  const orbitGeo = new THREE.RingGeometry(1.43, 1.46, 64);
  const orbitMat = new THREE.MeshBasicMaterial({
    color: 0x38efff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.45,
  });
  const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
  orbitRing.rotation.x = Math.PI / 2 - 0.1;
  group.add(orbitRing);
  group.add(moonPivot);

  const labels = [
    { anchor: new THREE.Vector3(0, 0.95, 0), ar: 'الغلاف الجوي الواقي', en: 'Protective Atmosphere' },
    { anchor: new THREE.Vector3(1.45, 0.38, 0), ar: 'مدار القمر', en: 'Lunar Orbit' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      earthMat.uniforms.uTime.value = elapsed;
      earth.rotation.y += dt * 0.35;
      moonPivot.rotation.y += dt * 0.95;
      const s = 1 + breakdown * 0.35;
      atmo.scale.setScalar(s);
      moon.position.x = 1.45 * (1 + breakdown * 0.25);
      orbitRing.scale.setScalar(1 + breakdown * 0.25);
    },
  };
}

function buildSun() {
  const group = new THREE.Group();

  const sunGeo = new THREE.SphereGeometry(0.82, 48, 48);
  const sunMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vPos;
      varying vec3 vNormal;
      uniform float uTime;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec3 p = position + normal * sin(position.x * 8.0 + uTime * 3.0) * 0.025;
        vPos = p;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vPos;
      varying vec3 vNormal;
      void main() {
        float plasma = sin(vPos.x * 7.0 + uTime * 2.2) * cos(vPos.y * 7.0 - uTime * 1.8) * sin(vPos.z * 7.0 + uTime);
        vec3 core = vec3(1.0, 0.88, 0.28);
        vec3 flare = vec3(1.0, 0.32, 0.05);
        vec3 col = mix(flare, core, plasma * 0.5 + 0.5);
        float rim = pow(1.0 - max(dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 2.0);
        col += vec3(1.0, 0.55, 0.1) * rim * 0.9;
        gl_FragColor = vec4(col, 0.98);
      }
    `,
  });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  group.add(sun);

  // Corona Particle Eruptions
  const count = 1800;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const dirs = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const dx = Math.sin(phi) * Math.cos(theta);
    const dy = Math.sin(phi) * Math.sin(theta);
    const dz = Math.cos(phi);
    dirs[i * 3] = dx;
    dirs[i * 3 + 1] = dy;
    dirs[i * 3 + 2] = dz;
    const r = 0.9 + Math.random() * 0.55;
    pos[i * 3] = dx * r;
    pos[i * 3 + 1] = dy * r;
    pos[i * 3 + 2] = dz * r;
    col[i * 3] = 1.0;
    col[i * 3 + 1] = 0.45 + Math.random() * 0.45;
    col[i * 3 + 2] = 0.08;
  }
  const corona = makeAdditiveParticles(pos, col, 0.04);
  group.add(corona);

  const labels = [
    { anchor: new THREE.Vector3(0, 1.05, 0), ar: 'الإكليل الشمسي (البلازما)', en: 'Solar Corona (Plasma)' },
    { anchor: new THREE.Vector3(0, 0, 0.85), ar: 'نواة الاندماج النووي', en: 'Nuclear Fusion Core' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      sunMat.uniforms.uTime.value = elapsed;
      sun.rotation.y += dt * 0.25;
      corona.rotation.y -= dt * 0.15;
      const pAttr = corona.geometry.attributes.position;
      for (let i = 0; i < count; i++) {
        const wave = 0.92 + ((Math.sin(elapsed * 2.5 + i) * 0.5 + 0.5) * 0.45) + breakdown * 0.55;
        pAttr.array[i * 3] = dirs[i * 3] * wave;
        pAttr.array[i * 3 + 1] = dirs[i * 3 + 1] * wave;
        pAttr.array[i * 3 + 2] = dirs[i * 3 + 2] * wave;
      }
      pAttr.needsUpdate = true;
    },
  };
}

function buildGalaxy() {
  const group = new THREE.Group();
  const count = 4500;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const arms = 4;

  const insideColor = new THREE.Color(0xfde047);
  const outsideColor = new THREE.Color(0x38efff);
  const midColor = new THREE.Color(0xa855f7);

  for (let i = 0; i < count; i++) {
    const r = Math.pow(Math.random(), 1.4) * 1.75;
    const armAngle = ((i % arms) / arms) * Math.PI * 2;
    const spinAngle = r * 2.8;
    const scatter = (Math.random() - 0.5) * (0.28 + r * 0.15);

    pos[i * 3] = Math.cos(armAngle + spinAngle) * r + scatter;
    pos[i * 3 + 1] = (Math.random() - 0.5) * (0.22 * (1 - r / 2.0));
    pos[i * 3 + 2] = Math.sin(armAngle + spinAngle) * r + scatter;

    const c = insideColor.clone().lerp(midColor, Math.min(r / 1.0, 1)).lerp(outsideColor, r / 1.75);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }

  const stars = makeAdditiveParticles(pos, col, 0.036);
  group.add(stars);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 24, 24),
    makeGlowMaterial(0xfef08a, 0.9)
  );
  group.add(core);
  group.rotation.x = 0.45;

  const labels = [
    { anchor: new THREE.Vector3(0, 0.3, 0), ar: 'الثقب الأسود المركزي الفائق', en: 'Supermassive Galactic Core' },
    { anchor: new THREE.Vector3(1.2, 0, 0.4), ar: 'الأذرع الحلزونية النجمية', en: 'Spiral Star Arms' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      stars.rotation.y += dt * 0.28;
      stars.scale.setScalar(1 + breakdown * 0.35);
      core.scale.setScalar(1 + Math.sin(elapsed * 3) * 0.08);
    },
  };
}

/* ============================================================================
 * 2. BOTANY BUILDERS
 * ========================================================================== */

function buildLotus() {
  const group = new THREE.Group();
  const petals = [];
  const layers = [
    { count: 8, radius: 0.25, scale: [0.22, 0.65, 0.12], tilt: 0.35, color: 0xf472b6 },
    { count: 12, radius: 0.38, scale: [0.28, 0.78, 0.14], tilt: 0.65, color: 0xe879f9 },
    { count: 14, radius: 0.48, scale: [0.32, 0.85, 0.15], tilt: 0.95, color: 0x38efff },
  ];

  const petalGeo = new THREE.SphereGeometry(0.5, 16, 16);
  petalGeo.translate(0, 0.45, 0);

  layers.forEach((layer, lIdx) => {
    for (let i = 0; i < layer.count; i++) {
      const pivot = new THREE.Group();
      const angle = (i / layer.count) * Math.PI * 2 + lIdx * 0.25;
      pivot.rotation.y = angle;

      const mesh = new THREE.Mesh(petalGeo, makeGlowMaterial(layer.color, 0.78));
      mesh.scale.set(...layer.scale);
      mesh.position.z = layer.radius * 0.45;
      pivot.add(mesh);

      group.add(pivot);
      petals.push({ mesh, baseTilt: layer.tilt, layer: lIdx });
    }
  });

  // Glowing golden stamen core
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 24, 24),
    makeGlowMaterial(0xfbbf24, 0.95)
  );
  core.position.y = 0.15;
  group.add(core);

  const labels = [
    { anchor: new THREE.Vector3(0, 0.55, 0), ar: 'الميسم والأسدية المضيئة', en: 'Glowing Stamen Core' },
    { anchor: new THREE.Vector3(0.85, 0.35, 0), ar: 'البتلات المتفتحة', en: 'Blooming Petals' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      group.rotation.y += dt * 0.25;
      const bloom = 0.25 + breakdown * 0.75 + Math.sin(elapsed * 1.2) * 0.06;
      petals.forEach((p) => {
        p.mesh.rotation.x = p.baseTilt * (0.55 + bloom * 0.75);
      });
    },
  };
}

function buildDnaChlorophyll() {
  const group = new THREE.Group();
  const pairs = 22;
  const height = 2.2;
  const radius = 0.48;

  const matA = makeGlowMaterial(0x10f5a8, 0.9);
  const matB = makeGlowMaterial(0x38efff, 0.9);
  const rungMat = makeGlowMaterial(0xa7f3d0, 0.65);

  const nodeGeo = new THREE.SphereGeometry(0.065, 16, 16);
  const rungGeo = new THREE.CylinderGeometry(0.018, 0.018, radius * 2, 8);
  rungGeo.rotateZ(Math.PI / 2);

  const rungs = [];
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = (t - 0.5) * height;
    const angle = t * Math.PI * 3.5;

    const row = new THREE.Group();
    row.position.y = y;
    row.rotation.y = angle;

    const s1 = new THREE.Mesh(nodeGeo, matA);
    s1.position.x = radius;
    const s2 = new THREE.Mesh(nodeGeo, matB);
    s2.position.x = -radius;
    const rung = new THREE.Mesh(rungGeo, rungMat);

    row.add(s1, s2, rung);
    group.add(row);
    rungs.push({ row, baseY: y, s1, s2, rung });
  }

  const labels = [
    { anchor: new THREE.Vector3(0.55, 0.6, 0), ar: 'الروابط الجينية والكلوروفيل', en: 'Genetic & Chlorophyll Bonds' },
    { anchor: new THREE.Vector3(-0.55, -0.5, 0), ar: 'السلسلة الحلزونية المزدوجة', en: 'Double Helix Strand' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      group.rotation.y += dt * 0.5;
      rungs.forEach((r) => {
        r.s1.position.x = radius * (1 + breakdown * 0.55);
        r.s2.position.x = -radius * (1 + breakdown * 0.55);
        r.rung.scale.y = 1 + breakdown * 0.55;
      });
    },
  };
}

function buildSacredTree() {
  const group = new THREE.Group();
  const trunkMat = makeGlowMaterial(0x92400e, 0.92);

  function addBranch(parent, length, radius, depth, angleX, angleZ) {
    const geo = new THREE.CylinderGeometry(radius * 0.72, radius, length, 10);
    geo.translate(0, length / 2, 0);
    const branch = new THREE.Mesh(geo, trunkMat);
    branch.rotation.x = angleX;
    branch.rotation.z = angleZ;
    parent.add(branch);

    if (depth > 0) {
      const tip = new THREE.Group();
      tip.position.y = length;
      branch.add(tip);
      const count = 3;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        addBranch(tip, length * 0.7, radius * 0.68, depth - 1, Math.cos(a) * 0.55, Math.sin(a) * 0.55);
      }
    }
  }

  const treeRoot = new THREE.Group();
  treeRoot.position.y = -0.95;
  addBranch(treeRoot, 0.68, 0.1, 3, 0, 0);
  group.add(treeRoot);

  // Bioluminescent Canopy Particles
  const leafCount = 1600;
  const pos = new Float32Array(leafCount * 3);
  const col = new Float32Array(leafCount * 3);
  const basePos = new Float32Array(leafCount * 3);

  for (let i = 0; i < leafCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 0.25 + Math.random() * 0.75;
    const x = Math.sin(phi) * Math.cos(theta) * r;
    const y = 0.35 + Math.cos(phi) * r * 0.7;
    const z = Math.sin(phi) * Math.sin(theta) * r;
    basePos[i * 3] = pos[i * 3] = x;
    basePos[i * 3 + 1] = pos[i * 3 + 1] = y;
    basePos[i * 3 + 2] = pos[i * 3 + 2] = z;

    const c = new THREE.Color().setHSL(0.38 + Math.random() * 0.14, 0.9, 0.6);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }

  const canopy = makeAdditiveParticles(pos, col, 0.045);
  group.add(canopy);

  const labels = [
    { anchor: new THREE.Vector3(0, 1.05, 0), ar: 'المظلة المضيئة حيويًا', en: 'Bioluminescent Canopy' },
    { anchor: new THREE.Vector3(0.25, -0.5, 0), ar: 'الجذع والأوعية الناقلة', en: 'Vascular Trunk' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      group.rotation.y += dt * 0.22;
      const p = canopy.geometry.attributes.position;
      const expand = 1 + breakdown * 0.45;
      for (let i = 0; i < leafCount; i++) {
        p.array[i * 3] = basePos[i * 3] * expand;
        p.array[i * 3 + 1] = basePos[i * 3 + 1] + Math.sin(elapsed * 2 + i) * 0.02 + breakdown * 0.2;
        p.array[i * 3 + 2] = basePos[i * 3 + 2] * expand;
      }
      p.needsUpdate = true;
    },
  };
}

/* ============================================================================
 * 3. ZOOLOGY BUILDERS
 * ========================================================================== */

function buildJellyfish() {
  const group = new THREE.Group();

  // Bell dome
  const bellGeo = new THREE.SphereGeometry(0.65, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const bellMat = makeGlowMaterial(0x38efff, 0.65);
  bellMat.side = THREE.DoubleSide;
  const bell = new THREE.Mesh(bellGeo, bellMat);
  bell.position.y = 0.25;
  group.add(bell);

  const bellWire = new THREE.Mesh(bellGeo, makeGlowMaterial(0xa855f7, 0.45, true));
  bellWire.position.y = 0.25;
  group.add(bellWire);

  // Bioluminescent Tentacles
  const tentacles = [];
  const tentacleCount = 12;
  for (let t = 0; t < tentacleCount; t++) {
    const angle = (t / tentacleCount) * Math.PI * 2;
    const r = 0.2 + (t % 2) * 0.25;
    const segs = 14;
    const pts = [];
    for (let s = 0; s < segs; s++) {
      pts.push(new THREE.Vector3(Math.cos(angle) * r, 0.2 - s * 0.11, Math.sin(angle) * r));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: t % 2 === 0 ? 0x10f5a8 : 0xe879f9,
      transparent: true,
      opacity: 0.85,
    });
    const line = new THREE.Line(geo, mat);
    group.add(line);
    tentacles.push({ line, angle, r, segs });
  }

  const labels = [
    { anchor: new THREE.Vector3(0, 0.92, 0), ar: 'المظلة الهلامية النابضة', en: 'Pulsating Bell' },
    { anchor: new THREE.Vector3(0.55, -0.65, 0), ar: 'اللوامس المضيئة حيويًا', en: 'Bioluminescent Tentacles' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      group.rotation.y += dt * 0.25;
      const pulse = Math.sin(elapsed * 2.8);
      const scaleXZ = 1 + pulse * 0.12 + breakdown * 0.25;
      const scaleY = 1 - pulse * 0.1;
      bell.scale.set(scaleXZ, scaleY, scaleXZ);
      bellWire.scale.set(scaleXZ * 1.02, scaleY * 1.02, scaleXZ * 1.02);

      tentacles.forEach((ten, idx) => {
        const attr = ten.line.geometry.attributes.position;
        for (let s = 0; s < ten.segs; s++) {
          const sway = Math.sin(elapsed * 3.2 - s * 0.45 + idx) * (0.04 + s * 0.012);
          attr.array[s * 3] = Math.cos(ten.angle) * ten.r * scaleXZ + sway;
          attr.array[s * 3 + 1] = 0.2 - s * (0.11 + breakdown * 0.03);
          attr.array[s * 3 + 2] = Math.sin(ten.angle) * ten.r * scaleXZ + sway * 0.6;
        }
        attr.needsUpdate = true;
      });
    },
  };
}

function buildFalcon() {
  const group = new THREE.Group();
  const bodyMat = makeGlowMaterial(0x38efff, 0.85);
  const wireMat = makeGlowMaterial(0xfbbf24, 0.55, true);

  // Streamlined low-poly body
  const bodyGeo = new THREE.ConeGeometry(0.24, 1.3, 6);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  group.add(body);

  // Left & Right Articulated Wings
  const wingShape = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    0, 0, 0.25,
    1.15, 0.08, -0.1,
    0.75, 0, -0.45,
    0, 0, 0.25,
    0.75, 0, -0.45,
    0, 0, -0.35,
  ]);
  wingShape.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  wingShape.computeVertexNormals();

  const rightWing = new THREE.Group();
  rightWing.add(new THREE.Mesh(wingShape, bodyMat), new THREE.Mesh(wingShape, wireMat));
  group.add(rightWing);

  const leftWing = new THREE.Group();
  const lMesh = new THREE.Mesh(wingShape, bodyMat);
  lMesh.scale.x = -1;
  const lWire = new THREE.Mesh(wingShape, wireMat);
  lWire.scale.x = -1;
  leftWing.add(lMesh, lWire);
  group.add(leftWing);

  const labels = [
    { anchor: new THREE.Vector3(0.95, 0.35, 0), ar: 'أجنحة ديناميكية هوائية', en: 'Aerodynamic Wings' },
    { anchor: new THREE.Vector3(0, 0.2, 0.7), ar: 'هيكل انسيابي للانقضاض', en: 'Streamlined Dive Body' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown, handDeltaY = 0) {
      const flap = Math.sin(elapsed * 4.5) * 0.42 + handDeltaY * 1.5;
      rightWing.rotation.z = flap;
      leftWing.rotation.z = -flap;
      rightWing.position.x = breakdown * 0.25;
      leftWing.position.x = -breakdown * 0.25;
      group.position.y = Math.sin(elapsed * 2.2) * 0.08;
    },
  };
}

function buildWhale() {
  const group = new THREE.Group();
  const whaleMat = makeGlowMaterial(0x0ea5e9, 0.8);
  const wireMat = makeGlowMaterial(0x10f5a8, 0.45, true);

  const segments = [];
  const segCount = 8;
  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    const radius = Math.sin(t * Math.PI * 0.85 + 0.2) * 0.36;
    const geo = new THREE.IcosahedronGeometry(Math.max(radius, 0.08), 1);
    const seg = new THREE.Mesh(geo, whaleMat);
    const wire = new THREE.Mesh(geo, wireMat);
    seg.add(wire);
    seg.position.z = 0.85 - t * 1.7;
    group.add(seg);
    segments.push({ seg, t, baseZ: seg.position.z });
  }

  // Tail fluke
  const flukeGeo = new THREE.BoxGeometry(0.75, 0.04, 0.28);
  const fluke = new THREE.Mesh(flukeGeo, whaleMat);
  fluke.position.z = -0.95;
  group.add(fluke);

  const labels = [
    { anchor: new THREE.Vector3(0, 0.5, 0.4), ar: 'الجسم الهيدروديناميكي', en: 'Hydrodynamic Body' },
    { anchor: new THREE.Vector3(0, 0.25, -0.95), ar: 'الزعنفة الذيلية الدافعة', en: 'Propulsive Tail Fluke' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      group.rotation.y += dt * 0.25;
      segments.forEach((s) => {
        s.seg.position.y = Math.sin(elapsed * 2.8 - s.t * 3.2) * 0.12;
        s.seg.position.z = s.baseZ * (1 + breakdown * 0.35);
      });
      fluke.position.y = Math.sin(elapsed * 2.8 - 3.4) * 0.18;
      fluke.position.z = -0.95 * (1 + breakdown * 0.35);
    },
  };
}

/* ============================================================================
 * 4. GEOMETRY & PHYSICS BUILDERS
 * ========================================================================== */

function buildTesseract() {
  const group = new THREE.Group();

  const outerGeo = new THREE.BoxGeometry(1.15, 1.15, 1.15);
  const outerEdges = new THREE.EdgesGeometry(outerGeo);
  const outer = new THREE.LineSegments(
    outerEdges,
    new THREE.LineBasicMaterial({ color: 0x38efff, transparent: true, opacity: 0.9 })
  );

  const innerGeo = new THREE.BoxGeometry(0.58, 0.58, 0.58);
  const innerEdges = new THREE.EdgesGeometry(innerGeo);
  const inner = new THREE.LineSegments(
    innerEdges,
    new THREE.LineBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.95 })
  );

  // Connect 8 vertices of outer to inner
  const outerPos = outerGeo.attributes.position;
  const strutsGeo = new THREE.BufferGeometry();
  const corners = [
    [-1, -1, -1], [1, -1, -1], [-1, 1, -1], [1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1],
  ];
  const strutPts = [];
  corners.forEach(([cx, cy, cz]) => {
    strutPts.push(cx * 0.575, cy * 0.575, cz * 0.575);
    strutPts.push(cx * 0.29, cy * 0.29, cz * 0.29);
  });
  strutsGeo.setAttribute('position', new THREE.Float32BufferAttribute(strutPts, 3));
  const struts = new THREE.LineSegments(
    strutsGeo,
    new THREE.LineBasicMaterial({ color: 0x10f5a8, transparent: true, opacity: 0.7 })
  );

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    makeGlowMaterial(0xfbbf24, 0.9)
  );

  group.add(outer, inner, struts, core);

  const labels = [
    { anchor: new THREE.Vector3(0.65, 0.65, 0), ar: 'الإسقاط رباعي الأبعاد (4D)', en: '4D Hypercube Projection' },
    { anchor: new THREE.Vector3(0, 0, 0), ar: 'النواة الهندسية المقدسة', en: 'Sacred Octahedron Core' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      outer.rotation.x += dt * 0.35;
      outer.rotation.y += dt * 0.45;
      inner.rotation.x -= dt * 0.55;
      inner.rotation.z += dt * 0.5;
      core.rotation.y += dt * 1.2;
      outer.scale.setScalar(1 + breakdown * 0.35);
      inner.scale.setScalar(1 - breakdown * 0.15);
    },
  };
}

function buildAtomicModel() {
  const group = new THREE.Group();

  // Nucleus cluster
  const nucleus = new THREE.Group();
  const nucleonGeo = new THREE.SphereGeometry(0.1, 16, 16);
  const protonMat = makeGlowMaterial(0xf43f5e, 0.95);
  const neutronMat = makeGlowMaterial(0x38efff, 0.95);
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(nucleonGeo, i % 2 === 0 ? protonMat : neutronMat);
    m.position.set(
      (Math.random() - 0.5) * 0.22,
      (Math.random() - 0.5) * 0.22,
      (Math.random() - 0.5) * 0.22
    );
    nucleus.add(m);
  }
  group.add(nucleus);

  // 3 Electron Orbitals
  const orbitals = [];
  const tilts = [
    [0.4, 0, 0.2],
    [-0.5, 0.8, 0.4],
    [0.1, -0.7, -0.8],
  ];

  tilts.forEach(([rx, ry, rz], idx) => {
    const pivot = new THREE.Group();
    pivot.rotation.set(rx, ry, rz);

    const ringGeo = new THREE.TorusGeometry(0.95, 0.012, 8, 64);
    const ring = new THREE.Mesh(ringGeo, makeGlowMaterial(0x38efff, 0.55));
    pivot.add(ring);

    const electron = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 16, 16),
      makeGlowMaterial(0x10f5a8, 1.0)
    );
    pivot.add(electron);

    group.add(pivot);
    orbitals.push({ pivot, ring, electron, speed: 2.4 + idx * 0.7, phase: idx * 2.1 });
  });

  const labels = [
    { anchor: new THREE.Vector3(0, 0.28, 0), ar: 'النواة (بروتونات ونيوترونات)', en: 'Nucleus (Protons & Neutrons)' },
    { anchor: new THREE.Vector3(0.95, 0.3, 0), ar: 'المدارات الإلكترونية', en: 'Electron Orbitals' },
  ];

  return {
    group,
    labels,
    update(dt, elapsed, breakdown) {
      nucleus.rotation.y += dt * 0.8;
      const r = 0.95 * (1 + breakdown * 0.38);
      orbitals.forEach((orb) => {
        const a = elapsed * orb.speed + orb.phase;
        orb.electron.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
        orb.ring.scale.setScalar(1 + breakdown * 0.38);
      });
    },
  };
}

/* ============================================================================
 * MODULAR DOMAINS REGISTRY
 * ========================================================================== */

export const DOMAINS = [
  {
    id: 'astronomy',
    icon: '🪐',
    name: { ar: 'علم الفلك', en: 'Astronomy' },
    entities: [
      {
        id: 'observable_universe',
        name: { ar: 'الكون المرئي بجميع مجراته', en: 'Observable Universe' },
        classification: { ar: 'محاكاة الدخول والخروج الكوني • 93 مليار سنة ضوئية', en: 'Cosmic Zoom Simulation • 93B Light-Years' },
        facts: {
          ar: [
            'يضم الكون المرئي أكثر من تريليوني مجرة موزعة على خيوط مضيئة تُعرف بالشبكة الكونية.',
            'يبلغ قطر الكون المرئي نحو 93 مليار سنة ضوئية، وتبتعد مجراته عنا بتوسع مستمر.',
            'عند الدخول للداخل ننتقل من العناقيد المجرية إلى درب التبانة فالنظام الشمسي فالأرض.',
          ],
          en: [
            'The Observable Universe contains over 2 trillion galaxies woven into a vast Cosmic Web.',
            'It spans roughly 93 billion light-years across, continuously expanding in all directions.',
            'Zooming inward transitions from superclusters into the Milky Way, Solar System, and Earth.',
          ],
        },
        build: buildObservableUniverse,
      },
      {
        id: 'solar_system',
        name: { ar: 'النظام الشمسي التفاعلي', en: 'Interactive Solar System' },
        classification: { ar: 'ميكانيكا المدارات • Solar-System-AR', en: 'Orbital Mechanics • Solar Orrery' },
        facts: {
          ar: [
            'تدور الكواكب حول الشمس في مدارات إهليلجية وفق قوانين كبلر للجاذبية.',
            'كلما اقترب الكوكب من الشمس زادت سرعته المدارية (عطارد هو الأسرع).',
            'تُشكّل الشمس أكثر من 99.8% من كتلة النظام الشمسي بأكمله.',
          ],
          en: [
            'Planets orbit the Sun along elliptical paths governed by Kepler’s laws.',
            'Inner planets travel much faster than outer giants—Mercury orbits in just 88 days.',
            'The Sun holds 99.86% of the entire Solar System’s mass.',
          ],
        },
        build: buildSolarSystem,
      },
      {
        id: 'saturn',
        name: { ar: 'كوكب زحل', en: 'Saturn' },
        classification: { ar: 'كوكب غازي عملاق • المجموعة الشمسية', en: 'Gas Giant • Solar System' },
        facts: {
          ar: [
            'تتكون حلقاته من مليارات القطع الجليدية والصخرية التي تدور بسرعات هائلة.',
            'كثافته أقل من كثافة الماء، مما يعني أنه نظريًا يمكن أن يطفو!',
            'يمتلك أكثر من 140 قمرًا، أكبرها قمر "تيتان" ذو الغلاف الجوي الكثيف.',
          ],
          en: [
            'Its iconic rings are made of billions of ice and rock particles orbiting at high speed.',
            'Saturn is less dense than liquid water—the only planet in our solar system like this.',
            'It hosts over 140 moons, led by Titan with its dense nitrogen atmosphere.',
          ],
        },
        build: buildSaturn,
      },
      {
        id: 'earth',
        name: { ar: 'كوكب الأرض', en: 'Earth' },
        classification: { ar: 'كوكب صخري • النطاق الصالح للحياة', en: 'Terrestrial Planet • Habitable Zone' },
        facts: {
          ar: [
            'تغطي المياه نحو 71% من سطحه، ويحميه مجال مغناطيسي من الرياح الشمسية.',
            'يدور القمر حول الأرض بمسافة متوسطة تبلغ 384,400 كم مسببًا المد والجزر.',
            'يتكون غلافه الجوي أساسًا من النيتروجين (78%) والأكسجين (21%).',
          ],
          en: [
            'About 71% of Earth is covered by water, shielded by a strong magnetosphere.',
            'The Moon orbits at ~384,400 km, stabilizing Earth’s axial tilt and driving tides.',
            'Its atmosphere consists mainly of 78% nitrogen and 21% oxygen.',
          ],
        },
        build: buildEarth,
      },
      {
        id: 'sun',
        name: { ar: 'الشمس', en: 'The Sun' },
        classification: { ar: 'نجم قزم أصفر (G2V)', en: 'Yellow Dwarf Star (G2V)' },
        facts: {
          ar: [
            'تمثل الشمس 99.86% من إجمالي كتلة المجموعة الشمسية بأكملها.',
            'تدمج نواتها حوالي 600 مليون طن من الهيدروجين إلى هيليوم كل ثانية.',
            'يستغرق ضوء الشمس قرابة 8 دقائق و20 ثانية للوصول إلى الأرض.',
          ],
          en: [
            'The Sun accounts for 99.86% of the entire mass of our solar system.',
            'Its core fuses ~600 million tons of hydrogen into helium every second.',
            'Sunlight takes roughly 8 minutes and 20 seconds to reach Earth.',
          ],
        },
        build: buildSun,
      },
      {
        id: 'galaxy',
        name: { ar: 'المجرة الحلزونية', en: 'Spiral Galaxy' },
        classification: { ar: 'بنية كونية • مليارات النجوم', en: 'Cosmic Structure • Billions of Stars' },
        facts: {
          ar: [
            'تضم مجرة درب التبانة ما بين 100 إلى 400 مليار نجم تدور حول المركز.',
            'تُعد الأذرع الحلزونية مواطن ولادة النجوم الجديدة والسدم الغازية.',
            'يرجح وجود ثقب أسود فائق الكتلة في مركز معظم المجرات الحلزونية.',
          ],
          en: [
            'Spiral galaxies like the Milky Way hold 100–400 billion stars in rotation.',
            'Spiral arms act as density waves where new stars and nebulae are born.',
            'A supermassive black hole typically anchors the galactic center.',
          ],
        },
        build: buildGalaxy,
      },
    ],
  },
  {
    id: 'botany',
    icon: '🌿',
    name: { ar: 'النباتات', en: 'Botany' },
    entities: [
      {
        id: 'lotus',
        name: { ar: 'زهرة اللوتس', en: 'Blooming Lotus' },
        classification: { ar: 'نبات مائي مزهر • Nelumbo', en: 'Aquatic Flowering Plant • Nelumbo' },
        facts: {
            ar: [
              'تتميز بتلاتها بتقنية "تأثير اللوتس" النانوية التي تطرد الماء والأوساخ تلقائيًا.',
              'يمكن لبذور اللوتس البقاء صالحة للإنبات لمئات السنين.',
              'تفتح بتلاتها استجابةً للضوء والحرارة في دورة يومية دقيقة.',
            ],
            en: [
              'Its petals feature microscopic nanostructures that repel water and self-clean.',
              'Lotus seeds can remain viable for centuries before germinating.',
              'Petals open and close rhythmically in response to light and temperature.',
            ],
        },
        build: buildLotus,
      },
      {
        id: 'dna_chlorophyll',
        name: { ar: 'حلزون الكلوروفيل والـ DNA', en: 'Chlorophyll & DNA Helix' },
        classification: { ar: 'علم الوراثة النباتية والتمثيل الضوئي', en: 'Plant Genetics & Photosynthesis' },
        facts: {
          ar: [
            'تمتلك البلاستيدات الخضراء حمضها النووي الخاص المستقل داخل الخلية النباتية.',
            'يمتص الكلوروفيل الضوء الأحمر والأزرق ويعكس الأخضر ليحول الطاقة إلى غذاء.',
            'يتكرر الحلزون المزدوج بدقة هندسية تحفظ الشفرة الوراثية للكائنات.',
          ],
          en: [
            'Chloroplasts carry their own circular DNA inside plant cells.',
            'Chlorophyll absorbs red and blue wavelengths, converting light into chemical energy.',
            'The double-helix geometry stores genetic instructions with high stability.',
          ],
        },
        build: buildDnaChlorophyll,
      },
      {
        id: 'sacred_tree',
        name: { ar: 'الشجرة المضيئة', en: 'Bioluminescent Tree' },
        classification: { ar: 'تفرع كسوري نباتي • Fractal Flora', en: 'Fractal Botany • Bioluminescence' },
        facts: {
          ar: [
            'تتبع أغصان الأشجار هندسة "الكسوريات" (Fractals) لتعظيم امتصاص ضوء الشمس.',
            'تنقل الأوعية الخشبية الماء والأملاح من الجذور إلى أعلى الأوراق.',
            'تتواصل الأشجار في الغابات عبر شبكات فطرية تحت الأرض تُعرف بشبكة الغابة.',
          ],
          en: [
            'Tree branching follows fractal geometry to maximize sunlight capture.',
            'Xylem and phloem vessels transport water and nutrients throughout the canopy.',
            'Forest trees exchange chemical signals via underground mycorrhizal networks.',
          ],
        },
        build: buildSacredTree,
      },
    ],
  },
  {
    id: 'zoology',
    icon: '🐋',
    name: { ar: 'الحيوانات', en: 'Zoology' },
    entities: [
      {
        id: 'jellyfish',
        name: { ar: 'قنديل البحر المضيء', en: 'Bioluminescent Jellyfish' },
        classification: { ar: 'اللاسعات البحرية • Cnidaria', en: 'Marine Cnidarian • Scyphozoa' },
        facts: {
          ar: [
            'تُنتج بعض أنواع القناديل ضوءًا حيويًا (Bioluminescence) لردع المفترسين.',
            'يتكون جسمه من أكثر من 95% من الماء ولا يمتلك دماغًا أو قلبًا.',
            'يتحرك بدفع الماء عبر انقباضات إيقاعية لمظلته الجيلاتينية.',
          ],
          en: [
            'Many species produce bioluminescent light via luciferin reactions to deter predators.',
            'Its body is over 95% water with a decentralized nerve net instead of a brain.',
            'It propels through the ocean using rhythmic jet-like bell contractions.',
          ],
        },
        build: buildJellyfish,
      },
      {
        id: 'falcon',
        name: { ar: 'الصقر الجارح', en: 'Holographic Falcon' },
        classification: { ar: 'الطيور الجارحة • Falconidae', en: 'Raptor • Falconidae' },
        facts: {
          ar: [
            'يُعد صقر الشاهين أسرع كائن حي على وجه الأرض، إذ تتجاوز سرعته 320 كم/س عند الانقضاض.',
            'يمتلك بصرًا حادًا يفوق بصر الإنسان بنحو 8 أضعاف.',
            'تسمح له أجنحته المدببة بالمناورة السريعة في التيارات الهوائية.',
          ],
          en: [
            'The peregrine falcon is the fastest animal on Earth, diving at over 320 km/h.',
            'Its visual acuity is up to 8 times sharper than human vision.',
            'Tapered wings minimize drag for high-speed aerial maneuvers.',
          ],
        },
        build: buildFalcon,
      },
      {
        id: 'whale',
        name: { ar: 'الحوت الأزرق الهندسي', en: 'Geometric Whale' },
        classification: { ar: 'الثدييات البحرية • Cetacea', en: 'Marine Mammal • Cetacea' },
        facts: {
          ar: [
            'الحوت الأزرق هو أكبر حيوان عاش على الأرض، ويصل طوله إلى 30 مترًا.',
            'تنتقل أغاني الحيتان لمئات الكيلومترات عبر أعماق المحيط.',
            'يلعب دورًا محوريًا في النظام البيئي البحري عبر تدوير المغذيات.',
          ],
          en: [
            'The blue whale is the largest animal ever known, reaching lengths up to 30 meters.',
            'Whale songs propagate for hundreds of kilometers through deep ocean channels.',
            'Whales help sustain marine ecosystems by circulating vital ocean nutrients.',
          ],
        },
        build: buildWhale,
      },
    ],
  },
  {
    id: 'physics',
    icon: '⚛️',
    name: { ar: 'الفيزياء', en: 'Physics' },
    entities: [
      {
        id: 'tesseract',
        name: { ar: 'المكعب الفائق (Tesseract)', en: '4D Tesseract' },
        classification: { ar: 'الهندسة متعددة الأبعاد • 4D Geometry', en: 'Higher-Dimensional Geometry • 4D' },
        facts: {
          ar: [
            'يمثل التيسراكت النظير رباعي الأبعاد للمكعب ثلاثي الأبعاد.',
            'يتكون من 16 رأسًا، و32 ضلعًا، و24 وجهًا مربعًا، و8 خلايا مكعبة.',
            'نراه هنا كإسقاط ثلاثي الأبعاد يدور باستمرار لفهم البعد الرابع.',
          ],
          en: [
            'A tesseract is the four-dimensional analog of a 3D cube.',
            'It has 16 vertices, 32 edges, 24 square faces, and 8 cubic cells.',
            'We visualize it via dynamic 3D projection to explore higher dimensions.',
          ],
        },
        build: buildTesseract,
      },
      {
        id: 'atom',
        name: { ar: 'النموذج الذري', en: 'Atomic Model' },
        classification: { ar: 'فيزياء الكم والبنية الذرية', en: 'Quantum Physics & Atomic Structure' },
        facts: {
          ar: [
            'تتركز 99.9% من كتلة الذرة في نواتها الصغيرة جدًا المكونة من البروتونات والنيوترونات.',
            'معظم حجم الذرة عبارة عن فراغ شاسع تتحرك فيه الإلكترونات في سُحب مدارية.',
            'تقفز الإلكترونات بين مستويات الطاقة عند امتصاص أو إطلاق الفوتونات.',
          ],
          en: [
            'Over 99.9% of an atom’s mass is concentrated in its tiny proton-neutron nucleus.',
            'Most of an atom is empty space occupied by probabilistic electron orbitals.',
            'Electrons jump between energy shells by absorbing or emitting photons.',
          ],
        },
        build: buildAtomicModel,
      },
    ],
  },
];
