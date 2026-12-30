// IAvideoPlataform · motion_3d_studio · Arquetipo 04-vista-explotada
// Tema: "Cómo funciona un reloj mecánico por dentro (vista explotada de 28.800 latidos/hora)"
// Título: "Cómo funciona un reloj mecánico sin pilas"
// Generado automáticamente alineado a timestamps.json (motor.js bloqueado e intacto).

const DURACION = 20.53;
const BEATS = [0,1.23,2.46,5.86,9.26,12.66,16.06,19.46,22.86];

export const ajustes = {
  duracion: DURACION,
  formato: '9:16',
  fps: 30,
  titulo: "Cómo funciona un reloj mecánico sin pilas",
  post: {
    tonemap: 'aces',
    exposicion: 1.12,
    bloom: { fuerza: 0.42, radio: 0.55, umbral: 1.65 },
    ao: { fuerza: 1.15, radio: 0.32 },
    dof: { apertura: 0.28, foco: null, max: 14 },
    movimiento: { muestras: 6, obturador: 0.45 },
    grano: 0.03,
    vineta: 0.32,
    aberracion: 0.65,
    grado: { contraste: 1.07, saturacion: 1.08, temperatura: 0.02, sombras: '#1f2b42', luces: '#ffe0b3', mezcla: 0.14 },
  },
};

