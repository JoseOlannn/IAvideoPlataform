// IAvideoPlataform · motion_3d_studio · Arquetipo 07-maqueta-nocturna (Faro Fresnel nocturno)
// Tema: "El faro de lente Fresnel: cómo una sola lámpara guía barcos a 40 kilómetros en la niebla"
const DURACION = 20.40;
const BEATS = [0,1.04,2.44,5.68,9.03,12.32,15.63,18.93];

export const ajustes = {
  duracion: DURACION,
  formato: '9:16',
  fps: 30,
  titulo: "El faro Fresnel: una lámpara a 40 kilómetros",
  post: {
    tonemap: 'aces',
    exposicion: 1.12,
    bloom: { fuerza: 0.56, radio: 0.62, umbral: 1.15 },
    ao: { fuerza: 1.0, radio: 0.35 },
    dof: { apertura: 0.25, foco: null, max: 12 },
    maqueta: { fuerza: 0.28, foco: 0.52, ancho: 0.26 },
    grano: 0.032,
    vineta: 0.34,
    aberracion: 0.7,
    grado: { contraste: 1.09, saturacion: 1.12, temperatura: -0.08, sombras: '#0d1e3a', luces: '#ffd48a', mezcla: 0.16 },
  },
};

export function crear(THREE, ctx) {
  const { escena } = ctx;
  const BG = "#0b1426", ACC = "#ffb347";
  ctx.fondo({ tipo: 'radial', centro: '#1a3460', medio: BG, borde: '#040914', y: 0.44, radio: 0.94 });
  ctx.niebla('#0b162c', 10, 30);
  ctx.luces.noche({ luna: 2.3, ambiente: 0.42, cielo: '#4a70b4', tierra: '#0c1526', direccion: [-4, 7, 4] });
  ctx.entornoEstudio({
    fondo: '#0d1a34', suelo: '#08111f', intensidad: 0.95,
    paneles: [
      { pos: [-5, 3, 5], tam: [4, 5], color: '#ffcb7e', fuerza: 2.8 },
      { pos: [6, 4, 2], tam: [3, 6], color: '#7cc8ff', fuerza: 2.5 },
    ],
  });

  // Mar nocturno con olas/espuma visibles y detalle para textura costera
  const seaMat = new THREE.MeshPhysicalMaterial({
    color: '#0d315c', roughness: 0.24, metalness: 0.35, clearcoat: 0.85,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(42, 42, 24, 24), seaMat);
  sea.rotation.x = -Math.PI / 2;
  escena.add(sea);

  // Anillos de espuma y crestas de ola iluminadas por la luna
  const foamRings = [];
  for (let r = 0; r < 6; r++) {
    const fm = new THREE.Mesh(
      new THREE.TorusGeometry(1.95 + r * 0.95, 0.032 + (r % 2) * 0.015, 8, 48),
      new THREE.MeshBasicMaterial({ color: r % 2 === 0 ? '#7cc4ff' : '#d6e9ff', transparent: true, opacity: 0.38 - r * 0.04 })
    );
    fm.rotation.x = Math.PI / 2;
    fm.position.y = 0.025;
    escena.add(fm);
    foamRings.push(fm);
  }
  // Cielo estrellado discreto para riqueza de textura nocturna
  const starGeo = new THREE.BufferGeometry();
  const starPts = [];
  const starRnd = ctx.azar(42);
  for (let i = 0; i < 140; i++) {
    starPts.push((starRnd() - 0.5) * 28, 3.2 + starRnd() * 11.0, -7.5 - starRnd() * 8.0);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
  escena.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#dbeafe', size: 0.09, transparent: true, opacity: 0.82 })));

  // Peñones lejanos en el horizonte
  [[-5.2, -5.8, 1.8], [4.6, -6.2, 2.2], [0.8, -8.5, 2.8]].forEach(([rx, rz, rs]) => {
    const hRock = new THREE.Mesh(
      new THREE.ConeGeometry(rs, rs * 0.85, 7),
      new THREE.MeshStandardMaterial({ color: '#1b2b45', roughness: 0.9 })
    );
    hRock.position.set(rx, rs * 0.3, rz);
    escena.add(hRock);
  });

  // Peñón rocoso
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.55, 1),
    new THREE.MeshStandardMaterial({ color: '#2b3140', roughness: 0.92, metalness: 0.05 })
  );
  rock.scale.set(1.25, 0.55, 1.15);
  rock.position.set(0, 0.28, 0);
  escena.add(rock);

  // Torre del faro (franjas blanco/rojo)
  const lh = new THREE.Group();
  lh.position.set(0, 0.72, 0);
  const segColors = ['#f0eee8', '#c63b32', '#f0eee8', '#c63b32', '#f0eee8'];
  segColors.forEach((col, idx) => {
    const rBot = 0.66 - idx * 0.075;
    const rTop = 0.66 - (idx + 1) * 0.075;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, 0.72, 24),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.58 })
    );
    seg.position.y = 0.36 + idx * 0.7;
    lh.add(seg);
  });
  // Balcón y cúpula
  const gallery = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.4, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: '#1b2230', roughness: 0.42, metalness: 0.65 })
  );
  gallery.position.y = 3.92;
  lh.add(gallery);
  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 0.48, 24),
    new THREE.MeshStandardMaterial({ color: '#b8322a', roughness: 0.38, metalness: 0.35 })
  );
  cap.position.y = 4.92;
  lh.add(cap);

  // Lente de Fresnel con anillos escalonados giratorios
  const lensGrp = new THREE.Group();
  lensGrp.position.y = 4.35;
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 16),
    ctx.mat.luz('#fff4c4', 4.6)
  );
  lensGrp.add(lamp);
  for (let r = 0; r < 4; r++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.24 + r * 0.045, 0.025, 10, 28),
      new THREE.MeshStandardMaterial({ color: '#a8e6ff', emissive: '#ffd27d', emissiveIntensity: 0.9, roughness: 0.12, metalness: 0.25 })
    );
    ring.rotation.y = r * 0.18;
    ring.position.z = 0.18;
    lensGrp.add(ring);
  }
  // Haz paralelo doble (cono suave translúcido)
  const beamGeo = new THREE.ConeGeometry(1.15, 7.2, 24, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 3.65);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe59c', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const beamA = new THREE.Mesh(beamGeo, beamMat);
  const beamB = new THREE.Mesh(beamGeo, beamMat);
  beamB.rotation.y = Math.PI;
  lensGrp.add(beamA, beamB);
  lh.add(lensGrp);
  ctx.practica([0, 5.05, 0], { color: '#ffd98e', intensidad: 3.4, distancia: 8.5, bombilla: false });
  escena.add(lh);

  // Barco pesquero rojo navegando en el agua
  const boat = new THREE.Group();
  const hull = ctx.caja(1.15, 0.28, 0.48, new THREE.MeshStandardMaterial({ color: '#c43e33', roughness: 0.52 }), 0.06);
  hull.position.y = 0.14;
  const cabin = ctx.caja(0.42, 0.34, 0.36, new THREE.MeshStandardMaterial({ color: '#ece9e2', roughness: 0.6 }), 0.03);
  cabin.position.set(-0.18, 0.42, 0);
  const bowLight = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), ctx.mat.luz('#ffdd8a', 3.4));
  bowLight.position.set(0.55, 0.34, 0);
  boat.add(hull, cabin, bowLight);
  boat.position.set(-2.35, 0.04, 2.05);
  escena.add(boat);

  const motas = ctx.particulas({ tipo: 'motas', cantidad: 52, centro: [0, 3.1, 0], zona: [7, 5.5, 4.5], color: '#d8e8ff', tam: 0.055, velocidad: 0.2, intensidad: 1.5, semilla: 7 });

  const cam = ctx.camaraPorClaves([
    { t: 0, pos: [2.8, 3.0, 7.6], mira: [0, 3.1, 0], fov: 40, apertura: 0.2 },
    { t: BEATS[1] ?? 1.4, pos: [-3.1, 2.4, 7.2], mira: [-0.2, 2.8, 0.4], fov: 39, apertura: 0.25 },
    { t: DURACION * 0.45, pos: [1.65, 4.9, 3.6], mira: [0, 4.95, 0], fov: 34, apertura: 0.38 },
    { t: DURACION * 0.72, pos: [-3.4, 2.0, 6.4], mira: [-0.6, 1.9, 0.8], fov: 40, apertura: 0.22 },
    { t: DURACION, pos: [2.1, 3.4, 8.2], mira: [0, 2.9, 0], fov: 42, apertura: 0.2 },
  ], { deriva: 0.035, continuo: false });

  return {
    momentos: [
      { t: 0.4, nombre: 'Faro en tormenta' },
      { t: DURACION * 0.45, nombre: 'Lente Fresnel' },
      { t: DURACION * 0.72, nombre: 'Barco guiado' },
      { t: Math.max(0.5, DURACION - 0.6), nombre: 'Haz paralelo' },
    ],
    pintar(t) {
      lensGrp.rotation.y = t * 0.95;
      foamRings.forEach((fm, idx) => {
        const s = 1 + ((t * 0.14 + idx * 0.18) % 0.45);
        fm.scale.set(s, s, 1);
      });
      boat.position.y = 0.04 + Math.sin(t * 2.1) * 0.07;
      boat.rotation.z = Math.sin(t * 1.7) * 0.08;
      boat.position.x = -2.55 + Math.sin(t * 0.22) * 0.85;
      motas.pintar(t, 1);
      cam(t);
    },
  };
}