export function crear(THREE, ctx) {
  const { escena } = ctx;
  const B = (i, fallback) => (BEATS[i] !== undefined ? BEATS[i] : fallback);
  const tOpen0 = B(1, 1.45);
  const tOpen1 = B(2, 2.85);
  const tTrain = B(3, 6.2);
  const tEscape = B(4, 9.6);
  const tMacro = B(5, 13.0);
  const tVol = B(6, 16.4);
  const tClose = B(8, Math.max(tVol + 2.5, DURACION - 5.2));
  const tEnd = DURACION;

  // ---- Plató cálido de estudio con separación figura-fondo (60-30-10) ----
  const ORO = '#e6b85c', ACERO = '#d5dbe4', BRONCE = '#cf8c45', RUBI = '#e82e5c', ACENTO = '#ff6a2b', FRIO = '#8ec5ff';
  ctx.fondo({ tipo: 'radial', centro: '#343d54', medio: '#1c2231', borde: '#090b12', y: 0.48, radio: 0.92 });
  ctx.niebla('#141926', 11, 28);
  ctx.entornoEstudio({
    fondo: '#232b3e',
    suelo: '#151926',
    intensidad: 1.25,
    paneles: [
      { pos: [-5.5, 4.5, 5.2], tam: [4.2, 6.5], color: '#fff0da', fuerza: 4.0 },
      { pos: [6.8, 3.2, 1.4], tam: [1.3, 8.2], color: '#ffffff', fuerza: 4.6 },
      { pos: [0, 3.0, -7.5], tam: [8.5, 2.2], color: FRIO, fuerza: 4.2 },
      { pos: [0, 8.5, 0], tam: [6.0, 6.0], color: '#fff4e4', fuerza: 1.8 },
    ],
  });
  ctx.luces.producto({
    centro: [0, 1.55, 0],
    direccion: [-3.2, 6.2, 4.6],
    fuerzaClave: 5.8,
    fuerzaSombra: 1.6,
    area: 4.4,
    recortes: ['#ffd096', FRIO],
    fuerzaRecorte: 19,
    fuerzaTope: 2.0,
    ambiente: 0.62,
    cielo: '#dbe9ff',
    tierra: '#332920',
  });

  const sueloT = ctx.superficie('cepillado', { color: '#242b3d', repetir: [4, 4], semilla: 5, material: { roughness: 0.44, metalness: 0.85 } });
  ctx.suelo({ material: sueloT });
  if (ctx.gpu && ctx.sueloEspejo) {
    ctx.sueloEspejo({ color: '#121622', rugosidad: 0.56, tam: 26, y: 0.002 });
  }

  // ---- Texturas PBR procedurales ----
  const cepAcero = ctx.texturas.cepillado({ color: ACERO, rugosidad: 0.28, semilla: 2, repetir: [2, 2] });
  const cepOro = ctx.texturas.cepillado({ color: ORO, rugosidad: 0.22, semilla: 7, repetir: [2, 2] });
  const ruidoOsc = ctx.texturas.ruido({ escala: 48, fuerza: 0.14, relieve: 4, color: '#3b4052', semilla: 11, rugosidad: 0.50, repetir: [2, 2] });

  const mAcero = new THREE.MeshPhysicalMaterial({ map: cepAcero.map, roughnessMap: cepAcero.roughnessMap, normalMap: cepAcero.normalMap, metalness: 1, roughness: 1, clearcoat: 0.35, anisotropy: 0.65 });
  const mOro = new THREE.MeshPhysicalMaterial({ map: cepOro.map, roughnessMap: cepOro.roughnessMap, normalMap: cepOro.normalMap, metalness: 1, roughness: 1, clearcoat: 0.25, anisotropy: 0.55 });
  const mBronce = ctx.mat.metal(BRONCE, { roughness: 0.26 });
  const mGrafito = new THREE.MeshStandardMaterial({ map: ruidoOsc.map, normalMap: ruidoOsc.normalMap, roughness: 0.52, metalness: 0.35 });
  const mRubi = ctx.mat.luz(RUBI, 2.8);
  const mLume = ctx.mat.luz('#7fffe0', 2.4);
  const mAcento = ctx.mat.luz(ACENTO, 2.2);
  const mZafiro = ctx.gpu
    ? ctx.mat.vidrio('#e8f2ff', { thickness: 0.12, ior: 1.76, roughness: 0.03, iridescence: 0.75, envMapIntensity: 1.9 })
    : new THREE.MeshPhysicalMaterial({ color: '#dceaff', transparent: true, opacity: 0.22, metalness: 0.15, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.0 });
  if (ctx.brilloBorde) ctx.brilloBorde(mZafiro, { color: '#cfe4ff', fuerza: 0.85 });

  // Helper para engranaje 3D con dientes reales (InstancedMesh)
  function crearEngranaje(radio, grosor, dientes, material, centroMaterial) {
    const g = new THREE.Group();
    const aro = new THREE.Mesh(new THREE.TorusGeometry(radio * 0.82, Math.max(0.03, radio * 0.14), 12, 40), material);
    aro.castShadow = true; aro.receiveShadow = true;
    g.add(aro);
    const eje = ctx.cilindroBisel(radio * 0.24, radio * 0.24, grosor * 1.5, material, 0.015, 24);
    eje.rotation.x = Math.PI / 2;
    g.add(eje);
    // 5 radios internos
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const rMesh = ctx.caja(radio * 0.78, radio * 0.09, grosor * 0.65, material, 0.012);
      rMesh.position.set(Math.cos(a) * radio * 0.42, Math.sin(a) * radio * 0.42, 0);
      rMesh.rotation.z = a;
      g.add(rMesh);
    }
    const dW = (2 * Math.PI * radio) / dientes * 0.46;
    const dH = radio * 0.18;
    const inst = ctx.instancias(new THREE.BoxGeometry(dH, dW, grosor * 0.86), material, dientes, (i, o) => {
      const a = (i / dientes) * Math.PI * 2;
      o.pos = [Math.cos(a) * (radio * 0.96), Math.sin(a) * (radio * 0.96), 0];
      o.rot = [0, 0, a];
    });
    g.add(inst);
    if (centroMaterial) {
      const rubi = ctx.cilindroBisel(radio * 0.11, radio * 0.11, grosor * 1.85, centroMaterial, 0.01, 18);
      rubi.rotation.x = Math.PI / 2;
      g.add(rubi);
    }
    return g;
  }

  // ---- Ensamblaje del reloj mecánico (vertical, orientado al lente) ----
  const reloj = new THREE.Group();
  reloj.position.set(0, 1.58, 0);
  escena.add(reloj);

  // Capa 0: Tapa trasera de titanio/grafito
  const tapa = new THREE.Group();
  const tapaDisc = ctx.cilindroBisel(1.06, 1.02, 0.16, mGrafito, 0.04, 56);
  tapaDisc.rotation.x = Math.PI / 2;
  tapa.add(tapaDisc);
  const anilloTras = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.055, 16, 56), mAcero);
  anilloTras.position.z = 0.07;
  tapa.add(anilloTras);
  const tornillos = ctx.instancias(new THREE.CylinderGeometry(0.036, 0.036, 0.05, 12), mOro, 8, (i, o) => {
    const a = (i / 8) * Math.PI * 2;
    o.pos = [Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.09];
    o.rot = [Math.PI / 2, 0, 0];
  });
  tapa.add(tornillos);
  reloj.add(tapa);

  // Capa 1: Platina principal con barril de resorte real (Mainspring)
  const platina = new THREE.Group();
  const basePlate = ctx.cilindroBisel(0.95, 0.95, 0.09, mAcero, 0.02, 48);
  basePlate.rotation.x = Math.PI / 2;
  platina.add(basePlate);
  // Espiral interna del resorte real
  const barril = new THREE.Group();
  barril.position.set(-0.32, 0.28, 0.12);
  const barrilAro = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.038, 12, 36), mBronce);
  barril.add(barrilAro);
  const springPts = [];
  for (let i = 0; i <= 90; i++) {
    const p = i / 90;
    const ang = p * Math.PI * 8.5;
    const rad = 0.05 + p * 0.24;
    springPts.push(new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.02));
  }
  const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(springPts), 140, 0.012, 8, false);
  const springMesh = new THREE.Mesh(springGeo, mAcero);
  barril.add(springMesh);
  platina.add(barril);
  reloj.add(platina);

  // Capa 2: Tren de engranajes de latón/oro
  const tren = new THREE.Group();
  const gearCenter = crearEngranaje(0.38, 0.06, 28, mOro, mRubi);
  gearCenter.position.set(0.02, -0.02, 0);
  const gearThird = crearEngranaje(0.24, 0.05, 18, mBronce, mRubi);
  gearThird.position.set(0.46, 0.28, 0.03);
  const gearFourth = crearEngranaje(0.20, 0.05, 15, mOro, mRubi);
  gearFourth.position.set(0.42, -0.34, 0.04);
  tren.add(gearCenter, gearThird, gearFourth);
  reloj.add(tren);

  // Capa 3: Rueda de escape + Volante regulador con espiral vivo (8 latidos/s)
  const escapeGrp = new THREE.Group();
  const escapeWheel = crearEngranaje(0.22, 0.045, 15, mAcento, mRubi);
  escapeWheel.position.set(-0.34, -0.34, 0);
  escapeGrp.add(escapeWheel);
  const volante = new THREE.Group();
  volante.position.set(0.0, -0.44, 0.09);
  const volAro = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 14, 42), mOro);
  volante.add(volAro);
  const volBar = ctx.caja(0.54, 0.045, 0.025, mOro, 0.008);
  volante.add(volBar);
  const volRubi = ctx.cilindroBisel(0.05, 0.05, 0.07, mRubi, 0.01, 16);
  volRubi.rotation.x = Math.PI / 2;
  volante.add(volRubi);
  const hairPts = [];
  for (let i = 0; i <= 70; i++) {
    const p = i / 70;
    const ang = p * Math.PI * 6;
    const rad = 0.04 + p * 0.17;
    hairPts.push(new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.025));
  }
  const hairMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hairPts), 100, 0.007, 6, false),
    mLume
  );
  volante.add(hairMesh);
  escapeGrp.add(volante);
  reloj.add(escapeGrp);

  // Capa 4: Carátula esqueletada + índices luminosos + manecillas
  const caratula = new THREE.Group();
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.075, 18, 64), mAcero);
  caratula.add(bezel);
  const indices = ctx.instancias(new THREE.BoxGeometry(0.036, 0.13, 0.035), mLume, 12, (i, o) => {
    const a = (i / 12) * Math.PI * 2;
    o.pos = [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.03];
    o.rot = [0, 0, a - Math.PI / 2];
  });
  caratula.add(indices);
  const manHora = new THREE.Group();
  const mh = ctx.caja(0.055, 0.46, 0.028, mAcero, 0.01); mh.position.y = 0.18;
  manHora.add(mh);
  const manMin = new THREE.Group();
  const mm = ctx.caja(0.036, 0.68, 0.028, mLume, 0.008); mm.position.y = 0.28;
  manMin.add(mm);
  const manSeg = new THREE.Group();
  const ms = ctx.caja(0.018, 0.78, 0.022, mAcento, 0.004); ms.position.y = 0.26;
  manSeg.add(ms);
  caratula.add(manHora, manMin, manSeg);
  // Corona lateral
  const corona = ctx.cilindroBisel(0.11, 0.11, 0.18, mOro, 0.02, 20);
  corona.rotation.z = Math.PI / 2;
  corona.position.set(1.12, 0, 0);
  caratula.add(corona);
  reloj.add(caratula);

  // Capa 5: Cristal de zafiro protector
  const cristal = new THREE.Group();
  const zafiro = ctx.cilindroBisel(0.99, 0.99, 0.045, mZafiro, 0.015, 56);
  zafiro.rotation.x = Math.PI / 2;
  cristal.add(zafiro);
  reloj.add(cristal);

  // Líneas guía del eje explotado
  const ejeMat = new THREE.LineDashedMaterial({ color: '#ff9661', dashSize: 0.12, gapSize: 0.08, transparent: true, opacity: 0.65 });
  const ejeGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -1.6), new THREE.Vector3(0, 0, 1.9)]);
  const ejeLine = new THREE.Line(ejeGeo, ejeMat);
  ejeLine.computeLineDistances();
  reloj.add(ejeLine);

  // Sombra de contacto + motas de luz cálidas para bokeh
  ctx.sombraContacto([0, 0.01, 0], { radio: 1.55, opacidad: 0.68 });
  const motas = ctx.particulas({
    tipo: 'motas', cantidad: 48, centro: [0, 1.8, -1.4], zona: [6.5, 4.5, 3.8],
    colores: ['#ffd096', '#8ec5ff', '#ff7a4d'], tam: 0.055, velocidad: 0.16, intensidad: 1.8, semilla: 21,
  });

  // ---- Cámara dinámica con cortes rápidos en 0–3 s y macro en el volante ----
  const cam = ctx.camaraPorClaves([
    { t: 0, pos: [1.5, 1.8, 4.9], mira: [0, 1.58, 0], fov: 36, apertura: 0.28 },
    { t: tOpen0, pos: [-2.4, 2.0, 5.2], mira: [0, 1.58, 0.2], fov: 35, apertura: 0.34, ease: 'salida' },
    { t: tOpen1, pos: [5.4, 1.9, 4.3], mira: [0, 1.58, 0.2], fov: 37, apertura: 0.32, ease: 'suave' },
    { t: tTrain, pos: [5.3, 2.15, 3.9], mira: [0.05, 1.55, 0.25], fov: 36, apertura: 0.4, ease: 'suave' },
    { t: tEscape, pos: [-2.8, 1.25, 3.3], mira: [-0.2, 1.25, 0.45], fov: 30, apertura: 0.72, ease: 'suave' },
    { t: tMacro, pos: [0.45, 1.22, 2.7], mira: [0.0, 1.18, 0.55], fov: 27, apertura: 0.85, ease: 'suave' },
    { t: tVol, pos: [-3.4, 1.85, 4.2], mira: [0, 1.58, 0.15], fov: 34, apertura: 0.4, ease: 'suave' },
    { t: tClose, pos: [1.8, 1.9, 4.8], mira: [0, 1.58, 0], fov: 35, apertura: 0.28, ease: 'suave' },
    { t: tEnd, pos: [-0.6, 1.72, 4.35], mira: [0, 1.58, 0], fov: 33, apertura: 0.24, ease: 'suave' },
  ], { deriva: 0.045, continuo: false });

  // ---- Rótulos técnicos en banda media segura (nunca chocan con TopBanner ni AnimatedCaptions) ----
  const rResorte = ctx.rotulo({ texto: 'RESORTE REAL', sub: 'energía enrollada', num: 1, en: barril, fijo: [0.30, 0.28], tema: 'oscuro', acento: ACENTO, tam: 25 });
  const rTren = ctx.rotulo({ texto: 'ENGRANAJES', sub: 'reparten la fuerza', num: 2, en: gearThird, fijo: [0.32, 0.28], tema: 'oscuro', acento: ORO, tam: 25 });
  const rEscape = ctx.rotulo({ texto: 'ESCAPE', sub: '8 golpes por seg', num: 3, en: escapeWheel, fijo: [0.28, 0.29], tema: 'oscuro', acento: ACENTO, tam: 25 });
  const rVolante = ctx.rotulo({ texto: 'VOLANTE', sub: '28.800 alt/hora', num: 4, en: volante, fijo: [0.30, 0.28], tema: 'oscuro', acento: '#7fffe0', tam: 25 });

  const momentos = [
    { t: 0.4, nombre: 'Gancho inicial' },
    { t: Math.min(tOpen1 + 0.5, tEnd * 0.25), nombre: 'Despiece por ejes' },
    { t: Math.min(tTrain + 1.0, tEnd * 0.45), nombre: 'Tren de engranajes' },
    { t: Math.min(tMacro + 0.8, tEnd * 0.62), nombre: 'Macro escape/volante' },
    { t: Math.min(tClose + 1.0, tEnd * 0.85), nombre: 'Reensamblaje' },
    { t: Math.max(0.5, tEnd - 0.6), nombre: 'Hero final' },
  ];

  return {
    momentos,
    pintar(t) {
      // Factor de explosión axial: abre tras tOpen0 y se vuelve a ensamblar en tClose
      const open = ctx.entre(t, tOpen0, tOpen1 + 0.45, 'salidaFuerte');
      const close = ctx.entre(t, tClose - 0.5, tClose + 1.6, 'suaveFuerte');
      const exp = Math.max(0, open * (1 - close));

      tapa.position.z = -1.25 * exp - 0.22;
      platina.position.z = -0.52 * exp - 0.08;
      tren.position.z = 0.08 * exp + 0.04;
      escapeGrp.position.z = 0.62 * exp + 0.14;
      caratula.position.z = 1.15 * exp + 0.25;
      cristal.position.z = 1.68 * exp + 0.36;
      ejeMat.opacity = exp * 0.68;

      // Rotación mecánica real (volante oscila a 4 Hz = 8 alternancias/s = 28.800/h)
      reloj.rotation.y = Math.sin(t * 0.35) * 0.14 + ctx.entre(t, 0, tOpen0, 'salida') * -0.18;
      reloj.position.y = 1.58 + Math.sin(t * 1.1) * 0.045;
      gearCenter.rotation.z = -t * 0.72;
      gearThird.rotation.z = t * 1.44;
      gearFourth.rotation.z = -t * 2.16;
      barril.rotation.z = -t * 0.28;
      // Paso discreto de 8 golpes por segundo en rueda de escape y segundero
      const beatStep = Math.floor(t * 8) / 8;
      escapeWheel.rotation.z = -beatStep * (Math.PI * 2 / 15) * 3;
      volante.rotation.z = Math.sin(t * Math.PI * 8) * 1.05;
      manHora.rotation.z = -(t * 0.08 + 0.8);
      manMin.rotation.z = -(t * 0.38 + 2.2);
      manSeg.rotation.z = -beatStep * (Math.PI * 2 / 18);

      motas.pintar(t, 1);
      cam(t);

      // Rótulos técnicos sincronizados a la narración (sin solapar con TopBanner ni captions)
      rResorte.mostrar(ctx.entre(t, tOpen1, tOpen1 + 0.6) - ctx.entre(t, tTrain - 0.3, tTrain + 0.1));
      rTren.mostrar(ctx.entre(t, tTrain, tTrain + 0.6) - ctx.entre(t, tEscape - 0.3, tEscape + 0.1));
      rEscape.mostrar(ctx.entre(t, tEscape, tEscape + 0.6) - ctx.entre(t, tVol - 0.3, tVol + 0.1));
      rVolante.mostrar(ctx.entre(t, tVol, tVol + 0.6) - ctx.entre(t, tClose - 0.4, tClose));
    },
  };
}
