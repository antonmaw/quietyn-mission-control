/* Mission Control 3D city.
   Three.js, the glTF loader, and the models are served locally (vendor, models).
   The data is still city.json: buildings, nodes, edges, rooms, and desks.
   Licences for each GLB: docs/ASSETS.md. */
(function () {
  const THREE = window.THREE, Nav = window.Nav;
  if (!THREE || !Nav) { console.warn('3D map: Three.js or nav.js is missing'); return; }

  const ALT = Nav.ALTURA;
  let renderer, scene, camera, camPersp, camOrto, canvas, sol, relleno, ambiente, cieloMat, estrellas, luna;
  let suelo, grupoBots, grupoCiudad, faros = [], carteles = [];
  let estado = null, layout = [], porId = {}, edif3 = {}, robots = {};
  let casas = [], vuelta = {}, activoPrevio = {}, casaAbierta = null, haloMat = null, haloSpriteMat = null;
  let abierto = null, focoPlanta = null, firma = '', listo = false, fallo = false, modoPuerta = null;
  let encuadreBarrio = false, encuadreObra = false;
  try {
    encuadreBarrio = new URLSearchParams(location.search).get('encuadre') === 'barrio';
    encuadreObra = new URLSearchParams(location.search).get('encuadre') === 'obra';
  } catch (e) { encuadreBarrio = false; encuadreObra = false; }
  let vistaV = null, vistaEdif = null;
  let relojPrev = 0;
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const pr = Math.min(1.5, window.devicePixelRatio || 1);
  const tmp = new THREE.Vector3();
  const mira = new THREE.Vector3();
  const querer = new THREE.Vector3();
  let panX = 0, panZ = 0, arrastrando = false, orbitYaw = 0;
  const sueloPl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), sueloRc = new THREE.Raycaster(), sueloM = new THREE.Vector2();
  function sueloEn(cx, cy) {
    if (!canvas || !camera) return null;
    const r = canvas.getBoundingClientRect();
    sueloM.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    sueloRc.setFromCamera(sueloM, camera);
    const p = new THREE.Vector3();
    return sueloRc.ray.intersectPlane(sueloPl, p) ? p : null;
  }

  function lienzo(w, h, dibuja, repite) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    dibuja(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repite) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repite[0], repite[1]); }
    return t;
  }
  function matStd(o) {
    return new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.78, metalness: 0.04 }, o));
  }
  function caja(w, h, d, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  function quieto(m) { m.updateMatrix(); m.matrixAutoUpdate = false; return m; }

  /* Poly Haven CC0 textures, served from textures/ (see LICENSE.txt). */
  const cargador = new THREE.TextureLoader();
  function texLocal(url, rx, ry) {
    const t = cargador.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (rx) t.repeat.set(rx, ry);
    return t;
  }
  function texEmis(url) {
    const t = cargador.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.anisotropy = 8;
    return t;
  }
  const emisComercial = texEmis('models/emissive-commercial.png');
  const emisIndustrial = texEmis('models/emissive-industrial.png');
  const texCesped = texLocal('textures/grass.jpg', 22, 22);
  const texAsfalto = texLocal('textures/asphalt.jpg', 1, 1);
  const texAcera = texLocal('textures/cobble.jpg', 1, 1);
  const texPlaza = texLocal('textures/sidewalk.jpg', 4, 4);
  const texLadrillo = texLocal('textures/brick.jpg', 2.4, 1.6);
  const texMadera = texLocal('textures/wood.jpg', 2.6, 2.6);
  const texHormigon = texLocal('textures/concrete.jpg', 1.8, 1.8);
  const texEstuco = texLocal('textures/stucco.jpg', 2.2, 2.2);
  const texCorteza = texLocal('textures/bark.jpg', 1, 2);
  const texChapa = lienzo(128, 128, (g, w, h) => {
    g.fillStyle = '#2a6bb8'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      g.fillStyle = (x / 8) % 2 ? '#4b93e0' : '#1e5694';
      g.fillRect(x, 0, 4, h);
    }
  }, [2.2, 2.2]);
  const texSiding = lienzo(128, 128, (g, w, h) => {
    g.fillStyle = '#d5dde6'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 10) {
      g.fillStyle = (x / 10) % 2 ? '#eef3f8' : '#c5ced8';
      g.fillRect(x, 0, 5, h);
    }
  }, [2.4, 1.6]);
  const texPiedra = lienzo(128, 128, (g, w, h) => {
    g.fillStyle = '#9aa6b5'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7d8a9b'; g.lineWidth = 3;
    for (let y = 8; y < h; y += 32) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 32 : 0;
      for (let x = off; x < w; x += 64) {
        g.beginPath(); g.moveTo(x, row * 32); g.lineTo(x, row * 32 + 32); g.stroke();
      }
    }
  }, [1.8, 1.4]);
  const texPorton = lienzo(128, 160, (g, w, h) => {
    g.fillStyle = '#cfd6e0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#8b97a8'; g.lineWidth = 4;
    g.strokeRect(6, 6, w - 12, h - 12);
    for (let y = 22; y < h - 8; y += 18) {
      g.beginPath(); g.moveTo(12, y); g.lineTo(w - 12, y); g.stroke();
    }
  });
  const texVentana = lienzo(128, 168, (g, w, h) => {
    g.fillStyle = '#ff9a3c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255, 214, 160, .45)';
    g.fillRect(12, 12, w / 2 - 18, h * 0.46 - 16);
    g.fillRect(w / 2 + 6, 12, w / 2 - 18, h * 0.46 - 16);
    g.strokeStyle = '#243044';
    g.lineWidth = 8;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.beginPath();
    g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 6);
    g.moveTo(6, h * 0.46); g.lineTo(w - 6, h * 0.46);
    g.stroke();
  });
  /* Filler facades: wall + warm windows. The emissive map lights only the opening. */
  function texFachada(muro, ven, cols, filas) {
    const dibuja = (modo) => lienzo(128, 192, (g, w, h) => {
      g.fillStyle = modo === 'e' ? '#000000' : muro;
      g.fillRect(0, 0, w, h);
      const cw = w / cols, ch = h / filas;
      for (let y = 0; y < filas; y++) {
        for (let x = 0; x < cols; x++) {
          const px = x * cw + cw * 0.18, py = y * ch + ch * 0.22, ww = cw * 0.6, hh = ch * 0.46;
          g.fillStyle = modo === 'e' ? '#ffb15a' : ven;
          g.fillRect(px, py, ww, hh);
        }
      }
    });
    return new THREE.MeshStandardMaterial({
      map: dibuja('a'),
      emissiveMap: dibuja('e'),
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.65,
      roughness: 0.76,
      metalness: 0.05,
    });
  }
  const matFachadas = [
    texFachada('#c8c2b8', '#f0d2b4', 3, 4),
    texFachada('#8d4e40', '#f2c8a6', 3, 5),
    texFachada('#6d7886', '#f0d0b0', 4, 5),
    texFachada('#1c2836', '#ffc48a', 4, 7),
    texFachada('#5c675f', '#f3d7b8', 3, 4),
  ];
  const matLosa = matStd({ color: '#2c333c', roughness: 0.96, metalness: 0.04 });
  const matCalle = matStd({ color: '#232830', roughness: 0.97, metalness: 0.05 });
  /* Clips the ground on the northwest: in this camera that line is the horizon, and the sky sits above it. */
  const clipNorte = new THREE.Plane(new THREE.Vector3(1, 0, 1).normalize(), 33);
  matLosa.clippingPlanes = [clipNorte];
  matCalle.clippingPlanes = [clipNorte];
  matFachadas.forEach(m => { m.clippingPlanes = [clipNorte]; });
  const geoCopa = new THREE.SphereGeometry(0.5, 8, 6);
  const geoTronco = new THREE.CylinderGeometry(0.16, 0.2, 1, 5);
  const texSolar = lienzo(64, 64, (g, w, h) => {
    g.fillStyle = '#14325c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#9fd4ff'; g.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      g.beginPath(); g.moveTo(i * 16, 2); g.lineTo(i * 16, h - 2); g.stroke();
      g.beginPath(); g.moveTo(2, i * 16); g.lineTo(w - 2, i * 16); g.stroke();
    }
  });
  const texSombra = lienzo(64, 64, g => {
    const grd = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    grd.addColorStop(0, 'rgba(0,0,0,.45)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  });
  const matCesped = matStd({ map: texCesped, color: '#d7e7c4', roughness: 0.96 });
  matCesped.clippingPlanes = [clipNorte];
  const matPaso = new THREE.MeshBasicMaterial({ color: '#f4f6f8' });
  matPaso.clippingPlanes = [clipNorte];
  const matAsfalto = matStd({ map: texAsfalto, color: '#bcbcbc', roughness: 0.9, metalness: 0.04, side: THREE.DoubleSide });
  const matAcera = matStd({ map: texAcera, color: '#e4e0d8', roughness: 0.86, side: THREE.DoubleSide });
  const matMadera = matStd({ map: texMadera, color: '#f0e2cc', roughness: 0.55 });
  const matHormigon = matStd({ map: texHormigon, color: '#d5d2cc', roughness: 0.92 });
  const matMetal = matStd({ color: '#8d97a6', roughness: 0.35, metalness: 0.72 });
  const matCristal = matStd({ color: '#c5e4f2', roughness: 0.06, metalness: 0.55, transparent: true, opacity: 0.45, emissive: '#9fd0ea', emissiveIntensity: 0.04 });
  const matMarco = matStd({ color: '#2c3548', roughness: 0.45, metalness: 0.4 });
  const matTronco = matStd({ map: texCorteza, color: '#c4a07a', roughness: 0.9 });
  const matHoja = matStd({ color: '#6fbf45', roughness: 0.86, flatShading: true });
  const matHoja2 = matStd({ color: '#4f9a32', roughness: 0.86, flatShading: true });
  const matHoja3 = matStd({ color: '#8ed15f', roughness: 0.86, flatShading: true });
  const matChapa = matStd({ map: texChapa, color: '#ffffff', roughness: 0.38, metalness: 0.48 });
  const matPiedra = matStd({ map: texPiedra, color: '#e4ebf2', roughness: 0.74 });
  const matSiding = matStd({ map: texSiding, color: '#f7f9fb', roughness: 0.58, metalness: 0.16 });
  const matPlaza = matStd({ map: texPlaza, color: '#efe8dc', roughness: 0.84 });
  const matAgua = new THREE.MeshStandardMaterial({ color: '#7ec8e0', roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.88, emissive: '#1d6e90', emissiveIntensity: 0.18 });
  function asegurar(el) {
    if (listo || fallo) return listo;
    const avisar = console.error;
    try {
      console.error = function () {};
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    } catch (e) {
      console.error = avisar;
      fallo = true;
      el.innerHTML = '<p class="mapa-vacio"></p>';
      el.firstChild.textContent = (window.MC_I18N && window.MC_I18N.map3dError) || 'The 3D map could not start in this browser.';
      return false;
    }
    console.error = avisar;
    renderer.setPixelRatio(pr);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.localClippingEnabled = true;
    renderer.setClearColor(0x8ec8f2);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);
    canvas = renderer.domElement;
    canvas.setAttribute('aria-label', 'Mission Control city');
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xd5ecff, 80, 210);
    camPersp = new THREE.PerspectiveCamera(38, 1, 0.15, 280);
    camOrto = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.2, 520);
    camera = camOrto;
    camera.position.set(24, 22, 24);

    cieloMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      glslVersion: THREE.GLSL3,
      uniforms: {
        arriba: { value: new THREE.Color('#8ec8f2') },
        abajo: { value: new THREE.Color('#d7ecff') },
        alto: { value: 900 },
      },
      vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 arriba; uniform vec3 abajo; uniform float alto; out vec4 fragColor; void main(){ float t = clamp((gl_FragCoord.y / max(alto, 1.0) - 0.91) / 0.09, 0.0, 1.0); fragColor = vec4(mix(abajo, arriba, t), 1.0); }',
    });
    const cielo = new THREE.Mesh(new THREE.SphereGeometry(170, 24, 16), cieloMat);
    cielo.frustumCulled = false;
    scene.add(cielo);

    const geoEst = new THREE.BufferGeometry();
    const pe = new Float32Array(220 * 3);
    for (let i = 0; i < 220; i++) {
      const u = Math.random() * Math.PI * 2, v = Math.random() * 0.72 + 0.15;
      const r = 150;
      pe[i * 3] = Math.cos(u) * Math.cos(v) * r;
      pe[i * 3 + 1] = Math.sin(v) * r;
      pe[i * 3 + 2] = Math.sin(u) * Math.cos(v) * r;
    }
    geoEst.setAttribute('position', new THREE.BufferAttribute(pe, 3));
    estrellas = new THREE.Points(geoEst, new THREE.PointsMaterial({ color: '#fff', size: 1.15, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true }));
    scene.add(estrellas);
    luna = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshBasicMaterial({ color: '#f4f1e4' }));
    luna.position.set(-40, 38, -20);
    luna.visible = false;
    scene.add(luna);

    ambiente = new THREE.HemisphereLight(0xd6e8ff, 0x3d4a32, 0.72);
    scene.add(ambiente);
    sol = new THREE.DirectionalLight(0xfff4e0, 2.6);
    sol.position.set(28, 42, 16);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    sol.shadow.camera.near = 2;
    sol.shadow.camera.far = 140;
    sol.shadow.camera.left = -72;
    sol.shadow.camera.right = 72;
    sol.shadow.camera.top = 72;
    sol.shadow.camera.bottom = -72;
    sol.shadow.bias = -0.00035;
    sol.shadow.normalBias = 0.045;
    scene.add(sol, sol.target);
    relleno = new THREE.DirectionalLight(0xb9cfff, 0.35);
    relleno.position.set(-18, 12, -10);
    scene.add(relleno);

    suelo = new THREE.Mesh(new THREE.CircleGeometry(54, 48), matCesped);
    suelo.rotation.x = -Math.PI / 2;
    suelo.receiveShadow = true;
    scene.add(suelo);
    /* The dense city covers the ground. No plaza, lagoon, or hills: they left gaps. */

    grupoCiudad = new THREE.Group();
    scene.add(grupoCiudad);
    grupoBots = new THREE.Group();
    scene.add(grupoBots);

    let capa = document.getElementById('rotulos3d');
    if (!capa) {
      capa = document.createElement('div');
      capa.id = 'rotulos3d';
      capa.className = 'rotulos3d';
      el.parentElement.appendChild(capa);
    }
    listo = true;
    cargarCatalogo();
    return true;
  }

  const catalogo = {};
  const medidas = {};
  const mallas = {};
  const matsKit = [];
  let catalogoPedido = false;
  const EDIF_GLB = ['warehouse-a', 'warehouse-b', 'warehouse-c', 'low', 'low-b', 'mid', 'mid-b', 'tall', 'tall-b'];
  const RUTAS_GLB = {
    'warehouse-a': 'models/warehouse-a.glb', 'warehouse-b': 'models/warehouse-b.glb', 'warehouse-c': 'models/warehouse-c.glb',
    'low': 'models/low.glb', 'low-b': 'models/low-b.glb',
    'mid': 'models/mid.glb', 'mid-b': 'models/mid-b.glb',
    'tall': 'models/tall.glb', 'tall-b': 'models/tall-b.glb',
    'parasol': 'models/parasol.glb', 'parasol-b': 'models/parasol-b.glb',
    'solar': 'models/solar.glb', 'chimney': 'models/chimney.glb',
    'road-straight': 'models/road-straight.glb', 'road-cross': 'models/road-cross.glb', 'road-crossing': 'models/road-crossing.glb',
    'lamp-kit': 'models/lamp-kit.glb',
    'car-sedan': 'models/car-sedan.glb', 'car-van': 'models/car-van.glb', 'car-taxi': 'models/car-taxi.glb',
    'table_medium': 'models/table_medium.glb', 'chair_B': 'models/chair_B.glb',
    'lamp_table': 'models/lamp_table.glb', 'cactus_small_A': 'models/cactus_small_A.glb',
    'robot': 'models/robot.glb',
  };

  function medirMallas(obj) {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3();
    let alguna = false;
    obj.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
      alguna = true;
    });
    if (!alguna) box.set(new THREE.Vector3(), new THREE.Vector3(1, 1, 1));
    return {
      minY: box.min.y,
      maxY: box.max.y,
      size: box.getSize(new THREE.Vector3()),
      center: box.getCenter(new THREE.Vector3()),
    };
  }
  function tomarMallas(gltf) {
    gltf.scene.updateMatrixWorld(true);
    const out = [];
    gltf.scene.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      const pos = o.geometry.getAttribute('position');
      if (!pos || !pos.count) return;
      const arr = pos.array;
      for (let i = 0; i < arr.length; i++) if (!isFinite(arr[i])) return;
      const local = o.matrixWorld.clone();
      const e = local.elements;
      for (let i = 0; i < 16; i++) if (!isFinite(e[i])) return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      out.push({ geo: o.geometry, mat, local });
    });
    return out;
  }
  function prepararEmisivo(clave) {
    const src = catalogo[clave];
    if (!src) return;
    const emis = clave.indexOf('nave') === 0 ? emisIndustrial : emisComercial;
    src.scene.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const lista = Array.isArray(o.material) ? o.material : [o.material];
      lista.forEach(m => {
        if (!m || !m.map || matsKit.indexOf(m) >= 0) return;
        m.emissiveMap = emis;
        m.emissive = new THREE.Color('#ffffff');
        m.emissiveIntensity = 0.42;
        m.needsUpdate = true;
        matsKit.push(m);
      });
    });
  }
  function cargarCatalogo() {
    if (catalogoPedido || !window.GLTFLoader) return;
    catalogoPedido = true;
    const loader = new window.GLTFLoader();
    if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);
    const claves = Object.keys(RUTAS_GLB);
    let pendientes = claves.length;
    const fin = () => {
      pendientes -= 1;
      if (pendientes > 0) return;
      EDIF_GLB.forEach(prepararEmisivo);
      if (catalogo.robot && catalogo.robot.animations) {
        const mixer = new THREE.AnimationMixer(catalogo.robot.scene);
        const idle = catalogo.robot.animations.find(c => /Idle/.test(c.name));
        if (idle) mixer.clipAction(idle).play();
        mixer.update(0.2);
      }
      claves.forEach(k => {
        if (!catalogo[k]) return;
        medidas[k] = medirMallas(catalogo[k].scene);
        mallas[k] = tomarMallas(catalogo[k]);
      });
      window.__kits = claves.filter(k => catalogo[k]).length;
      window.__kitsFaltan = claves.filter(k => !catalogo[k]);
      firma = '';
      Object.keys(robots).forEach(id => { grupoBots.remove(robots[id]); delete robots[id]; });
      if (estado) sincronizar(estado);
    };
    claves.forEach(k => {
      loader.load(RUTAS_GLB[k], gltf => { catalogo[k] = gltf; fin(); }, undefined, () => fin());
    });
  }
  function mallaInstancia(clave, n, sombra) {
    const partes = mallas[clave];
    if (!partes || !n) return [];
    return partes.map(parte => {
      const inst = new THREE.InstancedMesh(parte.geo, parte.mat, n);
      inst.frustumCulled = false;
      inst.castShadow = !!sombra;
      inst.receiveShadow = true;
      inst.userData.local = parte.local;
      grupoCiudad.add(inst);
      return inst;
    });
  }
  function matrizFina(m) {
    if (!m || !m.elements) return false;
    for (let i = 0; i < 16; i++) if (!isFinite(m.elements[i])) return false;
    return true;
  }
  function instanciar(clave, matrices, sombra) {
    const partes = mallas[clave];
    const buenas = (matrices || []).filter(matrizFina);
    if (!partes || !buenas.length) return;
    partes.forEach(parte => {
      const inst = new THREE.InstancedMesh(parte.geo, parte.mat, buenas.length);
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < buenas.length; i++) {
        m4.multiplyMatrices(buenas[i], parte.local);
        if (!matrizFina(m4)) continue;
        inst.setMatrixAt(i, m4);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.frustumCulled = false;
      inst.castShadow = !!sombra;
      inst.receiveShadow = true;
      grupoCiudad.add(inst);
    });
  }
  function matrizSuelo(x, z, yaw, s, y) {
    const m = new THREE.Matrix4();
    m.compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)),
      new THREE.Vector3(s, s, s)
    );
    return m;
  }
  let loteCalle = null;
  let loteCoche = null;

  function cinta(puntos, ancho, y, material) {
    if (puntos.length < 2) return;
    const pos = [], uv = [], idx = [];
    let base = 0, rec = 0;
    for (let i = 0; i < puntos.length - 1; i++) {
      const a = puntos[i], b = puntos[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const L = Math.hypot(dx, dz) || 1;
      const px = -dz / L * ancho * 0.5, pz = dx / L * ancho * 0.5;
      pos.push(a[0] + px, y, a[1] + pz, a[0] - px, y, a[1] - pz, b[0] - px, y, b[1] - pz, b[0] + px, y, b[1] + pz);
      const v1 = rec + L;
      uv.push(0, rec / 2.6, 1, rec / 2.6, 1, v1 / 2.6, 0, v1 / 2.6);
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      base += 4; rec = v1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, material);
    m.receiveShadow = true;
    m.castShadow = false;
    grupoCiudad.add(m);
  }

  const ANCHO_ACERA = 2.05;
  const ANCHO_ASFALTO = 1.22;
  function disco(x, z, radio, y, material) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(radio, 22), material);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    grupoCiudad.add(m);
    return m;
  }
  function dentroHuella(x, z, margen) {
    for (let i = 0; i < layout.length; i++) {
      const b = layout[i];
      const l = Nav.localDe(b, x, z);
      if (Math.abs(l.lx) < b.ancho / 2 + margen && Math.abs(l.lz) < b.fondo / 2 + margen) return b;
    }
    const relleno = window.LayoutExterior && LayoutExterior.relleno;
    if (relleno) {
      for (let i = 0; i < relleno.length; i++) {
        const r = relleno[i];
        if (Math.abs(x - r.x) < (r.ancho || 6) / 2 + margen && Math.abs(z - r.z) < (r.fondo || 5) / 2 + margen) return r;
      }
    }
    return null;
  }
  function tramoLibre(a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const L = Math.hypot(dx, dz) || 1;
    const pasos = Math.max(2, Math.ceil(L / 0.55));
    let hit = null;
    for (let i = 1; i < pasos; i++) {
      hit = dentroHuella(a[0] + dx * (i / pasos), a[1] + dz * (i / pasos), 0.12);
      if (hit) break;
    }
    if (!hit) return [[a, b]];
    const margen = 1.45;
    const esquinas = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => {
      const w = Nav.localAMundo(hit, sx * (hit.ancho / 2 + margen), 0, sz * (hit.fondo / 2 + margen));
      return [w.x, w.z];
    });
    esquinas.sort((p, q) => (Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(b[0] - p[0], b[1] - p[1])) - (Math.hypot(q[0] - a[0], q[1] - a[1]) + Math.hypot(b[0] - q[0], b[1] - q[1])));
    for (let i = 0; i < esquinas.length; i++) {
      const e = esquinas[i];
      const medioAE = dentroHuella((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, 0.05);
      const medioEB = dentroHuella((b[0] + e[0]) / 2, (b[1] + e[1]) / 2, 0.05);
      if (!medioAE && !medioEB) return [[a, e], [e, b]];
    }
    return [[a, b]];
  }
  function conCalle() { return !!(loteCalle && mallas['road-straight']); }
  function pintarTramo(a, b) {
    if (conCalle()) {
        const s = 2.55;
      tramoLibre(a, b).forEach(par => {
        const p = par[0], q = par[1];
        const dx = q[0] - p[0], dz = q[1] - p[1];
        const L = Math.hypot(dx, dz) || 1;
        const n = Math.max(1, Math.ceil(L / (s * 0.9)));
        const yaw = Math.atan2(dx, dz);
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          loteCalle.recta.push(matrizSuelo(p[0] + dx * t, p[1] + dz * t, yaw, s, 0.09));
        }
      });
      return;
    }
    tramoLibre(a, b).forEach(par => {
      cinta(par, ANCHO_ACERA, 0.04, matAcera);
      cinta(par, ANCHO_ASFALTO, 0.07, matAsfalto);
    });
  }
  function cruce(x, z, paso) {
    if (conCalle()) {
      const yaw = (loteCalle.cruce.length % 4) * (Math.PI / 2);
      loteCalle.cruce.push(matrizSuelo(x, z, yaw, 2.55, 0.095));
      if (paso && mallas['road-crossing']) loteCalle.paso.push(matrizSuelo(x, z, yaw, 2.55, 0.11));
      return;
    }
    disco(x, z, ANCHO_ACERA * 0.5, 0.05, matAcera);
    disco(x, z, ANCHO_ASFALTO * 0.5, 0.08, matAsfalto);
  }
  function callesDe(nodos, aristas, calles) {
    loteCalle = mallas['road-straight'] ? { recta: [], cruce: [], paso: [] } : null;
    const mundo = id => { const p = nodos[id]; if (!p) return null; const w = Nav.aMundo(p[0], p[1]); return [w[0], w[1]]; };
    const grado = {};
    const rumbo = {};
    const vistos = new Set();
    (aristas || []).forEach(e => {
      const k = [e[0], e[1]].sort().join('|');
      if (vistos.has(k) || !nodos[e[0]] || !nodos[e[1]]) return;
      vistos.add(k);
      grado[e[0]] = (grado[e[0]] || 0) + 1;
      grado[e[1]] = (grado[e[1]] || 0) + 1;
      const a = mundo(e[0]), b = mundo(e[1]);
      pintarTramo(a, b);
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      if (rumbo[e[0]] == null) rumbo[e[0]] = ang;
      if (rumbo[e[1]] == null) rumbo[e[1]] = ang;
    });
    Object.keys(grado).forEach(id => {
      const w = mundo(id);
      if (w && !dentroHuella(w[0], w[1], 0.02)) {
        cruce(w[0], w[1], grado[id] >= 3);
        if (grado[id] >= 3) cebra(w[0], w[1], rumbo[id] || 0);
      }
    });
    /* Loose polylines snap to the nearest node and end in a roundabout, so no ribbons hang in empty space. */
    (calles || []).forEach(c => {
      const pts = (c.pts || []).map(p => { const w = Nav.aMundo(p[0], p[1]); return [w[0], w[1]]; }).filter(p => p && isFinite(p[0]));
      if (pts.length < 2) return;
      let mejor = null, dist = 1e9, extremo = 0;
      [0, pts.length - 1].forEach(ix => {
        Object.keys(nodos).forEach(id => {
          const w = mundo(id);
          if (!w) return;
          const d = Math.hypot(w[0] - pts[ix][0], w[1] - pts[ix][1]);
          if (d < dist) { dist = d; mejor = w; extremo = ix; }
        });
      });
      if (!mejor || dist > 8.5) return;
      const cadena = extremo === 0 ? pts : pts.slice().reverse();
      const poly = [mejor].concat(cadena);
      for (let i = 0; i < poly.length - 1; i++) pintarTramo(poly[i], poly[i + 1]);
      const fin = poly[poly.length - 1];
      if (!dentroHuella(fin[0], fin[1], 0.2)) cruce(fin[0], fin[1], false);
      cruce(mejor[0], mejor[1], false);
    });
    if (loteCalle) {
      instanciar('road-straight', loteCalle.recta, false);
      instanciar('road-cross', loteCalle.cruce, false);
      instanciar('road-crossing', loteCalle.paso, false);
      loteCalle = null;
    }
  }

  function arbol(x, z, s, hoja) {
    const g = new THREE.Group();
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * s, 0.1 * s, 0.48 * s, 5), matTronco);
    tronco.position.y = 0.24 * s; tronco.castShadow = true;
    const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46 * s, 0), hoja);
    copa.position.y = 0.72 * s; copa.castShadow = true;
    const copa2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28 * s, 0), hoja);
    copa2.position.set(0.18 * s, 0.95 * s, 0.08 * s); copa2.castShadow = true;
    g.add(tronco, copa, copa2);
    g.position.set(x, 0, z);
    grupoCiudad.add(g);
  }
  function arbusto(x, z, s) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 * s, 0), matHoja3);
    m.position.set(x, 0.16 * s, z);
    m.castShadow = true;
    grupoCiudad.add(m);
  }

  function farola(x, z, luz) {
    const g = new THREE.Group();
    const negro = matStd({ color: '#1b2330', roughness: 0.42, metalness: 0.45 });
    let cabeza;
    if (catalogo['lamp-kit']) {
      const f = catalogo['lamp-kit'].scene.clone(true);
      const s = 3.6;
      f.scale.setScalar(s);
      const med = medidas['lamp-kit'];
      if (med) f.position.y = -med.minY * s;
      f.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      g.add(f);
      cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffc56a', emissiveIntensity: 0.35, roughness: 0.28 }));
      cabeza.position.y = (med ? med.maxY : 0.67) * s;
      g.add(cabeza);
    } else {
      const poste = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 2.25, 6), negro);
      poste.position.y = 1.12; poste.castShadow = true;
      cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff6d8', emissive: '#ffc56a', emissiveIntensity: 0.35, roughness: 0.28 }));
      cabeza.position.y = 2.32;
      const tapa = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 8), negro);
      tapa.position.y = 2.5;
      g.add(poste, cabeza, tapa);
    }
    const charco = new THREE.Mesh(new THREE.CircleGeometry(2.1, 18), new THREE.MeshBasicMaterial({ color: '#ffb15a', transparent: true, opacity: 0, depthWrite: false }));
    charco.rotation.x = -Math.PI / 2;
    charco.position.y = 0.04;
    g.add(charco);
    g.position.set(x, 0, z);
    grupoCiudad.add(g);
    let point = null;
    if (luz && faros.length < 8) {
      point = new THREE.PointLight(0xffc98a, 0, 14, 1.6);
      point.position.set(x, 2.3, z);
      scene.add(point);
      faros.push({ point, cabeza, charco });
    }
    return { cabeza, point, charco };
  }

  function cebra(x, z, ang) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: '#f7f8fa', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    for (let i = -3; i <= 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 1.2), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(i * 0.28, 0.1, 0);
      m.receiveShadow = false;
      g.add(m);
    }
    g.position.set(x, 0, z);
    g.rotation.y = ang;
    grupoCiudad.add(g);
  }

  const COLORES_COCHE = ['#e24b4b', '#f4f1ea', '#3a6fd8', '#f0c14a', '#3caf6e', '#7a4cc4'];
  const CLAVES_COCHE = ['car-sedan', 'car-van', 'car-taxi'];
  function coche(x, z, yaw, color, indice) {
    const clave = CLAVES_COCHE[(indice || 0) % CLAVES_COCHE.length];
    if (loteCoche && mallas[clave]) {
      const s = 0.55;
      const med = medidas[clave];
      const y = med ? -med.minY * s + 0.02 : 0.02;
      loteCoche[clave].push(matrizSuelo(x, z, yaw + Math.PI / 2, s, y));
      return;
    }
    const g = new THREE.Group();
    const carro = matStd({ color, roughness: 0.38, metalness: 0.28 });
    const vidrio = matStd({ color: '#b9d7ea', roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.8 });
    const rueda = matStd({ color: '#1a1d22', roughness: 0.85 });
    g.add(caja(0.92, 0.26, 0.46, carro, 0, 0.26, 0));
    g.add(caja(0.46, 0.22, 0.4, vidrio, -0.02, 0.46, 0));
    [[-0.26, 0.2], [-0.26, -0.2], [0.26, 0.2], [0.26, -0.2]].forEach(([px, pz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 8), rueda);
      w.rotation.z = Math.PI / 2;
      w.position.set(px, 0.09, pz);
      g.add(w);
    });
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    g.scale.setScalar(1.2);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    grupoCiudad.add(g);
  }

  function placa(texto, fondo, tinta, w, h) {
    const t = lienzo(1024, 256, g => {
      g.fillStyle = fondo; g.fillRect(0, 0, 1024, 256);
      g.fillStyle = tinta; g.font = '700 132px sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(texto, 512, 136);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, depthTest: false }));
    m.renderOrder = 6;
    return m;
  }
  /* The sign faces the camera (the plane's +Z) so the text does not warp or mirror. */
  function caraACamara(m, yaw) {
    const mundo = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0.78, 1).normalize());
    const padre = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw || 0);
    m.quaternion.copy(padre.clone().invert()).multiply(mundo);
    carteles.push(m);
    return m;
  }

  function estiloDe(b) {
    const salas = (b.plantas || []).map(p => p.sala || '');
    const n = salas.length;
    if (salas.indexOf('ops') >= 0 && n <= 2) return 'ops';
    if (salas[0] === 'boss') return 'torre';
    if (salas[0] === 'dev' && salas.indexOf('ideas') >= 0) return 'terraza';
    if (salas[0] === 'meeting' && n >= 4) return 'cristal';
    if (salas[0] === 'meeting') return 'sede';
    if (n <= 2 && salas.indexOf('dev') >= 0) return 'estudio';
    if (salas.filter(s => s === 'dev').length >= 2) return 'tecnica';
    return 'oficinas';
  }
  const PIEL = {
    torre: { marco: '#2a3344', ladrillo: false },
    oficinas: { marco: '#2a3344', ladrillo: false },
    estudio: { marco: '#3a2a24', ladrillo: true },
    sede: { marco: '#2a3344', ladrillo: false },
    ops: { marco: '#1c2634', ladrillo: false },
    tecnica: { marco: '#1c2430', ladrillo: false },
    terraza: { marco: '#2c3544', ladrillo: false },
    cristal: { marco: '#2a3344', ladrillo: false },
  };
  function instancias(lista, geo, material, padre) {
    if (!lista.length) return null;
    const inst = new THREE.InstancedMesh(geo, material, lista.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    lista.forEach((v, i) => {
      q.setFromEuler(new THREE.Euler(0, v.rot, 0));
      m4.compose(p.set(v.lx, v.ly, v.lz), q, s);
      inst.setMatrixAt(i, m4);
    });
    inst.castShadow = false;
    inst.receiveShadow = true;
    padre.add(inst);
    return inst;
  }
  function huecosDe(b, ancho, fondo, hueco) {
    const n = Math.max(1, b.plantas.length);
    const zF = -fondo / 2;
    const nave = !!b.nave;
    const frente = [], lado = [], fondoL = [];
    const anchoV = nave ? 0.78 : 1.12;
    const altoV = nave ? 0.72 : 1.48;
    const meter = (lista, lx, y, lz, rot) => lista.push({ lx, ly: y, lz, rot });
    for (let i = 0; i < n; i++) {
      const y = i * ALT + (nave ? 1.85 : 1.7);
      const plantaBajaNave = nave && i === 0;
      if (!plantaBajaNave) {
        if (i === 0) {
          meter(frente, -(hueco / 2 + 0.95), y, zF - 0.12, 0);
          meter(frente, hueco / 2 + 0.95, y, zF - 0.12, 0);
        } else {
          [-0.32, 0, 0.32].forEach(t => meter(frente, ancho * t, y, zF - 0.12, 0));
        }
        [-0.2, 0.2].forEach(t => {
          meter(lado, -ancho / 2 - 0.12, y, fondo * t, Math.PI / 2);
          meter(lado, ancho / 2 + 0.12, y, fondo * t, Math.PI / 2);
        });
        meter(fondoL, -ancho * 0.22, y, fondo / 2 + 0.12, 0);
        meter(fondoL, ancho * 0.22, y, fondo / 2 + 0.12, 0);
      }
    }
    return { frente, lado, fondoL, anchoV, altoV };
  }
  const cachePiel = new Map();
  function texturaPiel(b, ancho, alto, puerta) {
    const pisos = Math.max(1, (b.plantas || []).length);
    const nave = !!b.nave;
    const ladrillo = !nave && estiloDe(b) === 'estudio';
    const cols = nave ? 4 : (ancho >= 5.8 ? 3 : 2);
    const clave = [nave ? 'n' : 'o', ladrillo ? 'l' : 'p', pisos, puerta ? 'd' : 's', cols, Math.round(ancho * 20), Math.round(alto * 20)].join(':');
    if (cachePiel.has(clave)) return cachePiel.get(clave);
    const W = 512;
    const H = Math.max(320, Math.round(512 * (alto / Math.max(0.8, ancho))));
    const tex = lienzo(W, H, (g) => {
      if (nave) {
        g.fillStyle = '#d7e0e8';
        g.fillRect(0, 0, W, H);
        for (let x = 0; x < W; x += 16) {
          g.fillStyle = (x / 16) % 2 ? '#f4f7fb' : '#c3ced8';
          g.fillRect(x, 0, 8, H);
        }
      } else if (ladrillo) {
        g.fillStyle = '#b5654c';
        g.fillRect(0, 0, W, H);
        g.strokeStyle = '#7c4032';
        g.lineWidth = 2;
        const bh = 16;
        for (let y = 0; y < H; y += bh) {
          g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
          const off = ((y / bh) | 0) % 2 ? 26 : 0;
          for (let x = off; x < W; x += 52) {
            g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + bh); g.stroke();
          }
        }
      } else {
        g.fillStyle = '#8d97a6';
        g.fillRect(0, 0, W, H);
        g.strokeStyle = 'rgba(55, 64, 78, .45)';
        g.lineWidth = 2;
        for (let y = 0; y < H; y += 34) {
          g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
          const off = ((y / 34) | 0) % 2 ? 40 : 8;
          for (let x = off; x < W; x += 78) {
            g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 34); g.stroke();
          }
        }
      }
      const pisoH = H / pisos;
      const margen = W * 0.07;
      const hueco = W - margen * 2;
      const sep = Math.max(8, W * 0.028);
      const celda = (hueco - sep * (cols - 1)) / cols;
      for (let i = 0; i < pisos; i++) {
        const top = H - (i + 1) * pisoH;
        const baja = i === 0;
        if (nave && baja && puerta) {
          [-1, 1].forEach(s => {
            const gw = W * 0.36, gh = pisoH * 0.78;
            const gx = W * 0.5 + s * W * 0.2 - gw / 2;
            const gy = top + pisoH * 0.14;
            g.fillStyle = '#b7c2ce';
            g.fillRect(gx, gy, gw, gh);
            g.strokeStyle = '#5e6a78';
            g.lineWidth = 5;
            g.strokeRect(gx + 2, gy + 2, gw - 4, gh - 4);
            for (let yy = gy + 14; yy < gy + gh - 8; yy += 14) {
              g.beginPath(); g.moveTo(gx + 8, yy); g.lineTo(gx + gw - 8, yy); g.stroke();
            }
          });
        } else {
          const yv = top + pisoH * 0.12;
          const hv = pisoH * 0.7;
          for (let c = 0; c < cols; c++) {
            const centro = c === (cols / 2 | 0) && cols % 2 === 1;
            if (baja && puerta && !nave && centro) continue;
            const x0 = margen + c * (celda + sep);
            const grd = g.createLinearGradient(0, yv, 0, yv + hv);
            grd.addColorStop(0, '#ffd19a');
            grd.addColorStop(0.45, '#ff8f3a');
            grd.addColorStop(1, '#e15e22');
            g.fillStyle = grd;
            g.fillRect(x0, yv, celda, hv);
            g.fillStyle = 'rgba(255, 236, 210, .35)';
            g.fillRect(x0 + 4, yv + 4, celda * 0.42, hv * 0.28);
            g.fillStyle = 'rgba(92, 48, 28, .38)';
            const mesas = Math.max(1, Math.round(celda / 78));
            for (let m = 0; m < mesas; m++) {
              const dx = x0 + celda * (m + 0.22) / mesas;
              g.fillRect(dx, yv + hv * 0.62, celda / mesas * 0.5, hv * 0.08);
            }
            g.strokeStyle = '#1e2838';
            g.lineWidth = Math.max(3, W * 0.008);
            g.beginPath();
            g.moveTo(x0 + celda / 2, yv); g.lineTo(x0 + celda / 2, yv + hv);
            g.moveTo(x0, yv + hv * 0.46); g.lineTo(x0 + celda, yv + hv * 0.46);
            g.stroke();
            g.lineWidth = Math.max(5, W * 0.014);
            g.strokeStyle = '#2c3648';
            g.strokeRect(x0, yv, celda, hv);
          }
        }
        g.fillStyle = nave ? '#7f93a8' : (ladrillo ? '#6e3a2e' : '#6c7684');
        g.fillRect(0, top + pisoH - 7, W, 7);
      }
      if (puerta && !nave) {
        const dh = H * Math.min(0.42, 2.2 / alto);
        const dw = W * Math.min(0.34, 1.45 / ancho);
        g.clearRect((W - dw) / 2, H - dh, dw, dh);
      }
    });
    cachePiel.set(clave, tex);
    return tex;
  }
  function lamina(ancho, alto, tex, x, y, z, rotY, transparente) {
    const mat = new THREE.MeshStandardMaterial({
      map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.22,
      roughness: 0.8, metalness: 0.02, transparent: !!transparente, alphaTest: transparente ? 0.15 : 0,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, alto), mat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.receiveShadow = true;
    return { m, mat };
  }
  function maceta(padre, x, z) {
    const g = new THREE.Group();
    g.add(quieto(caja(0.32, 0.22, 0.32, matStd({ color: '#c4b49a', roughness: 0.8 }), 0, 0.14, 0)));
    const hoja = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), matHoja);
    hoja.position.y = 0.32;
    hoja.castShadow = true;
    g.add(hoja);
    g.position.set(x, 0, z);
    padre.add(g);
  }

  function antena(tejado, x, y, z, s) {
    const k = s || 1;
    const metal = matStd({ color: '#c5ced8', metalness: 0.72, roughness: 0.22 });
    tejado.add(quieto(caja(0.07, 0.55 * k, 0.07, matMetal, x, y + 0.28 * k, z)));
    const plato = new THREE.Mesh(new THREE.SphereGeometry(0.42 * k, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.38), metal);
    plato.scale.set(1, 1, 0.42);
    plato.position.set(x, y + 0.62 * k, z);
    plato.rotation.x = -1.05;
    plato.rotation.y = 0.55;
    plato.castShadow = true;
    tejado.add(plato);
    tejado.add(quieto(caja(0.03, 0.03, 0.28 * k, matMetal, x + 0.02, y + 0.64 * k, z + 0.08 * k)));
    const lnb = new THREE.Mesh(new THREE.SphereGeometry(0.05 * k, 8, 6), metal);
    lnb.position.set(x + 0.02, y + 0.64 * k, z + 0.22 * k);
    tejado.add(lnb);
  }
  function sombrilla(tejado, x, y, z, color) {
    tejado.add(quieto(caja(0.05, 0.95, 0.05, matMetal, x, y + 0.5, z)));
    const copa = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.28, 8), matStd({ color, roughness: 0.55 }));
    copa.position.set(x, y + 1.02, z);
    copa.castShadow = true;
    tejado.add(copa);
  }
  function placas(tejado, x, y, z, w, d) {
    const m = caja(w, 0.05, d, matStd({ map: texSolar, color: '#d7ecff', metalness: 0.35, roughness: 0.32, emissive: '#16345c', emissiveIntensity: 0.2 }), x, y, z);
    m.rotation.x = -0.22;
    tejado.add(m);
  }
  function chimenea(tejado, x, y, z, h) {
    tejado.add(quieto(caja(0.16, h, 0.16, matStd({ color: '#5c656e', roughness: 0.55, metalness: 0.22 }), x, y + h / 2, z)));
    tejado.add(quieto(caja(0.24, 0.06, 0.24, matStd({ color: '#3a424c', metalness: 0.35, roughness: 0.45 }), x, y + h, z)));
  }
  function coronar(tejado, estilo, ancho, fondo, alto, nave) {
    const peto = matStd({ color: '#8e9aab', roughness: 0.62, metalness: 0.12 });
    if (nave) {
      const izq = caja(ancho + 0.5, 0.12, fondo * 0.74, matChapa, 0, alto + 0.78, -fondo * 0.18);
      izq.rotation.x = 0.4;
      const der = caja(ancho + 0.5, 0.12, fondo * 0.74, matChapa, 0, alto + 0.78, fondo * 0.18);
      der.rotation.x = -0.4;
      tejado.add(quieto(izq), quieto(der));
      tejado.add(quieto(caja(ancho + 0.15, 0.14, 0.16, matStd({ color: '#1e5694', metalness: 0.35, roughness: 0.4 }), 0, alto + 1.2, 0)));
      return;
    }
    tejado.add(quieto(caja(ancho + 0.7, 0.16, fondo + 0.7, matChapa, 0, alto + 0.1, 0)));
    tejado.add(quieto(caja(ancho + 0.18, 0.26, 0.08, peto, 0, alto + 0.26, -fondo / 2)));
    tejado.add(quieto(caja(ancho + 0.18, 0.26, 0.08, peto, 0, alto + 0.26, fondo / 2)));
    tejado.add(quieto(caja(0.08, 0.26, fondo + 0.1, peto, -ancho / 2, alto + 0.26, 0)));
    tejado.add(quieto(caja(0.08, 0.26, fondo + 0.1, peto, ancho / 2, alto + 0.26, 0)));
    const y = alto + 0.28;
    if (estilo === 'terraza') {
      sombrilla(tejado, -ancho * 0.3, y, -fondo * 0.22, '#f7f4ee');
      sombrilla(tejado, ancho * 0.28, y, fondo * 0.2, '#f28a3c');
      tejado.add(quieto(caja(0.7, 0.08, 0.7, matStd({ color: '#e7d3b0', roughness: 0.7 }), 0.02, y + 0.16, 0.04)));
      tejado.add(quieto(caja(0.55, 0.28, 0.55, matStd({ color: '#6d8a62', roughness: 0.8 }), -ancho * 0.28, y + 0.12, fondo * 0.18)));
    }
    if (estilo === 'cristal' || estilo === 'sede') {
      chimenea(tejado, ancho * 0.36, y, fondo * 0.22, 1.35);
      chimenea(tejado, ancho * 0.32, y, fondo * 0.02, 0.85);
    }
    if (estilo === 'cristal' || estilo === 'tecnica' || estilo === 'sede' || estilo === 'oficinas') {
      placas(tejado, estilo === 'cristal' ? -ancho * 0.08 : ancho * 0.05, y + 0.08, 0, ancho * 0.42, fondo * 0.32);
    }
    if (estilo === 'tecnica' || estilo === 'oficinas') {
      tejado.add(quieto(caja(ancho * 0.28, 0.42, fondo * 0.22, matStd({ color: '#d5e4f2', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.72, emissive: '#ffb06a', emissiveIntensity: 0.15 }), -ancho * 0.16, y + 0.28, -fondo * 0.08)));
    }
  }
  function estrella(g, x, y, n, R, r) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / n;
      const rad = i % 2 ? r : R;
      const px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
  }
  /* Small orange Q #F28A3C on the construction sign. Own geometry and letter. */
  function logoQ() {
    const tex = lienzo(256, 256, (g) => {
      g.clearRect(0, 0, 256, 256);
      g.fillStyle = '#F28A3C';
      g.font = '700 188px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('Q', 128, 138);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
    m.renderOrder = 6;
    return m;
  }

  /* One floor per finished milestone. Tall projects get lower floors so they do not hide the block behind. */
  function altoPlanta(b) { return Math.min(2.35, 15 / Math.max(1, (b.hitos || []).length)); }
  const MUROS_HITOS = ['#f0e2c6', '#e7a684', '#dfe6ee', '#d99a90', '#cfdcc4', '#ecdca0'];
  function pilaPlantas(destino, b, plantas, hP) {
    const ancho = b.ancho, fondo = b.fondo, zF = -fondo / 2;
    const v = variante(b.id);
    const muro = matStd({ map: v % 2 && !b.color ? texLadrillo : texEstuco, color: b.color || MUROS_HITOS[v % MUROS_HITOS.length], roughness: 0.82 });
    const forjado = matStd({ color: '#eef1f4', roughness: 0.7 });
    const ven = matStd({ color: '#9fb8cc', emissive: '#ff9a3c', emissiveIntensity: 0, roughness: 0.2, metalness: 0.2 });
    ven.userData.hitos = true;
    const hueco = hP * 0.46;
    for (let p = 0; p < plantas; p++) {
      const y0 = p * hP;
      destino.add(quieto(caja(ancho, hP, fondo, muro, 0, y0 + hP / 2, 0)));
      destino.add(quieto(caja(ancho + 0.14, 0.1, fondo + 0.14, forjado, 0, y0 + hP - 0.05, 0)));
      const yv = y0 + hP * 0.52;
      [-0.32, 0, 0.32].forEach(u => {
        if (p > 0 || u !== 0) destino.add(quieto(caja(1.2, hueco, 0.07, ven, ancho * u, yv, zF - 0.03)));
        destino.add(quieto(caja(1.2, hueco, 0.07, ven, ancho * u, yv, fondo / 2 + 0.03)));
        [-1, 1].forEach(s => destino.add(quieto(caja(0.07, hueco, 1.05, ven, s * (ancho / 2 + 0.03), yv, fondo * u))));
      });
    }
    destino.add(quieto(caja(1.2, Math.min(1.9, hP * 0.86), 0.06, matStd({ color: '#2c3544', roughness: 0.42, metalness: 0.35 }), 0, Math.min(1.9, hP * 0.86) / 2, zF - 0.03)));
    return ven;
  }
  function cascaronHitos(frente, tejado, b) {
    const hP = altoPlanta(b), alto = b.hitos.length * hP;
    const vis = visualDe(b), ancho = b.ancho, fondo = b.fondo;
    b._ven = pilaPlantas(frente, b, b.hitos.length, hP);
    tejado.add(quieto(caja(ancho + 0.4, 0.22, fondo + 0.4, matStd({ color: '#2c333c', roughness: 0.62, metalness: 0.16 }), 0, alto + 0.11, 0)));
    placas(tejado, -ancho * 0.1, alto + 0.36, 0, ancho * 0.56, fondo * 0.5);
    antena(tejado, ancho * 0.36, alto + 0.2, fondo * 0.28, 1.6);
    const toldo = caja(Math.min(4.4, ancho * 0.7), 0.08, 1.2, matStd({ color: vis.toldo || '#1f7a45', roughness: 0.5 }), 0, Math.min(2.4, hP * 1.02), -fondo / 2 - 0.55);
    toldo.rotation.x = 0.3;
    frente.add(quieto(toldo));
    return alto;
  }

  function construirObra(b) {
    const g = new THREE.Group();
    g.position.set(b.cx, 0, b.cz);
    g.rotation.y = b.yaw;
    g.userData.edif = b.id;
    const ancho = b.ancho, fondo = b.fondo, zF = -fondo / 2;
    const hechos = b.hechos || 0;
    const hP = altoPlanta(b);
    const top = hechos * hP;
    const andamiado = top + hP * 0.9;
    const losa = matStd({ color: '#b7bcc4', roughness: 0.9 });
    const andamio = matStd({ color: '#f0b429', roughness: 0.48, metalness: 0.22 });
    const vallaMat = matStd({ color: '#f2f4f6', roughness: 0.6, metalness: 0.12 });
    g.add(quieto(caja(ancho + 0.5, 0.08, fondo + 0.5, losa, 0, 0.04, 0)));
    let ven = null;
    if (hechos) {
      ven = pilaPlantas(g, b, hechos, hP);
      g.add(quieto(caja(ancho - 0.2, 0.12, fondo - 0.2, losa, 0, top + 0.06, 0)));
    } else {
      g.add(quieto(caja(ancho * 0.84, 0.1, fondo * 0.8, matStd({ color: '#6b5a48', roughness: 0.95 }), 0, 0.1, 0)));
    }
    /* starter columns of the next floor: with nothing finished, the bare foundations */
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) {
      if (x === 0 && z === 0) continue;
      g.add(quieto(caja(0.2, 0.8, 0.2, matStd({ color: '#c5c8ce', roughness: 0.85 }), x * (ancho * 0.34), top + 0.45, z * (fondo * 0.34))));
    }
    if (b.andamios !== false) {
      const postes = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
      postes.forEach(([sx, sz]) => {
        g.add(quieto(caja(0.07, andamiado + 0.4, 0.07, andamio, sx * (ancho / 2 + 0.32), (andamiado + 0.4) / 2, sz * (fondo / 2 + 0.3))));
      });
      for (let y = Math.max(0.7, top - hP * 1.6); y < andamiado; y += 1.15) {
        g.add(quieto(caja(ancho + 0.6, 0.05, 0.08, andamio, 0, y, zF - 0.34)));
        g.add(quieto(caja(ancho + 0.6, 0.05, 0.42, matStd({ color: '#d7d3cc', roughness: 0.8 }), 0, y - 0.05, zF - 0.24)));
        [-1, 1].forEach(sx => g.add(quieto(caja(0.08, 0.05, fondo + 0.6, andamio, sx * (ancho / 2 + 0.32), y, 0))));
      }
    }
    if (b.vallas !== false) {
      const cerca = (x, z, w, d) => g.add(quieto(caja(w, 0.9, d, vallaMat, x, 0.5, z)));
      cerca(0, fondo / 2 + 0.4, ancho + 0.2, 0.05);
      cerca(-ancho / 2 - 0.28, 0.15, 0.05, fondo + 0.15);
      cerca(ancho / 2 + 0.28, 0.15, 0.05, fondo + 0.15);
      cerca(-ancho * 0.34, zF - 1.05, ancho * 0.38, 0.05);
      cerca(ancho * 0.34, zF - 1.05, ancho * 0.38, 0.05);
      for (let i = -2; i <= 2; i++) {
        const cono = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 8), matStd({ color: i % 2 ? '#ff7a1a' : '#f4f4f4', roughness: 0.55 }));
        cono.position.set(i * 0.7, 0.22, zF - 1.55);
        cono.castShadow = true;
        g.add(cono);
      }
    }
    if (b.grua !== false) {
      const amarillo = matStd({ color: '#f2c230', metalness: 0.42, roughness: 0.38 });
      const ox = ancho / 2 + 0.95, oz = fondo / 2 + 0.2;
      const hGrua = top + 6.4;
      [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]].forEach(([dx, dz]) => {
        g.add(caja(0.055, hGrua, 0.055, amarillo, ox + dx, hGrua / 2, oz + dz));
      });
      for (let y = 0.7; y < hGrua - 0.4; y += 0.9) {
        g.add(caja(0.4, 0.035, 0.035, amarillo, ox, y, oz - 0.16));
        g.add(caja(0.4, 0.035, 0.035, amarillo, ox, y, oz + 0.16));
        g.add(caja(0.035, 0.035, 0.4, amarillo, ox - 0.16, y, oz));
        g.add(caja(0.035, 0.035, 0.4, amarillo, ox + 0.16, y, oz));
      }
      g.add(caja(0.62, 0.42, 0.5, matStd({ color: '#2f4668', roughness: 0.48, metalness: 0.3 }), ox, hGrua - 0.55, oz));
      g.add(caja(4.8, 0.08, 0.1, amarillo, ox - 1.55, hGrua - 0.12, oz));
      g.add(caja(1.35, 0.16, 0.22, matStd({ color: '#2a2a2a', metalness: 0.4, roughness: 0.5 }), ox + 0.9, hGrua - 0.08, oz));
      g.add(caja(0.03, 1.7, 0.03, matMetal, ox - 3.45, hGrua - 1.05, oz));
      g.add(caja(0.26, 0.2, 0.26, matStd({ color: '#c47a3a', roughness: 0.5 }), ox - 3.45, hGrua - 2.0, oz));
    }
    [[-0.9, 0.4], [0.7, -0.3]].forEach(([x, z], i) => {
      g.add(quieto(caja(0.7, 0.28 + i * 0.08, 0.45, matStd({ map: texLadrillo, color: '#e7b199', roughness: 0.84 }), x, 0.2, z)));
    });
    if (b.marca === 'eclipse') {
      /* Small Q #F28A3C on a construction sign, flush with the fence. Not a floating ring. */
      const oxL = -ancho * 0.18;
      const ozL = zF - 1.15;
      g.add(quieto(caja(1.55, 1.85, 0.08, matStd({ color: '#2a313c', roughness: 0.55, metalness: 0.2 }), oxL, 1.7, ozL)));
      g.add(quieto(caja(0.08, 1.7, 0.08, matMetal, oxL - 0.72, 0.85, ozL)));
      g.add(quieto(caja(0.08, 1.7, 0.08, matMetal, oxL + 0.72, 0.85, ozL)));
      const logo = logoQ();
      logo.position.set(oxL, 1.85, ozL - 0.1);
      caraACamara(logo, b.yaw);
      g.add(logo);
    }
    const caballete = matStd({ color: '#b08958', roughness: 0.75 });
    Nav.plano(ancho, fondo).slots.forEach(slot => {
      g.add(quieto(caja(slot.hw * 2, 0.07, slot.hd * 2, caballete, slot.lx, 0.78, slot.lz)));
      g.add(quieto(caja(0.08, 0.7, slot.hd * 2 - 0.08, matMetal, slot.lx - slot.hw + 0.08, 0.4, slot.lz)));
      g.add(quieto(caja(0.08, 0.7, slot.hd * 2 - 0.08, matMetal, slot.lx + slot.hw - 0.08, 0.4, slot.lz)));
    });
    const gozneL = new THREE.Group();
    gozneL.position.set(-0.55, 0, zF - 1.02);
    gozneL.add(caja(0.5, 0.9, 0.05, vallaMat, 0.25, 0.5, 0));
    const gozneR = new THREE.Group();
    gozneR.position.set(0.55, 0, zF - 1.02);
    gozneR.add(caja(0.5, 0.9, 0.05, vallaMat, -0.25, 0.5, 0));
    g.add(gozneL, gozneR);
    const puertaAL = caja(0.1, 0.1, 0.1, matMetal, 0, -4, 0);
    const puertaAR = caja(0.1, 0.1, 0.1, matMetal, 0, -4, 0);
    puertaAL.visible = false; puertaAR.visible = false;
    const cabina = new THREE.Group();
    cabina.add(puertaAL, puertaAR);
    g.add(cabina);
    const piloto = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffb020', emissive: '#ff9a1a', emissiveIntensity: 0.8 }));
    piloto.position.set(0, top + 1.1, 0);
    g.add(piloto);
    const luzInt = new THREE.PointLight(0xffc56a, 0.4, 14, 2);
    luzInt.position.set(0, 2.2, 0);
    g.add(luzInt);
    const baliza = balizaEdificio(top + 5.1);
    g.add(baliza);
    grupoCiudad.add(g);
    edif3[b.id] = {
      grupo: g, frente: new THREE.Group(), laterales: new THREE.Group(), tejado: new THREE.Group(), interior: g,
      gozneL, gozneR, cabina, puertaAL, puertaAR, cristales: null, pieles: ven ? [ven] : [], piloto, luzInt, pantallas: [], bancos: [],
      trasera: new THREE.Group(), pisos: [], baliza, apertura: 0, ascAbre: 0, cabinaY: 0, lay: b,
    };
  }

  function balizaEdificio(y) {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.075, 10, 32),
      new THREE.MeshBasicMaterial({ color: '#F28A3C' })
    );
    m.rotation.x = Math.PI / 2;
    m.position.y = y;
    m.visible = false;
    return m;
  }
  const MODELO = { serv: 'mid', free: 'low', dir: 'tall-b', ops: 'mid-b', dev: 'tall', sede: 'low-b', aud: 'mid', nave: 'low-b' };
  function visualDe(b) { return (b && b.visual) || {}; }
  const TINTE = { serv: '#d7dee8', free: '#e8b59a', dir: '#c9ddf2', ops: '#d4896e', dev: '#f2d3b2', sede: '#e4ebf3', aud: '#cdd6c2' };
  function modeloDe(b) {
    const pedido = visualDe(b).modelo;
    if (pedido && pedido !== 'custom' && pedido !== 'obra' && pedido !== 'ladrillo' && catalogo[pedido]) return pedido;
    if (MODELO[b.id]) return MODELO[b.id];
    const v = variante(b.id);
    if (b.nave) return ['warehouse-a', 'warehouse-b', 'warehouse-c'][v % 3];
    const n = b.plantas.length;
    if (n <= 2) return v % 2 ? 'low-b' : 'low';
    if (n === 3) return v % 2 ? 'mid-b' : 'mid';
    if (n === 4) return v % 2 ? 'mid-b' : 'tall';
    return v % 2 ? 'tall' : 'tall-b';
  }
  const atlasSobrioCache = new Map();
  /* The Kenney atlas is a loud orange. It is turned to grey and the tint sets the tone. */
  function atlasSobrio(tex) {
    if (!tex || !tex.image) return tex;
    const id = tex.uuid;
    if (atlasSobrioCache.has(id)) return atlasSobrioCache.get(id);
    const img = tex.image;
    const w = img.width || 0;
    const h = img.height || 0;
    if (!w || !h) return tex;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g) return tex;
    try {
      g.drawImage(img, 0, 0, w, h);
      const px = g.getImageData(0, 0, w, h);
      const d = px.data;
      for (let i = 0; i < d.length; i += 4) {
        const y = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
        const claro = 118 + (y / 255) * 137;
        d[i] = Math.min(255, claro * 0.98);
        d[i + 1] = Math.min(255, claro);
        d[i + 2] = Math.min(255, claro * 1.03);
      }
      g.putImageData(px, 0, 0);
    } catch (e) {
      return tex;
    }
    const nt = new THREE.CanvasTexture(canvas);
    nt.flipY = tex.flipY;
    nt.colorSpace = tex.colorSpace;
    nt.wrapS = tex.wrapS;
    nt.wrapT = tex.wrapT;
    if (tex.repeat) nt.repeat.copy(tex.repeat);
    if (tex.offset) nt.offset.copy(tex.offset);
    nt.needsUpdate = true;
    atlasSobrioCache.set(id, nt);
    return nt;
  }
  function tint(root, hex) {
    const tinta = new THREE.Color(hex);
    root.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const lista = Array.isArray(o.material) ? o.material : [o.material];
      const clones = lista.map(m => {
        const c = m.clone();
        if (c.map) c.map = atlasSobrio(c.map);
        if (c.color) c.color.copy(tinta);
        if (c.emissive) {
          c.emissive.set('#000000');
          c.emissiveIntensity = 0;
        }
        c.emissiveMap = null;
        return c;
      });
      o.material = clones.length === 1 ? clones[0] : clones;
    });
  }
  function pielPropia(root, cuerpo, brillo, metal) {
    const metalness = metal == null ? 0.1 : metal;
    root.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const lista = Array.isArray(o.material) ? o.material : [o.material];
      const clones = lista.map(m => {
        const c = m.clone();
        c.map = null;
        c.color.set(cuerpo);
        c.roughness = metalness > 0.3 ? 0.32 : 0.62;
        c.metalness = metalness;
        if (c.emissiveMap && c.emissive) {
          c.emissive.set('#ffc48a');
          c.emissiveIntensity = brillo;
        } else if (c.emissive) {
          c.emissive.set('#000000');
          c.emissiveIntensity = 0;
        }
        return c;
      });
      o.material = clones.length === 1 ? clones[0] : clones;
    });
  }
  /* Dark glass towers: the kit atlas painted the mass orange. */
  function vidrioTorre(cuerpo) {
    const dibuja = (modo) => lienzo(256, 512, (g, w, h) => {
      g.fillStyle = modo === 'e' ? '#000000' : (cuerpo || '#1b2734');
      g.fillRect(0, 0, w, h);
      const cols = 5, filas = 16, cw = w / cols, ch = h / filas;
      for (let y = 0; y < filas; y++) {
        for (let x = 0; x < cols; x++) {
          const px = x * cw + cw * 0.18, py = y * ch + ch * 0.16, ww = cw * 0.64, hh = ch * 0.62;
          const encendida = ((x * 3 + y * 5) % 7) !== 0;
          g.fillStyle = modo === 'e' ? (encendida ? '#ffc48a' : '#000000') : (encendida ? '#d7e7f2' : '#31465c');
          g.fillRect(px, py, ww, hh);
        }
      }
    });
    return new THREE.MeshStandardMaterial({
      map: dibuja('a'),
      emissiveMap: dibuja('e'),
      emissive: new THREE.Color('#ffc48a'),
      emissiveIntensity: 0.72,
      roughness: 0.18,
      metalness: 0.42,
    });
  }
  function aplicarVidrio(root, cuerpo) {
    const mat = vidrioTorre(cuerpo);
    root.traverse(o => { if (o.isMesh) o.material = mat; });
  }
  function propEn(tejado, clave, x, y, z, alto) {
    const src = catalogo[clave];
    const med = medidas[clave];
    if (!src || !med || med.size.y < 0.01) return;
    const m = src.scene.clone(true);
    const s = alto / med.size.y;
    m.scale.setScalar(s);
    m.position.set(x, y - med.minY * s, z);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    tejado.add(m);
  }
  function ponerCascaron(frente, tejado, b, estilo, altoVis) {
    const clave = modeloDe(b);
    const src = catalogo[clave];
    const med = medidas[clave];
    if (!src || !med || med.size.x < 0.01 || med.size.y < 0.01 || med.size.z < 0.01) return 0;
    const shell = src.scene.clone(true);
    shell.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } });
    /* Uniform scale: stretching the GLB made it look generic. */
    const s = Math.min(b.ancho / med.size.x, b.fondo / med.size.z) * 0.98;
    shell.scale.setScalar(s);
    shell.position.set(-med.center.x * s, -med.minY * s, -med.center.z * s);
    const vis = visualDe(b);
    if (vis.cristal || b.id === 'dir' || b.id === 'dev') aplicarVidrio(shell, vis.cuerpo || (b.id === 'dev' ? '#243044' : '#1a2433'));
    const wrap = new THREE.Group();
    wrap.rotation.y = Math.PI;
    wrap.add(shell);
    frente.add(wrap);
    const y = med.size.y * s;
    const ancho = b.ancho, fondo = b.fondo;
    const ex = vis.extras || [];
    if (vis.tinte) tint(shell, vis.tinte);
    if (ex.indexOf('antena') >= 0) antena(tejado, ancho * 0.12, y + 0.02, -fondo * 0.06, 2.35);
    if (ex.indexOf('solar') >= 0) {
      propEn(tejado, 'solar', -ancho * 0.02, y + 0.05, 0.1, 0.85);
      placas(tejado, ancho * 0.05, y + 0.22, -0.05, ancho * 0.72, fondo * 0.48);
    }
    if (ex.indexOf('toldo') >= 0) {
      const toldo = caja(Math.min(ancho * 0.72, 4.4), 0.08, 1.15, matStd({ color: vis.toldo || '#1f7a45', roughness: 0.55 }), 0, Math.min(2.15, y * 0.42), -fondo / 2 - 0.35);
      toldo.rotation.x = 0.28;
      frente.add(quieto(toldo));
    }
    if (ex.indexOf('cornisa') >= 0) {
      tejado.add(quieto(caja(ancho + 0.35, 0.22, fondo + 0.35, matStd({ color: '#2c333c', roughness: 0.6, metalness: 0.2 }), 0, y + 0.12, 0)));
    }
    if (b.nave) {
      const izq = caja(ancho + 0.3, 0.1, fondo * 0.62, matChapa, 0, y + 0.28, -fondo * 0.15);
      izq.rotation.x = 0.42;
      const der = caja(ancho + 0.3, 0.1, fondo * 0.62, matChapa, 0, y + 0.28, fondo * 0.15);
      der.rotation.x = -0.42;
      tejado.add(quieto(izq), quieto(der));
      tejado.add(quieto(caja(ancho + 0.08, 0.1, 0.14, matStd({ color: '#1e5694', metalness: 0.35, roughness: 0.4 }), 0, y + 0.62, 0)));
    } else {
      const y2 = y + 0.14;
      if (estilo === 'terraza') {
        propEn(tejado, 'parasol', -ancho * 0.22, y2, -fondo * 0.1, 1.15);
        propEn(tejado, 'parasol-b', ancho * 0.18, y2, fondo * 0.12, 1.15);
      }
      if (estilo === 'cristal' || estilo === 'sede') propEn(tejado, 'chimney', ancho * 0.28, y2, fondo * 0.16, 1.35);
      if ((estilo === 'cristal' || estilo === 'tecnica' || estilo === 'sede' || estilo === 'oficinas') && !{ dir: 1, dev: 1, ops: 1, serv: 1, free: 1, aud: 1, sede: 1 }[b.id]) propEn(tejado, 'solar', -ancho * 0.02, y2, 0.02, 0.55);
    }
    return y;
  }

  /* Glass tower: dark box with warm windows, distinct from the commercial kit. */
  function cascaronCristal(frente, tejado, b) {
    const ancho = b.ancho, fondo = b.fondo;
    const alto = b.id === 'dir' ? 14.2 : 11.4;
    const mat = vidrioTorre((b.visual && b.visual.cuerpo) || '#1b2734');
    const zF = -fondo / 2;
    frente.add(quieto(caja(ancho, alto, fondo, mat, 0, alto / 2, 0)));
    frente.add(quieto(caja(ancho + 0.08, 0.16, 0.12, matStd({ color: '#d5dde6', metalness: 0.45, roughness: 0.35 }), 0, 0.5, zF - 0.06)));
    tejado.add(quieto(caja(ancho + 0.25, 0.22, fondo + 0.25, matStd({ color: '#8ea3b5', metalness: 0.28, roughness: 0.48 }), 0, alto + 0.12, 0)));
    tejado.add(quieto(caja(ancho * 0.28, 0.7, fondo * 0.28, matStd({ color: '#6e869c', metalness: 0.32, roughness: 0.42 }), ancho * 0.16, alto + 0.55, fondo * 0.08)));
    b._ven = mat;
    return alto;
  }

  /* Brick block with awning: own geometry so it reads as brick, not as the tinted kit. */
  function cascaronLadrillo(frente, tejado, b) {
    const ancho = b.ancho, fondo = b.fondo, alto = (b.visual && b.visual.alto) || 6.6;
    const muro = matStd({ map: texLadrillo, color: (b.visual && b.visual.muro) || '#e7b09a', roughness: 0.82 });
    const ven = matStd({ color: '#ffe1b8', emissive: '#ff9a3c', emissiveIntensity: 0.78, roughness: 0.2 });
    const zF = -fondo / 2;
    frente.add(quieto(caja(ancho, alto, fondo, muro, 0, alto / 2, 0)));
    for (let p = 0; p < 3; p++) {
      const yv = 1.45 + p * (alto * 0.28);
      [-ancho * 0.28, ancho * 0.28].forEach(x => {
        frente.add(quieto(caja(1.25, 1.2, 0.08, ven, x, yv, zF - 0.05)));
      });
      if (p > 0) frente.add(quieto(caja(1.25, 1.2, 0.08, ven, 0, yv, zF - 0.05)));
      [-fondo * 0.18, fondo * 0.2].forEach(z => {
        frente.add(quieto(caja(0.08, 1.1, 1.15, ven, ancho / 2 + 0.04, yv, z)));
        frente.add(quieto(caja(0.08, 1.1, 1.15, ven, -ancho / 2 - 0.04, yv, z)));
      });
    }
    tejado.add(quieto(caja(ancho + 0.5, 0.24, fondo + 0.5, matStd({ color: '#2c333c', roughness: 0.62, metalness: 0.16 }), 0, alto + 0.14, 0)));
    const toldo = caja(Math.min(5.4, ancho * 0.86), 0.1, 1.55, matStd({ color: (b.visual && b.visual.toldo) || '#1f7a45', roughness: 0.48 }), 0, 2.55, zF - 0.7);
    toldo.rotation.x = 0.34;
    frente.add(quieto(toldo));
    b._ven = ven;
    return alto;
  }

  function construirEdificio(b, puestos) {
    const visM = visualDe(b);
    if (b.obra) { construirObra(b); return; }
    const g = new THREE.Group();
    g.position.set(b.cx, 0, b.cz);
    g.rotation.y = b.yaw;
    g.userData.edif = b.id;
    const n = b.plantas.length;
    const alto = n * ALT;
    const estilo = estiloDe(b);
    const piel = PIEL[estilo] || PIEL.oficinas;
    const muro = b.nave
      ? matSiding
      : matStd({ map: piel.ladrillo ? texLadrillo : texPiedra, color: piel.ladrillo ? '#f0c2ae' : '#e8eef4', roughness: piel.ladrillo ? 0.84 : 0.7 });
    const marcoEst = matStd({ color: piel.marco, roughness: 0.4, metalness: 0.42 });
    const ancho = b.ancho, fondo = b.fondo;
    const frente = new THREE.Group();
    const laterales = new THREE.Group();
    const tejado = new THREE.Group();
    const interior = new THREE.Group();

    const zF = -fondo / 2;
    const grosor = 0.18;
    const hueco = 1.35;
    const altoVis = b.nave ? 3.35 : Math.min(n, 4) * 2.15 + 0.55;
    const yKit = b.hitos && b.hitos.length ? cascaronHitos(frente, tejado, b) : visM.modelo === 'ladrillo' ? cascaronLadrillo(frente, tejado, b) : (visM.cristal ? cascaronCristal(frente, tejado, b) : ponerCascaron(frente, tejado, b, estilo, altoVis));
    /* Without the beige panel behind: it read as a flat wall next to the facade. */
    const forro = null;
    let trasera = null;
    let ventanasFondo = null;
    let matVent = null;
    let pieles = [];
    const instC = null;
    if (!yKit) {
      const zocalo = matStd({ color: '#8d7b68', map: texLadrillo, roughness: 0.8 });
      laterales.add(quieto(caja(grosor, alto, fondo, muro, -ancho / 2, alto / 2, 0)));
      laterales.add(quieto(caja(grosor, alto, fondo, muro, ancho / 2, alto / 2, 0)));
      trasera = quieto(caja(ancho, alto, grosor, muro, 0, alto / 2, fondo / 2));
      g.add(trasera);
      const pilar = (ancho - hueco) / 2;
      frente.add(quieto(caja(pilar, 2.3, grosor, muro, -ancho / 2 + pilar / 2, 1.15, zF)));
      frente.add(quieto(caja(pilar, 2.3, grosor, muro, ancho / 2 - pilar / 2, 1.15, zF)));
      frente.add(quieto(caja(hueco, Math.max(0.2, ALT - 2.3), grosor, muro, 0, 2.3 + (ALT - 2.3) / 2, zF)));
      if (n > 1) frente.add(quieto(caja(ancho + 0.04, alto - ALT, grosor, muro, 0, ALT + (alto - ALT) / 2, zF)));
      if (estilo === 'sede') {
        [-1, 1].forEach(s => frente.add(quieto(caja(0.16, 2.35, 0.16, matStd({ color: '#f7f1e6', roughness: 0.55 }), s * (hueco / 2 + 0.18), 1.18, zF - 0.28))));
      }
      if (estilo === 'oficinas' || estilo === 'torre') {
        frente.add(quieto(caja(hueco + 0.7, 0.08, 0.55, matStd({ color: '#f4efe6', roughness: 0.6 }), 0, 2.42, zF - 0.28)));
      }
      coronar(tejado, estilo, ancho, fondo, alto, b.nave);
      g.add(quieto(caja(ancho + 0.36, 0.28, fondo + 0.36, zocalo, 0, 0.14, 0)));
      const cornisa = matStd({ color: '#b7c2ce', roughness: 0.55, metalness: 0.12 });
      for (let i = 1; i < n; i++) {
        const yb = i * ALT;
        frente.add(quieto(caja(ancho + 0.1, 0.09, 0.12, cornisa, 0, yb, zF - 0.04)));
        laterales.add(quieto(caja(0.12, 0.09, fondo + 0.06, cornisa, -ancho / 2 - 0.02, yb, 0)));
        laterales.add(quieto(caja(0.12, 0.09, fondo + 0.06, cornisa, ancho / 2 + 0.02, yb, 0)));
      }
      const texFrente = texturaPiel(b, ancho, alto, true);
      const texLado = texturaPiel(b, fondo, alto, false);
      const pielFrente = lamina(ancho, alto, texFrente, 0, alto / 2, zF - 0.14, Math.PI, true);
      const pielIzq = lamina(fondo, alto, texLado, -ancho / 2 - 0.14, alto / 2, 0, -Math.PI / 2, false);
      const pielDer = lamina(fondo, alto, texLado, ancho / 2 + 0.14, alto / 2, 0, Math.PI / 2, false);
      const pielAtras = lamina(ancho, alto, texLado, 0, alto / 2, fondo / 2 + 0.14, 0, false);
      frente.add(pielFrente.m, pielIzq.m, pielDer.m);
      ventanasFondo = new THREE.Group();
      ventanasFondo.add(pielAtras.m);
      g.add(ventanasFondo);
      maceta(frente, -ancho * 0.42, zF - 0.55);
      maceta(frente, ancho * 0.42, zF - 0.55);
      matVent = pielFrente.mat;
      pieles = [pielFrente.mat, pielIzq.mat, pielDer.mat, pielAtras.mat];
    }
    const piloto = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffe7c2', emissive: '#ffb15a', emissiveIntensity: 0.25 }));
    piloto.position.set(b.nave ? ancho * 0.22 : 0, (yKit || alto) + (b.nave ? 1.15 : 0.7), 0);
    tejado.add(piloto);
    const zocaloPaso = matStd({ color: '#8d7b68', map: texLadrillo, roughness: 0.8 });
    const step = caja(hueco + 0.35, 0.08, 0.55, zocaloPaso, 0, 0.04, zF - 0.22);
    step.castShadow = true;
    g.add(step);

    /* double-leaf door */
    const gozneL = new THREE.Group();
    gozneL.position.set(-hueco / 2, 0, zF - 0.22);
    const hojaL = caja(hueco / 2 - 0.04, 2.2, 0.07, matStd({ color: '#2c3544', roughness: 0.42, metalness: 0.35 }), hueco / 4, 1.14, 0);
    hojaL.castShadow = true;
    const cristalL = caja(hueco / 2 - 0.16, 0.7, 0.02, matStd({ color: '#ffb06a', roughness: 0.12, metalness: 0.25, emissive: '#ff8a2a', emissiveIntensity: 0.35 }), hueco / 4, 1.45, 0.03);
    gozneL.add(hojaL, cristalL);
    const gozneR = new THREE.Group();
    gozneR.position.set(hueco / 2, 0, zF - 0.22);
    const hojaR = caja(hueco / 2 - 0.02, 2.15, 0.06, hojaL.material, -hueco / 4, 1.12, 0);
    const cristalR = caja(hueco / 2 - 0.16, 0.7, 0.02, cristalL.material, -hueco / 4, 1.45, 0.03);
    gozneR.add(hojaR, cristalR);
    const marcoP = caja(hueco + 0.12, 0.08, 0.12, matMarco, 0, 2.22, zF - 0.2);
    g.add(gozneL, gozneR, marcoP);

    /* One floor = one group. The cutaway camera shows only the focused floor. */
    const pantallas = [];
    const pisos = [];
    const matTablero = matStd({ color: '#f3e6d2', roughness: 0.48 });
    const matPata = matStd({ color: '#8d7762', roughness: 0.7 });
    const matSilla = matStd({ color: '#2a3548', roughness: 0.55 });
    const matPantalla = new THREE.MeshStandardMaterial({ color: '#102033', emissive: '#7dffe0', emissiveIntensity: 0.55, roughness: 0.22 });
    const rodapie = matStd({ color: '#f4efe6', roughness: 0.62 });
    for (let i = 0; i < n; i++) {
      const altura = Nav.desdeSuelo(i, b.plantas);
      const y0 = altura * ALT;
      const sala = b.plantas[i];
      const cerrada = !!(sala && sala.cerrada);
      const piso = new THREE.Group();
      piso.userData.altura = altura;
      const sueloP = caja(ancho - 0.36, 0.07, fondo - 0.36, cerrada ? matStd({ color: '#4a3038', roughness: 0.85 }) : matMadera, 0, y0 + 0.1, 0);
      sueloP.receiveShadow = true; sueloP.castShadow = false;
      piso.add(quieto(sueloP));
      piso.add(quieto(caja(ancho - 0.24, 0.72, 0.08, rodapie, 0, y0 + 0.46, fondo / 2 - 0.2)));
      piso.add(quieto(caja(0.08, 0.72, fondo - 0.5, rodapie, -ancho / 2 + 0.18, y0 + 0.46, 0.1)));
      piso.add(quieto(caja(0.08, 0.72, fondo - 0.5, rodapie, ancho / 2 - 0.18, y0 + 0.46, 0.1)));
      const luzT = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.28), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff6e0', emissiveIntensity: cerrada ? 0.04 : 0.85 }));
      luzT.position.set(0, y0 + 2.55, 0);
      piso.add(luzT);
      const etiqueta = placa((sala && sala.n ? sala.n.split('·')[0].trim() : 'Floor'), '#0e1a30', '#d5e4ff', 1.6, 0.32);
      etiqueta.position.set(0, y0 + 1.15, fondo / 2 - 0.28);
      piso.add(etiqueta);
      const tech = (b.id === 'dir' || b.id === 'dev') && !cerrada;
      if (cerrada) {
        const sello = placa('NO AUTORIZADO', '#2a0d10', '#ff8d8d', 2.2, 0.4);
        sello.position.set(0, y0 + 1.35, 0);
        piso.add(sello);
      } else if (tech) {
        let tope = 0;
        b.plantas.forEach((_, j) => { tope = Math.max(tope, Nav.desdeSuelo(j, b.plantas)); });
        amueblarTech(piso, b, altura, y0, pantallas, ancho, fondo, tope);
      } else {
        Nav.plano(ancho, fondo).slots.forEach((slot, si) => {
          const giro = slot.face > 0 ? Math.PI / 2 : -Math.PI / 2;
          const pantalla = caja(0.66, 0.4, 0.03, matPantalla, slot.lx + slot.face * (slot.hw - 0.04), y0 + 1.08, slot.lz);
          pantalla.rotation.y = giro;
          const soporte = caja(0.05, 0.18, 0.05, matMarco, slot.lx + slot.face * (slot.hw - 0.04), y0 + 0.86, slot.lz);
          if (catalogo.table_medium && catalogo.chair_B) {
            const mesa = srcMueble('table_medium', 0.76);
            mesa.position.set(slot.lx, y0, slot.lz);
            mesa.rotation.y = giro;
            const silla = srcMueble('chair_B', 0.9);
            silla.position.set(slot.sx, y0, slot.sz);
            silla.rotation.y = giro + Math.PI;
            piso.add(mesa, pantalla, quieto(soporte), silla);
            if (si === 0 && catalogo.lamp_table) {
              const lampara = srcMueble('lamp_table', 0.42);
              lampara.position.set(slot.lx - slot.face * 0.15, y0 + 0.76, slot.lz);
              piso.add(lampara);
            }
            if (si === 1 && catalogo.cactus_small_A) {
              const planta = srcMueble('cactus_small_A', 0.32);
              planta.position.set(slot.lx, y0 + 0.76, slot.lz + 0.12);
              piso.add(planta);
            }
          } else {
            const mesa = caja(slot.hw * 2, 0.06, slot.hd * 2, matTablero, slot.lx, y0 + 0.76, slot.lz);
            const pata = caja(slot.hw * 2 - 0.1, 0.66, 0.08, matPata, slot.lx, y0 + 0.4, slot.lz - slot.hd + 0.06);
            const pata2 = caja(slot.hw * 2 - 0.1, 0.66, 0.08, matPata, slot.lx, y0 + 0.4, slot.lz + slot.hd - 0.06);
            const silla = new THREE.Group();
            silla.add(caja(0.46, 0.07, 0.46, matSilla, 0, 0.46, 0));
            silla.add(caja(0.46, 0.48, 0.07, matSilla, 0, 0.74, -0.2));
            silla.position.set(slot.sx, y0, slot.sz);
            silla.rotation.y = giro;
            piso.add(quieto(mesa), quieto(pata), quieto(pata2), pantalla, quieto(soporte), silla);
          }
          pantallas.push(pantalla);
        });
      }
      interior.add(piso);
      pisos.push(piso);
    }

    /* elevator: the tall core is hidden in the model so it does not cover the floor */
    const ax = b.ascensorL.lx, az = b.ascensorL.lz;
    const nucleo = new THREE.Group();
    nucleo.add(quieto(caja(1.35, alto, 0.08, matMetal, ax, alto / 2, az + 0.62)));
    nucleo.add(quieto(caja(0.08, alto, 1.2, matMetal, ax - 0.64, alto / 2, az)));
    nucleo.add(quieto(caja(0.08, alto, 1.2, matMetal, ax + 0.64, alto / 2, az)));
    interior.add(nucleo);
    const cabina = new THREE.Group();
    cabina.add(caja(1.15, 0.08, 1.05, matStd({ color: '#d5dbe6', metalness: 0.3, roughness: 0.4 }), 0, 0.04, 0));
    cabina.add(caja(1.15, 2.15, 0.06, matStd({ color: '#eef2f8', metalness: 0.25, roughness: 0.35 }), 0, 1.12, 0.48));
    cabina.add(caja(1.05, 0.04, 0.9, new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4d2', emissiveIntensity: 0.55 }), 0, 2.15, 0));
    const puertaAL = caja(0.52, 2.05, 0.04, matMetal, -0.26, 1.08, -0.52);
    const puertaAR = caja(0.52, 2.05, 0.04, matMetal, 0.26, 1.08, -0.52);
    cabina.add(puertaAL, puertaAR);
    cabina.position.set(ax, 0, az);
    interior.add(cabina);

    const luzInt = new THREE.PointLight(0xffe6c4, 0, 16, 2);
    luzInt.position.set(0, Math.min(alto * 0.55, 6), 0);
    g.add(luzInt);

    const bancos = [];
    (b.bancos || []).forEach(bn => {
      const loc = Nav.localDe(b, bn.x, bn.z);
      const banco = new THREE.Group();
      const madera = matStd({ color: '#6d5340', roughness: 0.6 });
      const pata = matStd({ color: '#4e463e', metalness: 0.3, roughness: 0.5 });
      banco.add(caja(1.05, 0.08, 0.38, madera, 0, 0.46, 0));
      banco.add(caja(0.08, 0.46, 0.32, pata, -0.42, 0.23, 0));
      banco.add(caja(0.08, 0.46, 0.32, pata, 0.42, 0.23, 0));
      banco.add(caja(1.05, 0.4, 0.06, madera, 0, 0.68, -0.16));
      banco.position.set(loc.lx, 0, loc.lz);
      g.add(banco);
      bancos.push(banco);
    });

    const baliza = balizaEdificio((yKit || alto) + 1.15);
    g.add(baliza);
    g.add(frente, laterales, tejado, interior);
    if (b._ven) pieles.push(b._ven);
    grupoCiudad.add(g);
    edif3[b.id] = {
      grupo: g, frente, laterales, tejado, interior, gozneL, gozneR, cabina, puertaAL, puertaAR,
      cristales: instC, vidrio: matVent, pieles, piloto, luzInt, pantallas, bancos, trasera, forro, nucleo, pisos, ventanasFondo, baliza, apertura: 0, ascAbre: 0, cabinaY: 0, lay: b,
    };
  }
  function srcMueble(clave, alto) {
    const med = medidas[clave];
    const m = catalogo[clave].scene.clone(true);
    const s = med && med.size.y > 0.01 ? alto / med.size.y : 1;
    m.scale.setScalar(s);
    m.position.y = med ? -med.minY * s : 0;
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return m;
  }

  function variante(id) {
    const s = String(id);
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
    return h;
  }
  function crearRobot(color) {
    const piel = matStd({ color: '#f7f4ef', roughness: 0.46, metalness: 0.08 });
    const morado = matStd({ color: '#6b46e0', roughness: 0.4, metalness: 0.18 });
    const osc = matStd({ color: '#24183f', roughness: 0.5, metalness: 0.22 });
    const acento = /^#[0-9a-fA-F]{6}$/.test(String(color || '')) ? color : '#b9a6ff';
    const visor = matStd({ color: '#120c22', roughness: 0.16, metalness: 0.4, emissive: acento, emissiveIntensity: 0.55 });
    const g = new THREE.Group();
    g.rotation.order = 'YXZ';
    const sombra = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false }));
    sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.03;
    g.add(sombra);
    const cadera = new THREE.Group();
    cadera.position.y = 0.86;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.18, 8, 16), piel);
    torso.position.y = 0.2; torso.castShadow = true;
    const pecho = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), osc);
    pecho.scale.set(1.2, 0.7, 0.45);
    pecho.position.set(0, 0.18, 0.16);
    pecho.castShadow = false;
    const hombroL = new THREE.Group(); hombroL.position.set(-0.26, 0.32, 0);
    const hombroR = new THREE.Group(); hombroR.position.set(0.26, 0.32, 0);
    const brazoGeo = new THREE.CapsuleGeometry(0.055, 0.22, 8, 12);
    const brazoL = new THREE.Mesh(brazoGeo, morado); brazoL.position.y = -0.18; brazoL.castShadow = true;
    const brazoR = new THREE.Mesh(brazoGeo, morado); brazoR.position.y = -0.18; brazoR.castShadow = true;
    const manoGeo = new THREE.SphereGeometry(0.055, 12, 10);
    const manoL = new THREE.Mesh(manoGeo, osc); manoL.position.y = -0.34;
    const manoR = new THREE.Mesh(manoGeo, osc); manoR.position.y = -0.34;
    hombroL.add(brazoL, manoL); hombroR.add(brazoR, manoR);
    const cabeza = new THREE.Group();
    cabeza.position.y = 0.5;
    const craneo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 20), piel);
    craneo.castShadow = true;
    const vis = new THREE.Mesh(new THREE.SphereGeometry(0.13, 22, 16), visor);
    vis.scale.set(1.2, 0.78, 0.42);
    vis.position.set(0, 0.01, 0.12);
    vis.castShadow = false;
    const ojoMat = new THREE.MeshStandardMaterial({ color: '#f4fbff', emissive: '#d8f6ff', emissiveIntensity: 0.9, roughness: 0.2 });
    const ojoL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), ojoMat); ojoL.position.set(-0.055, 0.02, 0.2);
    const ojoR = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), ojoMat); ojoR.position.set(0.055, 0.02, 0.2);
    const antena = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8), matMetal);
    antena.position.y = 0.24;
    const punta = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), new THREE.MeshStandardMaterial({ color: acento, emissive: acento, emissiveIntensity: 0.75 }));
    punta.position.y = 0.34;
    const casco = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), matStd({ color: '#f5c400', roughness: 0.4, metalness: 0.1 }));
    casco.scale.y = 0.72;
    casco.position.y = 0.08;
    const ala = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16), casco.material);
    ala.position.y = -0.01;
    casco.add(ala);
    casco.visible = false;
    casco.castShadow = true;
    const tablet = caja(0.16, 0.22, 0.02, new THREE.MeshStandardMaterial({ color: '#1a2438', emissive: '#7ec8ff', emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.2 }), 0, -0.02, 0.07);
    tablet.visible = false;
    manoL.add(tablet);
    const carga = caja(0.18, 0.14, 0.16, matStd({ color: '#c4a574', roughness: 0.78 }), 0, 0.02, 0.07);
    carga.visible = false;
    carga.castShadow = true;
    manoR.add(carga);
    cabeza.add(craneo, vis, ojoL, ojoR, antena, punta, casco);
    function pierna(signo) {
      const raiz = new THREE.Group();
      raiz.position.set(signo * 0.09, -0.02, 0);
      const muslo = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.2, 8, 12), morado);
      muslo.position.y = -0.16; muslo.castShadow = true;
      const rodilla = new THREE.Group();
      rodilla.position.y = -0.32;
      const panto = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 8, 12), morado);
      panto.position.y = -0.14; panto.castShadow = true;
      const pie = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), osc);
      pie.scale.set(1.1, 0.65, 1.5);
      pie.position.set(0, -0.26, 0.03);
      rodilla.add(panto, pie);
      raiz.add(muslo, rodilla);
      return { raiz, rodilla };
    }
    const pL = pierna(-1), pR = pierna(1);
    cadera.add(torso, pecho, hombroL, hombroR, cabeza, pL.raiz, pR.raiz);
    g.add(cadera);
    g.userData.partes = { cadera, hombroL, hombroR, cabeza, pL, pR, sombra, casco, tablet, carga };
    g.scale.setScalar(2.2);
    g.userData.paso = Math.random() * 6;
    g.userData.color = color;
    return g;
  }

  function nombreClip(clip) {
    const trozo = String(clip.name || '').split('|').pop();
    return trozo.replace(/^Robot_/, '');
  }
  function crearRobotKit(color) {
    const src = catalogo.robot;
    const med = medidas.robot;
    if (!src || !med || !window.SkeletonUtils || med.maxY - med.minY < 1) return null;
    const g = new THREE.Group();
    g.rotation.order = 'YXZ';
    const model = window.SkeletonUtils.clone(src.scene);
    const alto = med.maxY - med.minY;
    const s = 2.65 / alto;
    model.scale.setScalar(s);
    model.position.y = -med.minY * s;
    model.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      const lista = Array.isArray(o.material) ? o.material : [o.material];
      const clones = lista.filter(Boolean).map(m => {
        const c = m.clone();
        c.map = null;
        c.color.set('#f6f3fb');
        c.emissive = new THREE.Color('#f3eeff');
        c.emissiveIntensity = 0.48;
        c.roughness = 0.4;
        c.metalness = 0.04;
        return c;
      });
      if (clones.length) o.material = clones.length === 1 ? clones[0] : clones;
    });
    g.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const acciones = {};
    (src.animations || []).forEach(clip => {
      const nombre = nombreClip(clip);
      if (!nombre || acciones[nombre]) return;
      acciones[nombre] = mixer.clipAction(clip);
    });
    if (acciones.Idle) acciones.Idle.play();
    mixer.update(0);
    const acento = '#c4b0ff';
    const cabeza = model.getObjectByName('Head');
    let casco = null;
    const baliza = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 8, 28), new THREE.MeshBasicMaterial({ color: '#F28A3C' }));
    baliza.rotation.x = Math.PI / 2;
    baliza.visible = false;
    if (cabeza) {
      const visor = new THREE.Mesh(
        new THREE.SphereGeometry(1.05, 18, 14),
        matStd({ color: '#140c22', roughness: 0.2, metalness: 0.25, emissive: acento, emissiveIntensity: 0.18 })
      );
      visor.scale.set(1.15, 0.42, 0.28);
      visor.position.set(0, 0.78, 0.92);
      const ojoMat = new THREE.MeshStandardMaterial({ color: '#f4fbff', emissive: '#d8f6ff', emissiveIntensity: 0.9, roughness: 0.2 });
      const ojoL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), ojoMat);
      ojoL.position.set(-0.38, 0.78, 1.22);
      const ojoR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), ojoMat);
      ojoR.position.set(0.38, 0.78, 1.22);
      casco = new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), matStd({ color: '#f5c400', roughness: 0.4, metalness: 0.1 }));
      casco.scale.y = 0.7;
      casco.position.set(0, 1.45, 0.05);
      const ala = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.08, 16), casco.material);
      ala.position.y = -0.02;
      casco.add(ala);
      casco.visible = false;
      casco.castShadow = true;
      baliza.position.set(0, 2.35, 0);
      cabeza.add(visor, ojoL, ojoR, casco, baliza);
    } else g.add(baliza);
    let tablet = null;
    let carga = null;
    const palmaL = model.getObjectByName('Palm1L');
    const palmaR = model.getObjectByName('Palm1R');
    if (palmaL) {
      tablet = caja(0.55, 0.78, 0.08, new THREE.MeshStandardMaterial({ color: '#1a2438', emissive: '#7ec8ff', emissiveIntensity: 0.45, roughness: 0.3, metalness: 0.2 }), 0, 0.35, 0.35);
      tablet.visible = false;
      palmaL.add(tablet);
    }
    if (palmaR) {
      carga = caja(0.62, 0.48, 0.55, matStd({ color: '#c4a574', roughness: 0.78 }), 0, 0.28, 0.3);
      carga.visible = false;
      carga.castShadow = true;
      palmaR.add(carga);
    }
    g.userData.kit = { mixer, acciones, clip: acciones.Idle ? 'Idle' : '', casco, tablet, carga, baliza };
    g.userData.paso = Math.random() * 6;
    g.userData.color = color;
    return g;
  }

  function construirRelleno() {
    const lista = window.LayoutExterior && LayoutExterior.relleno;
    if (!lista) return;
    lista.forEach(r => {
      const g = new THREE.Group();
      g.position.set(r.x, 0, r.z);
      g.rotation.y = r.yaw || 0;
      const w = r.ancho || 6.4;
      const d = r.fondo || 5.2;
      const h = r.alto || 5;
      const forma = r.forma || 'beige';
      const techoC = matStd({ color: r.techo || '#d5dee6', roughness: 0.6, metalness: 0.1 });
      const zF = -d / 2;
      if (forma === 'cristal') {
        g.add(quieto(caja(w, h, d, vidrioTorre(r.tinte || '#8eabc4'), 0, h / 2, 0)));
        g.add(quieto(caja(w + 0.2, 0.16, d + 0.2, techoC, 0, h + 0.1, 0)));
      } else {
        const muro = matStd({
          map: forma === 'ladrillo' ? texLadrillo : null,
          color: r.tinte || '#f4efe4',
          roughness: forma === 'ladrillo' ? 0.82 : 0.7,
        });
        g.add(quieto(caja(w, h, d, muro, 0, h / 2, 0)));
        const pisos = Math.max(1, Math.round(h / 2.35));
        const ven = matStd({ color: '#f7f1e4', emissive: '#ffc48a', emissiveIntensity: 0.32, roughness: 0.22 });
        for (let p = 0; p < pisos; p++) {
          const yv = 1.2 + p * ((h - 1.6) / pisos);
          const cols = forma === 'nave' ? [-w * 0.22, w * 0.22] : [-w * 0.28, 0, w * 0.28];
          cols.forEach(x => g.add(quieto(caja(forma === 'nave' ? 1.35 : 0.82, 0.76, 0.06, ven, x, yv, zF - 0.03))));
        }
        g.add(quieto(caja(w + 0.22, 0.16, d + 0.22, techoC, 0, h + 0.1, 0)));
        if (forma === 'toldo') {
          const toldo = caja(Math.min(4.4, w * 0.72), 0.08, 1.15, matStd({ color: r.toldo || '#3d8f86', roughness: 0.5 }), 0, 2.25, zF - 0.5);
          toldo.rotation.x = 0.38;
          g.add(quieto(toldo));
        }
        if (forma === 'nave') {
          [[-w * 0.2, -0.15], [w * 0.16, 0.28]].forEach(function (xz) {
            g.add(quieto(caja(1.05, 0.36, 0.66, matStd({ color: '#eef3f7', metalness: 0.35, roughness: 0.36 }), xz[0], h + 0.36, xz[1])));
          });
        }
        if (forma === 'buhardilla') {
          g.add(quieto(caja(w * 0.42, 1.25, d * 0.42, matStd({ color: r.techo || '#e4d2ba', roughness: 0.7 }), w * 0.08, h + 0.78, 0.05)));
        }
        if (forma === 'ladrillo') {
          g.add(quieto(caja(w + 0.06, 0.16, 0.1, matStd({ color: '#f6f1e8', roughness: 0.6 }), 0, h * 0.7, zF - 0.04)));
        }
      }
      grupoCiudad.add(g);
    });
  }

  function amueblarTech(piso, b, altura, y0, pantallas, ancho, fondo, tope) {
    const cian = new THREE.MeshStandardMaterial({ color: '#143044', emissive: '#3ad4ff', emissiveIntensity: 0.75, roughness: 0.22 });
    const rackM = matStd({ color: '#1b2430', roughness: 0.42, metalness: 0.38 });
    if (altura === 0) {
      piso.add(quieto(caja(ancho - 0.5, 0.05, fondo - 0.45, matStd({ color: '#2a3342', roughness: 0.72 }), 0, y0 + 0.12, 0.05)));
      for (let i = 0; i < 4; i++) {
        const x = -1.45 + i * 0.82;
        piso.add(quieto(caja(0.52, 1.65, 0.38, rackM, x, y0 + 0.92, fondo / 2 - 0.5)));
        for (let k = 0; k < 4; k++) piso.add(caja(0.38, 0.05, 0.02, cian, x, y0 + 0.42 + k * 0.32, fondo / 2 - 0.3));
      }
      const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.5, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#8ef6ff', emissive: '#3ad4ff', emissiveIntensity: 0.85, transparent: true, opacity: 0.42, roughness: 0.08, side: THREE.DoubleSide }));
      tubo.position.set(ancho * 0.26, y0 + 0.88, -0.15);
      piso.add(tubo);
      piso.add(quieto(caja(0.9, 0.1, 0.9, matStd({ color: '#8aa0b0', metalness: 0.4, roughness: 0.3 }), ancho * 0.26, y0 + 0.16, -0.15)));
      return;
    }
    if (altura === tope) {
      [-1.15, 0, 1.15].forEach(x => {
        const pantalla = caja(1.02, 0.68, 0.05, cian, x, y0 + 1.65, fondo / 2 - 0.32);
        piso.add(pantalla);
        pantallas.push(pantalla);
      });
      if (catalogo.table_medium) {
        const mesa = srcMueble('table_medium', 0.76);
        mesa.position.set(0, y0, -0.15);
        piso.add(mesa);
      } else piso.add(quieto(caja(2.2, 0.08, 0.7, matStd({ color: '#d9c4a4', roughness: 0.5 }), 0, y0 + 0.78, -0.15)));
      return;
    }
    Nav.plano(ancho, fondo).slots.forEach(slot => {
      const giro = slot.face > 0 ? Math.PI / 2 : -Math.PI / 2;
      if (catalogo.table_medium) {
        const mesa = srcMueble('table_medium', 0.76);
        mesa.position.set(slot.lx, y0, slot.lz);
        mesa.rotation.y = giro;
        piso.add(mesa);
      } else piso.add(quieto(caja(slot.hw * 2, 0.06, slot.hd * 2, matStd({ color: '#e7d3b0' }), slot.lx, y0 + 0.76, slot.lz)));
      [-0.18, 0.18].forEach(dx => {
        const pantalla = caja(0.36, 0.3, 0.03, cian, slot.lx + slot.face * dx, y0 + 1.12, slot.lz);
        pantalla.rotation.y = giro;
        piso.add(pantalla);
        pantallas.push(pantalla);
      });
      if (catalogo.chair_B) {
        const silla = srcMueble('chair_B', 0.9);
        silla.position.set(slot.sx, y0, slot.sz);
        silla.rotation.y = giro + Math.PI;
        piso.add(silla);
      }
    });
  }

  let trafico = null;
  let ciudadDensa = false, parcelas = null;
  function instanciasCaja(lista, material, sombra) {
    if (!lista.length) return null;
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, lista.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    lista.forEach((v, i) => {
      p.set(v.x, (v.y0 || 0) + v.h / 2, v.z);
      s.set(v.sx, v.h, v.sz);
      m4.compose(p, q, s);
      inst.setMatrixAt(i, m4);
      if (v.color) inst.setColorAt(i, new THREE.Color(v.color));
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.castShadow = !!sombra;
    inst.receiveShadow = true;
    inst.frustumCulled = false;
    grupoCiudad.add(inst);
    return inst;
  }
  function instanciasForma(geo, lista, material, sombra) {
    if (!lista.length) return null;
    const inst = new THREE.InstancedMesh(geo, material, lista.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
    lista.forEach((v, i) => {
      p.set(v.x, (v.y0 || 0) + v.h / 2, v.z);
      s.set(v.sx, v.h, v.sz == null ? v.sx : v.sz);
      if (v.yaw) e.set(0, v.yaw, 0); else e.set(0, 0, 0);
      q.setFromEuler(e);
      m4.compose(p, q, s);
      inst.setMatrixAt(i, m4);
      if (v.color) inst.setColorAt(i, new THREE.Color(v.color));
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.castShadow = !!sombra;
    inst.receiveShadow = true;
    inst.frustumCulled = false;
    grupoCiudad.add(inst);
    return inst;
  }
  const ESTILOS_CASA = [
    { pisos: 2, piel: 'ladrillo', color: '#e7b199', toldo: '#2f6d45' },
    { pisos: 3, piel: 'hormigon', color: '#d4cfc6', toldo: '#c4563c' },
    { pisos: 2, piel: 'ladrillo', color: '#c9846a', toldo: '#3d6a52' },
    { pisos: 3, piel: 'ladrillo', color: '#d7a088', toldo: '#8d4a32' },
    { pisos: 2, piel: 'hormigon', color: '#c9c3b8', toldo: '#245c48' },
    { pisos: 4, piel: 'ladrillo', color: '#b86d55', toldo: '#b85a38' },
  ];
  const PUERTAS_CASA = ['#4a3028', '#2c3a44', '#3a322c', '#243038', '#4a3428', '#2a3330'];
  let matsBarrio = null;
  function materialesBarrio() {
    if (matsBarrio) return matsBarrio;
    const piel = {};
    const muro = (tipo, color) => {
      const k = tipo + color;
      if (!piel[k]) {
        const map = tipo === 'ladrillo' ? texLadrillo : tipo === 'madera' ? texMadera : tipo === 'hormigon' ? texHormigon : texEstuco;
        piel[k] = matStd({ map, color, roughness: 0.84 });
      }
      return piel[k];
    };
    matsBarrio = {
      muro,
      suelo: matStd({ map: texMadera, color: '#e7d3b4', roughness: 0.62 }),
      colchon: matStd({ color: '#d2b48a', roughness: 0.78 }),
      almohada: matStd({ color: '#efe4d4', roughness: 0.55 }),
      manta: [matStd({ color: '#6b4c86', roughness: 0.84 }), matStd({ color: '#c4564a', roughness: 0.84 })],
      cesped: matStd({ color: '#3f9a34', roughness: 0.94 }),
      marco: matStd({ color: '#2c3544', roughness: 0.5 }),
      tejado: matStd({ color: '#2a3038', roughness: 0.7, metalness: 0.12 }),
      puertas: PUERTAS_CASA.map(color => matStd({ color, roughness: 0.55 })),
      acera: matStd({ color: '#d0d4dc', roughness: 0.9 }),
      bordillo: matStd({ color: '#8b919a', roughness: 0.86 }),
    };
    matsBarrio.acera.clippingPlanes = [clipNorte];
    matsBarrio.bordillo.clippingPlanes = [clipNorte];
    matsBarrio.cesped.clippingPlanes = [clipNorte];
    return matsBarrio;
  }
  function piezaCasa(g, w, h, d, mat, x, y, z, rz) {
    const m = caja(w, h, d, mat, x, y, z);
    if (rz) m.rotation.z = rz;
    g.add(quieto(m));
    return m;
  }
  function localCasa(x, z, yaw, lx, ly, lz) {
    const co = Math.cos(yaw), si = Math.sin(yaw);
    return { x: x + lx * co + lz * si, y: ly, z: z - lx * si + lz * co };
  }
  function cristalCasa() {
    return new THREE.MeshStandardMaterial({
      color: '#fff3d4', emissive: '#ffb15a', emissiveIntensity: 0.55,
      roughness: 0.18, metalness: 0.06,
    });
  }
  function construirCasa(i, c, r, rejilla, pos) {
    const base = ESTILOS_CASA[i % ESTILOS_CASA.length];
    const M = materialesBarrio();
    const pisos = base.pisos;
    const an = 7.7, fo = 5.35, hPiso = 2.15, h = hPiso * pisos;
    const x = pos ? pos.x : rejilla.x0 + c * rejilla.pitchX;
    const z = pos ? pos.z : rejilla.z0 + r * rejilla.pitchZ + 26;
    const yaw = Math.PI;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    g.userData.casa = i;
    const muro = M.muro(base.piel, base.color);
    const puertaM = M.puertas[i % M.puertas.length];
    const toldo = matStd({ color: base.toldo, roughness: 0.55 });
    const portal = new THREE.MeshStandardMaterial({ color: '#ffe6b0', emissive: '#ffc36a', emissiveIntensity: 0.35, roughness: 0.35 });
    const zS = -fo / 2;
    const fachada = new THREE.Group();
    g.add(fachada);
    piezaCasa(g, an, 0.08, fo, M.suelo, 0, 0.05, 0);
    piezaCasa(g, an, h, 0.14, muro, 0, h / 2, fo / 2);
    piezaCasa(g, 0.14, h, fo, muro, -an / 2, h / 2, 0);
    piezaCasa(g, 0.14, h, fo, muro, an / 2, h / 2, 0);
    piezaCasa(g, an + 0.3, 0.16, fo + 0.3, M.tejado, 0, h + 0.08, 0);
    piezaCasa(g, an + 0.45, 0.18, 0.16, M.marco, 0, h + 0.2, zS);
    const ventanas = [];
    piezaCasa(fachada, an, h, 0.12, muro, 0, h / 2, zS);
    const colsV = [-2.15, -0.55, 1.15];
    for (let p = 0; p < pisos; p++) {
      const y0 = p * hPiso;
      colsV.forEach(lx => {
        if (p === 0 && lx > 0.8) return;
        const mat = cristalCasa();
        ventanas.push(mat);
        const cristal = caja(1.15, 1.05, 0.06, mat, lx, y0 + 1.35, zS - 0.08);
        cristal.castShadow = false;
        fachada.add(quieto(cristal));
      });
      [-0.8, 0.7].forEach(lz => {
        const mat = cristalCasa();
        ventanas.push(mat);
        const cristal = caja(0.06, 0.95, 1.05, mat, an / 2 + 0.04, y0 + 1.35, lz);
        cristal.castShadow = false;
        g.add(quieto(cristal));
      });
    }
    piezaCasa(g, an + 0.15, 0.1, 1.05, M.acera, 0, 0.08, zS - 0.78);
    piezaCasa(fachada, 1.15, 1.85, 0.08, puertaM, 1.85, 0.95, zS - 0.06);
    const ala = caja(1.7, 0.07, 0.7, toldo, 1.85, 2.05, zS - 0.35);
    ala.rotation.x = 0.18;
    fachada.add(quieto(ala));
    const lam = caja(0.16, 0.1, 0.16, portal, 1.85, 1.9, zS - 0.12);
    lam.castShadow = false;
    fachada.add(quieto(lam));
    [-0.7, 0.55].forEach(lx => {
      piezaCasa(g, 1.15, 0.12, 1.85, M.colchon, lx, 0.28, 0.55);
      piezaCasa(g, 1.05, 0.08, 0.9, M.manta[i % 2], lx, 0.36, 0.85);
      piezaCasa(g, 0.55, 0.1, 0.28, M.almohada, lx, 0.38, -0.15);
    });
    const huecos = [];
    [-0.7, 0.55].forEach(lx => {
      const dentro = localCasa(x, z, yaw, lx, 0, zS + 0.85);
      const cama = localCasa(x, z, yaw, lx, 0.62, 0.7);
      const acera = localCasa(x, z, yaw, lx, 0.2, zS - 0.78);
      const puerta = localCasa(x, z, yaw, 1.7, 0, zS - 0.85);
      huecos.push({
        x: dentro.x, y: 0, z: dentro.z, yaw: 0,
        camaX: cama.x, camaY: cama.y, camaZ: cama.z,
        mesaX: dentro.x, mesaZ: dentro.z,
        aceraX: acera.x, aceraZ: acera.z,
        puertaX: puerta.x, puertaZ: puerta.z,
      });
    });
    grupoCiudad.add(g);
    casas.push({ i, c, r, x, z, an, fo, pisos, corona: h + 0.8, fachada, ventanas, portal, huecos });
  }
  function construirBarrio(rejilla) {
    casas = [];
    vuelta = {};
    const slots = window.LayoutExterior && LayoutExterior.barrio;
    if (slots && slots.length) {
      slots.forEach((s, i) => construirCasa(i, 0, 0, rejilla, s));
      return;
    }
    Nav.celdasBarrio(rejilla.cols, rejilla.rows).forEach((celda, i) => construirCasa(i, celda[0], celda[1], rejilla));
  }
  function presentarEdificio(b) {
    const spec = parcelas && parcelas[b.id];
    if (!spec) return;
    b.visual = spec;
    b.cx = spec.x;
    b.cz = spec.z;
    b.yaw = spec.yaw;
    if (spec.ancho) b.ancho = spec.ancho;
    if (spec.fondo) b.fondo = spec.fondo;
    const pl = Nav.plano(b.ancho, b.fondo);
    b.ascensorL = { lx: pl.asc.lx, lz: pl.asc.lz };
    b.puerta = Nav.localAMundo(b, 0, 0, -b.fondo / 2);
    b.dentro = Nav.localAMundo(b, 0, 0, -b.fondo / 2 + 1.05);
    b.ascensor = Nav.localAMundo(b, b.ascensorL.lx, 0, b.ascensorL.lz);
    b.out = { x: -Math.sin(b.yaw), z: -Math.cos(b.yaw) };
    b.right = { x: Math.cos(b.yaw), z: -Math.sin(b.yaw) };
    b.dx = b.puerta.x + b.out.x * 3.15;
    b.dz = b.puerta.z + b.out.z * 3.15;
    b.bancos = [-1.15, 1.15].map(lat => ({
      x: b.puerta.x + b.right.x * lat + b.out.x * 1.55,
      z: b.puerta.z + b.right.z * lat + b.out.z * 1.55,
      yaw: b.yaw,
    }));
  }
  function enParcela(x, z) {
    for (let i = 0; i < casas.length; i++) {
      const c = casas[i];
      if (Math.abs(x - c.x) < c.an * 0.5 + 0.35 && Math.abs(z - c.z) < c.fo * 0.5 + 0.45) return true;
    }
    return false;
  }
  function huecoBot(casa, slot) {
    const h = casa.huecos[slot % casa.huecos.length];
    const n = Math.floor(slot / casa.huecos.length);
    const ox = (n % 3 - 1) * 0.28;
    if (!ox) return h;
    return {
      x: h.x + ox, y: h.y, z: h.z, yaw: h.yaw,
      camaX: h.camaX + ox, camaY: h.camaY, camaZ: h.camaZ,
      mesaX: h.mesaX + ox, mesaZ: h.mesaZ,
      aceraX: h.aceraX + ox, aceraZ: h.aceraZ,
      puertaX: h.puertaX, puertaZ: h.puertaZ,
    };
  }
  function iniciarVuelta(id, desde, h, t) {
    const d1 = Math.hypot(h.puertaX - desde.x, h.puertaZ - desde.z);
    const d2 = Math.hypot(h.x - h.puertaX, h.z - h.puertaZ) + Math.abs(h.y);
    vuelta[id] = {
      t0: t, desdeX: desde.x, desdeY: desde.y || 0, desdeZ: desde.z,
      puertaX: h.puertaX, puertaZ: h.puertaZ, x: h.x, y: h.y, z: h.z, yaw: h.yaw,
      dur1: Math.max(0.8, d1 / 3.4), dur2: Math.max(0.5, d2 / 3.4),
    };
  }
  function pasoVuelta(cam, t) {
    const e = (t - cam.t0) / 1000;
    if (e >= cam.dur1 + cam.dur2) return null;
    if (e < cam.dur1) {
      const u = Nav.suave(e / cam.dur1);
      const x = Nav.lerp(cam.desdeX, cam.puertaX, u);
      const z = Nav.lerp(cam.desdeZ, cam.puertaZ, u);
      return {
        x, y: Nav.lerp(cam.desdeY, 0, Math.min(1, e / 0.35)), z,
        yaw: Math.atan2(cam.puertaX - cam.desdeX, cam.puertaZ - cam.desdeZ),
        andar: 1, fase: 'vuelta',
      };
    }
    const u = Nav.suave((e - cam.dur1) / cam.dur2);
    return {
      x: Nav.lerp(cam.puertaX, cam.x, u), y: Nav.lerp(0, cam.y, u), z: Nav.lerp(cam.puertaZ, cam.z, u),
      yaw: cam.yaw, andar: 1, fase: 'vuelta',
    };
  }
  function poseEnCasa(b, h, dormido, sonando, ic, t, slot) {
    const abierta = casaAbierta === ic && !abierto;
    let x = h.aceraX, y = 0.2, z = h.aceraZ, andar = 0, fase = 'acera';
    if (dormido) { x = h.camaX; y = h.camaY; z = h.camaZ; fase = 'casa'; }
    else if (abierta) { x = h.x; y = h.y; z = h.z; fase = 'casa'; }
    else {
      const u = (Math.sin(t * 0.0013 + slot * 1.4) + 1) / 2;
      x = h.aceraX + (u - 0.5) * 0.9;
      andar = 1;
    }
    return {
      id: b.id, nombre: b.nombre, color: b.color || '#b9a6ff', edificio: null,
      abrePuerta: false, abreAscensor: false, planta: 0, sentado: 0,
      x, y, z, yaw: 0, andar, dormido: dormido ? 1 : 0, actividad: dormido ? 0 : 1,
      sonando: !!sonando, fase, casa: ic,
    };
  }
  function aplicarCasas(poses, t, luz, dt) {
    if (!casas.length || !estado || !estado.bots) return poses;
    const noche = luz && luz.noche ? luz.noche : 0;
    const loc = estado.loc || {};
    const n = casas.length;
    const porBot = new Map();
    const grupos = [];
    for (let i = 0; i < n; i++) grupos.push([]);
    estado.bots.forEach(b => {
      if (!b || b.grupo) return;
      porBot.set(b.id, b);
      grupos[Nav.indiceCasa(b.id, n)].push(b.id);
    });
    const slotDe = {};
    grupos.forEach(g => { g.sort(); g.forEach((id, i) => { slotDe[id] = i; }); });
    const salida = [];
    poses.forEach(p => {
      const b = porBot.get(p.id);
      if (!b || Nav.destinoCasa(b, loc, noche) === 'trabajo') salida.push(p);
    });
    const kLuz = 1 - Math.exp(-3 * Math.max(dt || 0.016, 0.016));
    const tintaCasa = new THREE.Color();
    estado.bots.forEach(b => {
      if (!b || b.grupo) return;
      const dest = Nav.destinoCasa(b, loc, noche);
      if (dest === 'trabajo') {
        delete vuelta[b.id];
        activoPrevio[b.id] = !!b.activo;
        return;
      }
      const ic = Nav.indiceCasa(b.id, n);
      const casa = casas[ic];
      const slot = slotDe[b.id] || 0;
      const h = huecoBot(casa, slot);
      const previo = activoPrevio[b.id];
      const primero = previo === undefined;
      const termino = previo === true && !b.activo;
      const r = robots[b.id];
      const lejos = r && Math.hypot(r.position.x - h.x, r.position.z - h.z) > 3;
      if (!primero && !vuelta[b.id] && (termino || (dest === 'sueno' && lejos))) {
        const desde = r
          ? { x: r.position.x, y: r.position.y, z: r.position.z }
          : { x: h.puertaX, y: 0, z: h.puertaZ };
        iniciarVuelta(b.id, desde, h, t);
      }
      activoPrevio[b.id] = !!b.activo;
      const cam = vuelta[b.id];
      if (cam) {
        const paso = pasoVuelta(cam, t);
        if (paso) {
          salida.push({
            id: b.id, nombre: b.nombre, color: b.color || '#b9a6ff', edificio: null,
            abrePuerta: false, abreAscensor: false, planta: 0, sentado: 0, dormido: 0,
            actividad: 0,             sonando: dest === 'sueno', fase: 'vuelta', casa: ic,
            x: paso.x, y: paso.y, z: paso.z, yaw: paso.yaw, andar: 1,
          });
          return;
        }
        delete vuelta[b.id];
      }
      const dormido = Nav.duerme(b, noche);
      salida.push(poseEnCasa(b, h, dormido, dest === 'sueno', ic, t, slot));
    });
    const duermeEn = casas.map(() => false);
    salida.forEach(p => { if (p.casa != null && p.dormido) duermeEn[p.casa] = true; });
    casas.forEach((c, i) => {
      const abierta = casaAbierta === i && !abierto;
      if (c.fachada) c.fachada.visible = !abierta;
      c.ventanas.forEach((mat, wi) => {
        const tenue = duermeEn[i] && wi === 0;
        const meta = tenue ? 0.07 : (noche > 0.45 ? 1.15 : 0.62);
        mat.emissiveIntensity += (meta - mat.emissiveIntensity) * kLuz;
        tintaCasa.set(tenue ? '#6e8498' : '#ffb15a');
        mat.emissive.lerp(tintaCasa, kLuz);
      });
      if (c.portal) c.portal.emissiveIntensity += ((noche > 0.35 ? 1.05 : 0.28) - c.portal.emissiveIntensity) * kLuz;
    });
    return salida;
  }
  function pintarSuenos(poses) {
    const capa = document.getElementById('rotulos3d');
    if (!capa) return;
    let box = capa.querySelector('.suenos');
    if (!box) {
      box = document.createElement('div');
      box.className = 'suenos';
      capa.append(box);
    }
    const ids = [];
    const vistos = new Set();
    poses.forEach(p => {
      if (!p.sonando || vistos.has(p.casa)) return;
      vistos.add(p.casa);
      ids.push(p.casa);
    });
    const firmaS = ids.join(',');
    if (box.dataset.f === firmaS) return;
    box.dataset.f = firmaS;
    box.replaceChildren();
    ids.forEach(ic => {
      const casa = casas[ic];
      if (!casa) return;
      const el = document.createElement('div');
      el.className = 'sueno';
      el.dataset.x = String(casa.x);
      el.dataset.y = String(casa.corona);
      el.dataset.z = String(casa.z);
      el.textContent = 'Dreaming: nightly review';
      box.append(el);
    });
  }

  function tramaCiudad(rejilla, lay) {
      const L = window.LayoutExterior;
      if (!L) return;
      trafico = null;
      if (suelo) {
        suelo.geometry.dispose();
        suelo.geometry = new THREE.CircleGeometry(150, 96);
        suelo.rotation.x = -Math.PI / 2;
        suelo.position.set(L.mira[0], -0.04, L.mira[1]);
        /* Not matCesped: its north clipping plane shows as a hard edge once the camera turns. */
        suelo.material = matStd({ color: '#6a726c', roughness: 0.96 });
      }
      const asfalto = matStd({ color: '#2a3038', roughness: 0.95, metalness: 0.05 });
      const aceraM = matStd({ color: '#c4c8d0', roughness: 0.9 });
      const bordilloM = matStd({ color: '#8b919a', roughness: 0.88 });
      const cespedM = matStd({ color: '#3c9a36', roughness: 0.94 });
      const loteM = matStd({ color: '#b7bcc4', roughness: 0.92 });
      const plazaM = matStd({ color: '#b7b3a8', roughness: 0.9 });
      const setoM = matStd({ color: '#2f6e32', roughness: 0.86 });
      const lineaM = new THREE.MeshBasicMaterial({ color: '#e6ebf1' });
      const cebraM = new THREE.MeshBasicMaterial({ color: '#f7f8fa', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const ancho = L.anchoAsfalto || 3.15;
      const medio = ancho / 2;
      const losas = [], bordillos = [], lineas = [], asfaltos = [], cebras = [], setos = [];
      const cruce = (eje, u) => {
        const ejes = eje === 'x' ? L.vx : L.hz;
        for (let i = 0; i < ejes.length; i++) if (Math.abs(u - ejes[i]) < medio + 0.4) return true;
        return false;
      };
      L.calles.forEach(c => {
        const largo = c.b - c.a;
        const cx = c.eje === 'x' ? (c.a + c.b) / 2 : c.fijo;
        const cz = c.eje === 'x' ? c.fijo : (c.a + c.b) / 2;
        asfaltos.push({ x: cx, z: cz, y0: 0.045, h: 0.05, sx: c.eje === 'x' ? largo : ancho, sz: c.eje === 'x' ? ancho : largo });
        const lado = medio + 0.62;
        [-1, 1].forEach(s => {
          const ox = c.eje === 'z' ? s * lado : 0;
          const oz = c.eje === 'x' ? s * lado : 0;
          losas.push({
            x: cx + ox, z: cz + oz, y0: 0.05, h: 0.07,
            sx: c.eje === 'x' ? largo : 1.15, sz: c.eje === 'x' ? 1.15 : largo,
          });
          const bx = c.eje === 'z' ? s * (medio + 0.08) : 0;
          const bz = c.eje === 'x' ? s * (medio + 0.08) : 0;
          bordillos.push({
            x: cx + bx, z: cz + bz, y0: 0.06, h: 0.12,
            sx: c.eje === 'x' ? largo : 0.16, sz: c.eje === 'x' ? 0.16 : largo,
          });
        });
        for (let u = c.a + 1.6; u < c.b - 1.4; u += 2.6) {
          if (cruce(c.eje, u)) continue;
          if (c.eje === 'x') lineas.push({ x: u, z: c.fijo, y0: 0.09, h: 0.012, sx: 1.15, sz: 0.08 });
          else lineas.push({ x: c.fijo, z: u, y0: 0.09, h: 0.012, sx: 0.08, sz: 1.15 });
        }
      });
      for (let i = 0; i < L.vx.length; i++) {
        for (let j = 0; j < L.hz.length; j++) {
          const x = L.vx[i], z = L.hz[j];
          [-1, 1].forEach(s => {
            for (let k = 0; k < 4; k++) {
              const u = medio + 0.45 + k * 0.36;
              cebras.push({ x: x + s * u, z: z, y0: 0.1, h: 0.012, sx: 0.16, sz: ancho * 0.62 });
              cebras.push({ x: x, z: z + s * u, y0: 0.1, h: 0.012, sx: ancho * 0.62, sz: 0.16 });
            }
          });
        }
      }
      for (let i = 0; i < L.vx.length - 1; i++) {
        for (let j = 0; j < L.hz.length - 1; j++) {
          const margen = medio + 1.45;
          const x0 = L.vx[i] + margen, x1 = L.vx[i + 1] - margen;
          const z0 = L.hz[j] + margen, z1 = L.hz[j + 1] - margen;
          if (x1 - x0 < 2 || z1 - z0 < 2) continue;
          const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
          losas.push({ x: cx, z: cz, y0: 0.03, h: 0.04, sx: w, sz: d, lote: true });
        }
      }
      (L.parcelas || []).forEach(p => {
        const mat = p.tipo === 'plaza' ? plazaM : cespedM;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d), mat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(p.x, 0.08, p.z);
        m.receiveShadow = true;
        grupoCiudad.add(m);
        if (p.tipo === 'parque') {
          setos.push({ x: p.x, z: p.z - p.d / 2, y0: 0.08, h: 0.45, sx: p.w, sz: 0.28 });
          setos.push({ x: p.x, z: p.z + p.d / 2, y0: 0.08, h: 0.45, sx: p.w, sz: 0.28 });
          setos.push({ x: p.x - p.w / 2, z: p.z, y0: 0.08, h: 0.45, sx: 0.28, sz: p.d });
          setos.push({ x: p.x + p.w / 2, z: p.z, y0: 0.08, h: 0.45, sx: 0.28, sz: p.d });
        }
      });
      const madera = matStd({ color: '#6d5340', roughness: 0.6 });
      const pataB = matStd({ color: '#4e463e', metalness: 0.3, roughness: 0.5 });
      (L.bancos || []).forEach(bn => {
        const g = new THREE.Group();
        g.add(quieto(caja(1.15, 0.08, 0.4, madera, 0, 0.46, 0)));
        g.add(quieto(caja(0.08, 0.46, 0.32, pataB, -0.46, 0.23, 0)));
        g.add(quieto(caja(0.08, 0.46, 0.32, pataB, 0.46, 0.23, 0)));
        g.add(quieto(caja(1.15, 0.42, 0.06, madera, 0, 0.7, -0.16)));
        g.position.set(bn.x, 0, bn.z);
        g.rotation.y = bn.yaw || 0;
        grupoCiudad.add(g);
      });
      construirRelleno();
      const lotes = losas.filter(v => v.lote);
      const aceras = losas.filter(v => !v.lote);
      instanciasCaja(aceras, aceraM, false);
      instanciasCaja(lotes, loteM, false);
      instanciasCaja(bordillos, bordilloM, false);
      instanciasCaja(asfaltos, asfalto, false);
      instanciasCaja(lineas, lineaM, false);
      instanciasCaja(cebras, cebraM, false);
      instanciasCaja(setos, setoM, true);
      construirBarrio(rejilla);
      const copas = [], copasAltas = [], troncos = [];
      const tono = ['#3f8a32', '#67b34a', '#2f6e28'];
      (L.arboles || []).forEach((p, i) => {
        const x = p[0], z = p[1], s = p[2] || 1;
        if (dentroHuella(x, z, 0.7)) return;
        if (enParcela(x, z)) return;
        copas.push({ x: x, z: z, y0: 0.45, h: 1.15 * s, sx: 1.15 * s, sz: 1.15 * s, color: tono[i % 3] });
        copasAltas.push({ x: x, z: z, y0: 0.45 + 0.85 * s, h: 0.75 * s, sx: 0.82 * s, sz: 0.82 * s, color: tono[(i + 1) % 3] });
        troncos.push({ x: x, z: z, y0: 0, h: 0.55 * s, sx: 0.55, sz: 0.55, color: '#8a5a38' });
      });
      instanciasForma(geoTronco, troncos, matStd({ color: '#ffffff', roughness: 0.9 }), true);
      instanciasForma(geoCopa, copas, matStd({ color: '#ffffff', roughness: 0.88, flatShading: true }), true);
      instanciasForma(geoCopa, copasAltas, matStd({ color: '#ffffff', roughness: 0.88, flatShading: true }), true);
      if (!haloMat) {
        haloMat = new THREE.MeshBasicMaterial({
          color: '#ffd2a0', transparent: true, opacity: 0, depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const cnv = document.createElement('canvas');
        cnv.width = 64; cnv.height = 64;
        const cg = cnv.getContext('2d');
        const grd = cg.createRadialGradient(32, 32, 2, 32, 32, 30);
        grd.addColorStop(0, 'rgba(255,226,170,0.95)');
        grd.addColorStop(0.45, 'rgba(255,186,90,0.35)');
        grd.addColorStop(1, 'rgba(255,170,70,0)');
        cg.fillStyle = grd; cg.fillRect(0, 0, 64, 64);
        const texHalo = new THREE.CanvasTexture(cnv);
        haloSpriteMat = new THREE.SpriteMaterial({
          map: texHalo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0,
        });
      }
      const geoHalo = new THREE.CircleGeometry(0.48, 12);
      const matsF = [];
      const bombillas = [];
      (L.farolas || []).forEach(p => {
        const x = p[0], z = p[1];
        if (dentroHuella(x, z, 0.45)) return;
        matsF.push(matrizSuelo(x, z, 0, 2.5, 0));
        bombillas.push({ x: x + 0.15, z: z - 0.15, y0: 2.35, h: 0.16, sx: 0.18, sz: 0.18 });
        const halo = new THREE.Mesh(geoHalo, haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.set(x, 0.16, z);
        halo.renderOrder = 2;
        grupoCiudad.add(halo);
        if (haloSpriteMat) {
          const sp = new THREE.Sprite(haloSpriteMat);
          sp.position.set(x, 2.55, z);
          sp.scale.set(0.7, 0.7, 1);
          grupoCiudad.add(sp);
        }
      });
      if (mallas['lamp-kit'] && matsF.length) instanciar('lamp-kit', matsF, true);
      instanciasCaja(bombillas, new THREE.MeshBasicMaterial({ color: '#ffe1a8' }), false);
      (L.luces || []).forEach(p => {
        const light = new THREE.PointLight(0xffc98a, 0, 16, 1.8);
        light.position.set(p.x, 3.2, p.z);
        scene.add(light);
        faros.push({ point: light, cabeza: null, charco: null });
      });
      const tipos = CLAVES_COCHE.filter(k => mallas[k]);
      const tramos = (L.carriles || []).filter(c => c.b - c.a > 4);
      if (!tipos.length || !tramos.length) return;
      trafico = { coches: [], grupos: {} };
      const porTipo = {};
      tipos.forEach(t => { porTipo[t] = []; });
      const n = Math.min(12, tramos.length);
      for (let i = 0; i < n; i++) {
        const tipo = tipos[i % tipos.length];
        const idx = porTipo[tipo].length;
        porTipo[tipo].push(i);
        trafico.coches.push({ tipo: tipo, idx: idx, carril: tramos[(i * 3) % tramos.length], u: (i * 0.17) % 1, v: 2.4 + (i % 4) * 0.45 });
      }
      Object.keys(porTipo).forEach(tipo => {
        if (porTipo[tipo].length) trafico.grupos[tipo] = mallaInstancia(tipo, porTipo[tipo].length, true);
      });
      moverTrafico(0);
    }
  function moverTrafico(dt) {
    if (!trafico) return;
    const sucios = {};
    trafico.coches.forEach(c => {
      const largo = Math.abs(c.carril.b - c.carril.a) || 1;
      c.u = (c.u + (dt || 0) * c.v / largo) % 1;
      const t = c.carril.dir > 0 ? c.u : 1 - c.u;
      const a = c.carril.a, b = c.carril.b;
      const x = c.carril.eje === 'x' ? a + (b - a) * t : c.carril.fijo;
      const z = c.carril.eje === 'z' ? a + (b - a) * t : c.carril.fijo;
      const dx = c.carril.eje === 'x' ? c.carril.dir : 0;
      const dz = c.carril.eje === 'z' ? c.carril.dir : 0;
      const yaw = Math.atan2(-dz, dx) + Math.PI / 2;
      const s = 1.12;
      const med = medidas[c.tipo];
      const y = med ? -med.minY * s + 0.06 : 0.06;
      const mundo = matrizSuelo(x, z, yaw, s, y);
      (trafico.grupos[c.tipo] || []).forEach(inst => {
        inst.setMatrixAt(c.idx, new THREE.Matrix4().multiplyMatrices(mundo, inst.userData.local));
        sucios[c.tipo] = true;
      });
    });
    Object.keys(sucios).forEach(tipo => (trafico.grupos[tipo] || []).forEach(inst => { inst.instanceMatrix.needsUpdate = true; }));
  }

  function sincronizar(s) {
    /* 2D stays in #mundo. The 3D canvas lives in #mundo3d so it does not cover the map. */
    if (!asegurar(document.getElementById('mundo3d') || document.getElementById('mundo'))) return;
    estado = s;
    abierto = s.edif || null;
    if (abierto == null) focoPlanta = null;
    const f = (s.edificios || []).map(e => (e.k || e.id) + ':' + ((e.fl && e.fl.length) || (e.plantas && e.plantas.length) || 0) + ':' + (e.estado || '') + ':' + (e.color || '') + ':' + (e.hitos || []).map(h => h.hecho ? 1 : 0).join('')).join('|');
    if (f !== firma) {
      firma = f;
      faros.forEach(f => { if (f.point) scene.remove(f.point); });
      faros = [];
      carteles.length = 0;
      while (grupoCiudad.children.length) grupoCiudad.remove(grupoCiudad.children[0]);
      edif3 = {};
      casas = [];
      vuelta = {};
      casaAbierta = null;
      layout = Nav.colocar(s.edificios || [], s.nodos || {});
      parcelas = window.LayoutExterior ? LayoutExterior.asignar(layout.map(b => b.id)) : null;
      layout.forEach(presentarEdificio);
      porId = {};
      layout.forEach(b => { porId[b.id] = b; });
      ciudadDensa = !!parcelas || !!(s.rejilla && s.rejilla.cols);
      layout.forEach(b => { b.nave = false; });
      if (!ciudadDensa) callesDe(s.nodos || {}, s.aristas || [], s.calles || []);
      layout.forEach(b => construirEdificio(b, s.puestos));
      if (ciudadDensa) tramaCiudad(s.rejilla, layout);
      const nodos = s.nodos || {};
      if (ciudadDensa) { pintarRotulos(); return; }
      const libre = (x, z, holgura) => {
        if (dentroHuella(x, z, holgura)) return false;
        return !Object.keys(nodos).some(id => {
          const w = Nav.aMundo(nodos[id][0], nodos[id][1]);
          return Math.hypot(w[0] - x, w[1] - z) < holgura + 1.1;
        });
      };
      const px = layout.reduce((a, b) => a + b.cx, 0) / Math.max(1, layout.length);
      const pz = layout.reduce((a, b) => a + b.cz, 0) / Math.max(1, layout.length);
      let arboles = 0;
      const tonos = [matHoja, matHoja2, matHoja3];
      for (let k = 0; k < 72 && arboles < 34; k++) {
        const ang = k * 2.399;
        const radio = 11 + (k % 8) * 2.7;
        const x = px + Math.cos(ang) * radio, z = pz + Math.sin(ang) * radio;
        if (!libre(x, z, 1.6)) continue;
        arbol(x, z, 0.82 + (k % 5) * 0.14, tonos[k % 3]);
        if (k % 3 === 0 && libre(x + 0.85, z + 0.4, 0.55)) arbusto(x + 0.85, z + 0.4, 1);
        arboles++;
      }
      const vistosL = new Set();
      (s.aristas || []).forEach(e => {
        const k = [e[0], e[1]].sort().join('|');
        if (vistosL.has(k) || !nodos[e[0]] || !nodos[e[1]] || faros.length >= 9) return;
        vistosL.add(k);
        const a = Nav.aMundo(nodos[e[0]][0], nodos[e[0]][1]);
        const b = Nav.aMundo(nodos[e[1]][0], nodos[e[1]][1]);
        const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
        const x = mx + (-dz / L) * 1.7, z = mz + (dx / L) * 1.7;
        if (libre(x, z, 0.8)) farola(x, z, true);
      });
      (s.farolas || []).forEach(f => {
        const w = Nav.aMundo(f.h[0], f.h[1]);
        farola(w[0], w[1], faros.length < 9);
      });
      let nCoche = 0;
      loteCoche = mallas['car-sedan'] ? { 'car-sedan': [], 'car-van': [], 'car-taxi': [] } : null;
      const vistosC = new Set();
      (s.aristas || []).forEach(e => {
        const k = [e[0], e[1]].sort().join('|');
        if (vistosC.has(k) || !nodos[e[0]] || !nodos[e[1]] || nCoche >= 6) return;
        vistosC.add(k);
        const a = Nav.aMundo(nodos[e[0]][0], nodos[e[0]][1]);
        const bpt = Nav.aMundo(nodos[e[1]][0], nodos[e[1]][1]);
        const dx = bpt[0] - a[0], dz = bpt[1] - a[1], L = Math.hypot(dx, dz);
        if (L < 7) return;
        const t = 0.36 + (nCoche % 3) * 0.14;
        const x = a[0] + dx * t + (-dz / L) * 0.28;
        const z = a[1] + dz * t + (dx / L) * 0.28;
        if (dentroHuella(x, z, 0.85)) return;
        coche(x, z, Math.atan2(-dz, dx), COLORES_COCHE[nCoche % COLORES_COCHE.length], nCoche);
        nCoche++;
      });
      if (loteCoche) {
        CLAVES_COCHE.forEach(k => instanciar(k, loteCoche[k], true));
        loteCoche = null;
      }
      const plaza = scene.getObjectByName('plaza');
      if (plaza) plaza.position.set(px, 0, pz);
      const laguna = scene.getObjectByName('laguna');
      if (laguna) {
        const candidatos = [[18, -16], [-20, 14], [16, 18], [-14, -18]];
        let puesto = candidatos[0];
        for (let i = 0; i < candidatos.length; i++) {
          const x = px + candidatos[i][0], z = pz + candidatos[i][1];
          if (libre(x, z, 3.2)) { puesto = [x - px, z - pz]; break; }
        }
        laguna.position.set(px + puesto[0], 0, pz + puesto[1]);
      }
    }
    pintarRotulos();
  }

  function pintarRotulos() {
    const capa = document.getElementById('rotulos3d');
    if (!capa || !estado) return;
    const ap = estado.activos || {};
    const idioma = (window.MC_I18N && (window.MC_I18N.working || window.MC_I18N.idle)) || '';
    const firmaR = layout.map(b => b.id + ':' + ((ap[b.id] || []).length)).join(',') + '|' + (abierto || '') + '|' + idioma;
    if (capa.dataset.f === firmaR && capa.childElementCount) return;
    capa.dataset.f = firmaR;
    capa.replaceChildren();
    layout.forEach(b => {
      const n = (ap[b.id] || []).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'etiq' + (n ? ' on' : '') + (abierto === b.id ? ' sel' : '');
      btn.dataset.edif = b.id;
      const ancla = (parcelas && LayoutExterior.anclaEtiqueta(b.id, parcelas[b.id])) || { x: b.cx, y: 2.15, z: b.cz };
      btn.dataset.x = String(ancla.x);
      btn.dataset.z = String(ancla.z);
      btn.dataset.y = String(ancla.y);
      const span = document.createElement('span');
      span.textContent = b.nombre || b.id;
      const small = document.createElement('small');
      const textos3d = window.MC_I18N || {};
      small.textContent = n ? n + ' ' + (textos3d.working || 'working') : (textos3d.idle || 'idle');
      btn.append(span, small);
      capa.append(btn);
    });
    const noms = document.createElement('div');
    noms.className = 'noms';
    capa.append(noms);
  }
  function escapar(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function corto(n) {
    const i = String(n).indexOf(' · ');
    const r = i < 0 ? String(n) : String(n).slice(i + 3);
    return r.length >= 5 ? r : String(n);
  }

  function aplicarLuz(L, edifId) {
    if (!L || !sol) return;
    const n = L.noche || 0;
    const dor = Math.max(L.dorM || 0, L.dorT || 0);
    const ata = L.ata || 0;
    const arriba = new THREE.Color('#8eb6dc').lerp(new THREE.Color('#152038'), n).lerp(new THREE.Color('#6d507c'), Math.min(0.7, dor * 0.4 + ata * 0.46));
    const abajo = new THREE.Color('#d7cfc6').lerp(new THREE.Color('#141a2e'), n * 0.92).lerp(new THREE.Color('#e4c4a6'), Math.min(0.4, dor * 0.26 + ata * 0.3));
    cieloMat.uniforms.arriba.value.copy(arriba);
    cieloMat.uniforms.abajo.value.copy(abajo);
    scene.fog.color.copy(abajo);
    const nieblaLay = !edifId && window.LayoutExterior && LayoutExterior.niebla;
    scene.fog.near = edifId ? 22 : (nieblaLay ? nieblaLay[0] : 78);
    scene.fog.far = edifId ? 80 : (nieblaLay ? nieblaLay[1] : 220);
    renderer.setClearColor(abajo);
    renderer.toneMappingExposure = 1.02 - n * 0.08 + dor * 0.04 + ata * 0.03;
    const lado = (L.dorM || 0) + (L.rosa || 0) - (L.dorT || 0) - ata;
    sol.position.set(26 * lado + 10, 18 + 30 * (1 - n * 0.55), 18);
    sol.intensity = (2.05 - dor * 0.28) * (1 - n) + 0.38;
    sol.color.set(n > 0.65 ? '#c5d4f5' : '#fff6ea').lerp(new THREE.Color('#ffd0a8'), Math.min(0.32, Math.max(dor, ata) * 0.32));
    ambiente.intensity = 0.5 * (1 - n) + 0.4;
    ambiente.color.copy(new THREE.Color(n > 0.5 ? '#6d88c0' : '#d6e8ff').lerp(new THREE.Color('#f0d2b8'), Math.max(dor, ata) * 0.16));
    ambiente.groundColor.copy(new THREE.Color(n > 0.5 ? '#243044' : '#4a5a48').lerp(new THREE.Color('#8a6848'), Math.max(dor, ata) * 0.28));
    relleno.intensity = 0.32 * (1 - n) + 0.16;
    estrellas.material.opacity = L.estrellas || 0;
    luna.visible = n > 0.35;
    luna.material.opacity = Math.min(1, n);
    const fl = L.fl || [];
    const media = fl.length ? fl.reduce((a, b) => a + b, 0) / fl.length : n;
    faros.forEach((f, i) => {
      const v = Math.max(fl[i] != null ? fl[i] : media, dor * 0.72, ata * 0.9, n * 0.85);
      if (f.point) f.point.intensity = (4.2 + n * 10) * v;
      if (f.cabeza && f.cabeza.material) f.cabeza.material.emissiveIntensity = 0.25 + 1.6 * Math.max(v, n * 0.7);
      if (f.charco && f.charco.material) f.charco.material.opacity = 0.05 + 0.38 * Math.max(v, n * 0.75);
    });
    Object.keys(edif3).forEach(id => {
      const e = edif3[id];
      const activos = estado && estado.activos && estado.activos[id] && estado.activos[id].length;
      const brillo = 0.08 + n * (activos ? 2.8 : 1.35) + dor * 0.15;
      const vidrio = e.vidrio || (e.cristales && e.cristales.material);
      const pieles = e.pieles && e.pieles.length ? e.pieles : (vidrio ? [vidrio] : []);
      const calido = Math.max(dor * 0.9, ata * 1.15);
      pieles.forEach(m => {
        if (m.userData.hitos) {
          m.emissiveIntensity = activos ? 0.12 + n * 1.25 : 0;
          m.color.set(activos && n > 0.4 ? '#ffc98a' : '#9fb8cc');
        } else if (m.map) {
          m.emissiveIntensity = Math.max(n > 0.35 ? 0.7 + n * 0.85 : 0.28, calido);
          m.emissive.set('#ffffff');
          m.color.set('#ffffff');
        } else {
          m.emissiveIntensity = n > 0.35 ? Math.max(brillo, 1.15) : 0.62;
          m.emissive.set('#ff8a2a');
          m.color.set(n > 0.45 ? '#ffc98a' : '#ffb06a');
          m.opacity = n > 0.45 ? 0.94 : 0.86;
        }
      });
      e.piloto.material.emissiveIntensity = activos ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(performance.now() / 420)) : 0.05;
      e.luzInt.intensity = (abierto === id ? 2.6 : 0.22) + n * (activos ? 1.15 : 0);
    });
    const brilloKit = n > 0.4 ? 0.72 + n * 0.8 : 0.55 + Math.max(dor, ata) * 0.9;
    matFachadas.forEach(m => { m.emissiveIntensity = 0.4 + Math.max(dor, ata) * 0.55 + n * 0.45; });
    matsKit.forEach(m => {
      m.emissive.set('#ffffff');
      m.emissiveIntensity = brilloKit;
    });
    const brilloHalo = Math.max(dor * 0.14, ata * 0.1, n * 0.36);
    if (haloMat) haloMat.opacity = brilloHalo;
    if (haloSpriteMat) haloSpriteMat.opacity = Math.min(n > 0.45 ? 0.34 : 0.14, brilloHalo);
  }

  function usarCamara(orto) {
    const siguiente = orto ? camOrto : camPersp;
    if (!siguiente || camera === siguiente) return;
    siguiente.position.copy(camera.position);
    camera = siguiente;
  }

  function aplicarVista(V, edifId) {
    if (!camera || !V || !(V.cw > 0) || !(V.k > 0)) return;
    vistaV = V; vistaEdif = edifId;
    const w = V.cw, h = V.ch;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    if (cieloMat && cieloMat.uniforms.alto) cieloMat.uniforms.alto.value = renderer.domElement.height;
    camera.aspect = w / h;
    camera.fov = edifId ? 32 : 28;
    camera.updateProjectionMatrix();
    const visCx = -V.tx / V.k + w / V.k / 2;
    const visCy = -V.ty / V.k + h / V.k / 2;
    const centro = Nav.aMundo(visCx, visCy);
    const span = h / V.k;
    let dist = span * Nav.ESCALA * 1.34;
    mira.set(centro[0], 1.15, centro[1]);
    let ox = 1, oy = 1.05, oz = 1;
    const puerta = !!(modoPuerta && porId[modoPuerta] && !edifId);
    const casa = !!(edifId && porId[edifId]);
    usarCamara(!(puerta || casa));
    if (camera.isOrthographicCamera && !puerta && !casa) {
      let factorCam = ciudadDensa ? 0.42 : 0.3;
      const casaZoom = casaAbierta != null && casas[casaAbierta] && !abierto;
      if (casaZoom) {
        const c = casas[casaAbierta];
        mira.set(c.x, 1.7, c.z + 0.4);
        factorCam = 0.12;
        ox = 0.22; oy = 0.58; oz = 1;
      } else if (ciudadDensa && encuadreObra && porId.emp) {
        const e = porId.emp;
        mira.set(e.cx, 4.6, e.cz + 2.4);
        factorCam = 0.16;
        ox = 1; oy = 0.72; oz = 1;
      } else if (ciudadDensa && encuadreBarrio && casas.length) {
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        casas.forEach(c => {
          minX = Math.min(minX, c.x - 4);
          maxX = Math.max(maxX, c.x + 4);
          minZ = Math.min(minZ, c.z - 2);
          maxZ = Math.max(maxZ, c.z + 6);
        });
        mira.set((minX + maxX) / 2, 2.2, (minZ + maxZ) / 2);
        factorCam = 0.2;
        ox = 1; oy = 0.7; oz = 1;
      } else if (ciudadDensa) {
        const Lx = window.LayoutExterior;
        if (Lx) {
          ox = Lx.ojo[0]; oy = Lx.ojo[1]; oz = Lx.ojo[2];
          const lim = Lx.limite || [-40, 40, -40, 60];
          const dx = (visCx - 640) * (Lx.pan || 0);
          const dz = (visCy - 360) * (Lx.pan || 0);
          panX = Math.max(lim[0] - Lx.mira[0] - dx, Math.min(lim[1] - Lx.mira[0] - dx, panX));
          panZ = Math.max(lim[2] - Lx.mira[1] - dz, Math.min(lim[3] - Lx.mira[1] - dz, panZ));
          mira.set(
            Math.max(lim[0], Math.min(lim[1], Lx.mira[0] + dx + panX)),
            Lx.miraY || 2.4,
            Math.max(lim[2], Math.min(lim[3], Lx.mira[1] + dz + panZ))
          );
          factorCam = Lx.factor;
        } else {
          ox = 1; oy = 0.68; oz = 1;
          mira.x -= 8;
          mira.z += 5;
          factorCam = 0.32;
        }
      }
      const halfH = span * Nav.ESCALA * factorCam;
      const halfW = halfH * (w / Math.max(1, h));
      camera.left = -halfW;
      camera.right = halfW;
      camera.top = halfH;
      camera.bottom = -halfH;
      camera.near = 0.2;
      camera.far = 520;
      camera.updateProjectionMatrix();
      const spin = orbitYaw;
      const spunX = ox * Math.cos(spin) - oz * Math.sin(spin);
      const spunZ = ox * Math.sin(spin) + oz * Math.cos(spin);
      ox = spunX;
      oz = spunZ;
      const dir = tmp.set(ox, oy, oz).normalize();
      const distOrto = (ciudadDensa && window.LayoutExterior) ? LayoutExterior.dist : 96;
      querer.copy(mira).addScaledVector(dir, distOrto);
      const salto = arrastrando || !camera.userData.visto || camera.userData.foco !== '';
      camera.userData.foco = '';
      if (salto) { camera.position.copy(querer); camera.userData.visto = true; }
      else camera.position.lerp(querer, 0.45);
      camera.lookAt(mira);
      sol.target.position.set(0, 0, 0);
      sol.target.updateMatrixWorld();
      return;
    }
    camera.aspect = w / h;
    camera.fov = edifId ? 32 : 28;
    camera.updateProjectionMatrix();
    if (puerta) {
      const b = porId[modoPuerta];
      camera.clearViewOffset();
      camera.fov = 30;
      camera.updateProjectionMatrix();
      mira.set(b.puerta.x + b.out.x * 0.15, 1.15, b.puerta.z + b.out.z * 0.15);
      querer.set(
        b.puerta.x + b.out.x * 4.6 + b.right.x * 2.2,
        1.7,
        b.puerta.z + b.out.z * 4.6 + b.right.z * 2.2
      );
      if (!camera.userData.visto) { camera.position.copy(querer); camera.userData.visto = true; }
      else camera.position.lerp(querer, 0.28);
      camera.lookAt(mira);
      return;
    }
    if (edifId && porId[edifId]) {
      const b = porId[edifId];
      const idx = focoPlanta != null ? focoPlanta : Nav.indiceDeAltura(b.plantas, 0);
      const piso = Nav.desdeSuelo(Math.max(0, Math.min(b.plantas.length - 1, idx)), b.plantas);
      const yF = piso * ALT + 0.9;
      mira.set(b.cx, yF, b.cz);
      const d = Math.max(b.ancho, b.fondo) * 2.35 + 3.2;
      ox = b.out.x * 0.82 + b.right.x * 0.72;
      oz = b.out.z * 0.82 + b.right.z * 0.72;
      oy = 1.05;
      dist = d;
      camera.fov = 28;
      camera.updateProjectionMatrix();
      const w = Math.max(1, V.cw), h = Math.max(1, V.ch);
      camera.setViewOffset(w, h, -w * 0.22, h * 0.02, w, h);
    } else camera.clearViewOffset();
    const dir = tmp.set(ox, oy, oz).normalize();
    querer.copy(mira).addScaledVector(dir, dist);
    const salto = !camera.userData.visto || camera.userData.foco !== (edifId || '');
    camera.userData.foco = edifId || '';
    if (salto) { camera.position.copy(querer); camera.userData.visto = true; }
    else camera.position.lerp(querer, edifId ? 0.4 : 0.45);
    camera.lookAt(mira);
    sol.target.position.set(0, 0, 0);
    sol.target.updateMatrixWorld();
  }

  function idsEspera() {
    const s = new Set();
    const lista = (estado && estado.esperan) || [];
    for (let i = 0; i < lista.length; i++) s.add(String(lista[i]).toLowerCase());
    return s;
  }
  /* In the outdoor view the desk stays inside: the bot is shown on the sidewalk, not on the facade or the roof. */
  function poseEnAcera(p) {
    if (!p) return p;
    if (abierto && abierto === p.edificio) return p;
    const b = porId[p.edificio];
    if (!b || !b.puerta || !b.out || !b.right) return p;
    const local = Nav.localDe(b, p.x, p.z);
    const enHuella = Math.abs(local.lx) < b.ancho / 2 + 0.4 && Math.abs(local.lz) < b.fondo / 2 + 0.4;
    const interior = p.fase === 'puesto' || p.fase === 'pasillo' || p.fase === 'vestibulo' || p.fase === 'ascensor' || p.fase === 'puerta' || (p.y || 0) > 0.45 || enHuella;
    if (!interior) {
      if ((p.y || 0) > 0.05) return Object.assign({}, p, { y: 0 });
      return p;
    }
    if (b.obra) return Object.assign({}, p, { y: 0 });
    let h = 0;
    const s = String(p.id || '');
    for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0;
    const lat = ((h % 5) - 2) * 0.85;
    const fuera = 4.15 + (h % 3) * 0.28;
    return Object.assign({}, p, {
      x: b.puerta.x + b.out.x * fuera + b.right.x * lat,
      y: 0,
      z: b.puerta.z + b.out.z * fuera + b.right.z * lat,
      yaw: b.yaw,
      sentado: 0,
    });
  }
  function moverRobots(poses, dt, t) {
    const vistos = new Set();
    const esperaIds = idsEspera();
    poses.forEach(p0 => {
      const p = poseEnAcera(p0);
      vistos.add(p.id);
      let r = robots[p.id];
      if (!r) {
        r = robots[p.id] = crearRobot(p.color);
        r.userData.bot = p.id;
        grupoBots.add(r);
      }
      if (!r.userData.listo) {
        r.position.set(p.x, p.y, p.z);
        r.rotation.y = p.yaw || 0;
        r.rotation.x = p.dormido ? Math.PI / 2 : 0;
        r.userData.listo = true;
      } else {
        const k = 1 - Math.exp(-10 * dt);
        r.position.x += (p.x - r.position.x) * k;
        r.position.y += (p.y - r.position.y) * k;
        r.position.z += (p.z - r.position.z) * k;
        let dy = (p.yaw || 0) - r.rotation.y;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        r.rotation.y += dy * Math.min(1, k * 1.4);
        const tumbar = p.dormido ? Math.PI / 2 : 0;
        r.rotation.x += (tumbar - r.rotation.x) * Math.min(1, k);
        r.rotation.z += (0 - r.rotation.z) * Math.min(1, k);
      }
      const vel = dt > 0 ? Math.hypot(r.position.x - (r.userData.px == null ? r.position.x : r.userData.px), r.position.z - (r.userData.pz == null ? r.position.z : r.userData.pz)) / dt : 0;
      r.userData.px = r.position.x; r.userData.pz = r.position.z;
      const anda = p.andar && p.fase !== 'ascensor' && vel > 0.12;
      if (anda) r.userData.paso += dt * (7.2 + Math.min(3, vel));
      const s = Math.sin(r.userData.paso);
      const cyc = Math.cos(r.userData.paso);
      const partes = r.userData.partes;
      const enObra = !!(p.edificio && porId[p.edificio] && porId[p.edificio].obra && p.fase !== 'calle' && p.fase !== 'reposo');
      const kit = r.userData.kit;
      const lleva = !enObra && !p.sentado && !p.dormido && p.fase !== 'casa' && p.fase !== 'vuelta' && p.fase !== 'acera';
      const conCaja = (variante(p.id) % 2) === 0;
      const pieza = kit || partes;
      if (pieza && pieza.casco) pieza.casco.visible = enObra;
      if (pieza && pieza.tablet) pieza.tablet.visible = lleva && !conCaja;
      if (pieza && pieza.carga) pieza.carga.visible = lleva && conCaja;
      if (kit && kit.baliza) {
        const espera = esperaIds.has(String(p.id).toLowerCase()) && !p.dormido;
        kit.baliza.visible = espera;
        if (espera) kit.baliza.scale.setScalar(1 + 0.12 * Math.sin(t * 0.008));
      }
      if (kit) {
        const nombre = p.dormido ? 'Idle' : (p.sentado ? 'Sitting' : (anda ? 'Walking' : 'Idle'));
        if (kit.clip !== nombre && kit.acciones[nombre]) {
          const prev = kit.acciones[kit.clip];
          const next = kit.acciones[nombre];
          if (prev && prev !== next) prev.fadeOut(0.2);
          next.reset().fadeIn(0.2).play();
          kit.clip = nombre;
        }
        kit.mixer.update(dt);
      } else if (partes) {
      const suaveArt = 1 - Math.exp(-14 * Math.max(dt, 0.016));
      const ir = (obj, clave, meta) => { obj[clave] += (meta - obj[clave]) * suaveArt; };
      let caderaY = 0.84, plx = 0, prx = 0, rl = 0, rr = 0, hl = 0, hr = 0, hzL = 0.06, hzR = -0.06, cx = 0, cy = 0;
      if (p.sentado) {
        caderaY = 0.42;
        plx = -1.32; prx = -1.32; rl = 1.22; rr = 1.22;
        const tecleo = p.fase === 'puesto' ? Math.sin(t * 0.014) : Math.sin(t * 0.002);
        hl = -0.62 + tecleo * 0.14;
        hr = -0.55 + Math.sin(t * 0.014 + 1.3) * (p.fase === 'puesto' ? 0.14 : 0.04);
        hzL = 0.22; hzR = -0.22;
        cx = p.fase === 'puesto' ? 0.22 : 0.06;
        cy = Math.sin(t * 0.0016) * 0.1;
      } else if (anda) {
        caderaY = 0.84 + Math.abs(s) * 0.045;
        plx = s * 0.72; prx = -s * 0.72;
        rl = Math.max(0, -s) * 1.05; rr = Math.max(0, s) * 1.05;
        hl = -s * 0.62; hr = s * 0.62;
        hzL = 0.1 + cyc * 0.04; hzR = -0.1 - cyc * 0.04;
        cy = s * 0.06;
        partes.cadera.rotation.z = s * 0.05;
      } else {
        partes.cadera.rotation.z = 0;
        hl = Math.sin(t * 0.0018) * 0.06;
        hr = Math.sin(t * 0.0018 + 1) * 0.06;
        cy = Math.sin(t * 0.0011) * 0.14;
      }
      if (!anda) partes.cadera.rotation.z += (0 - partes.cadera.rotation.z) * suaveArt;
      ir(partes.cadera.position, 'y', caderaY);
      ir(partes.pL.raiz.rotation, 'x', plx);
      ir(partes.pR.raiz.rotation, 'x', prx);
      ir(partes.pL.rodilla.rotation, 'x', rl);
      ir(partes.pR.rodilla.rotation, 'x', rr);
      ir(partes.hombroL.rotation, 'x', hl);
      ir(partes.hombroR.rotation, 'x', hr);
      ir(partes.hombroL.rotation, 'z', hzL);
      ir(partes.hombroR.rotation, 'z', hzR);
      ir(partes.cabeza.rotation, 'x', cx);
      ir(partes.cabeza.rotation, 'y', cy);
      }
      r.visible = !(modoPuerta && p.sentado && p.edificio === modoPuerta);
      if (abierto && p.edificio !== abierto) r.visible = false;
      if (r.visible && abierto && p.edificio === abierto && p.fase !== 'calle' && p.fase !== 'puerta' && p.fase !== 'reposo') {
        const e = edif3[abierto];
        if (e && e.lay && e.pisos && e.pisos.length) {
          const idx = focoPlanta != null ? focoPlanta : Nav.indiceDeAltura(e.lay.plantas, 0);
          const foco = Nav.desdeSuelo(Math.max(0, Math.min(e.lay.plantas.length - 1, idx)), e.lay.plantas);
          if ((p.planta || 0) !== foco) r.visible = false;
        }
      }
    });
    Object.keys(robots).forEach(id => {
      if (!vistos.has(id)) { grupoBots.remove(robots[id]); delete robots[id]; }
    });
    Object.keys(edif3).forEach(id => {
      const e = edif3[id];
      if (!e.baliza) return;
      const on = poses.some(p => esperaIds.has(String(p.id).toLowerCase()) && p.edificio === id);
      e.baliza.visible = on && abierto !== id;
      if (on) e.baliza.scale.setScalar(1 + 0.1 * Math.sin(t * 0.007));
    });
    const capa = document.getElementById('rotulos3d');
    const noms = capa && capa.querySelector('.noms');
    if (noms) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      noms.replaceChildren();
      poses.forEach(p => {
        const r = robots[p.id];
        if (!r) return;
        if (modoPuerta && (p.edificio !== modoPuerta || p.sentado)) return;
        if (!abierto && !modoPuerta && p.fase !== 'calle' && p.fase !== 'puerta' && !p.abrePuerta) return;
        tmp.set(r.position.x, r.position.y + (p.sentado ? 1.35 : 1.72), r.position.z).project(camera);
        if (tmp.z > 1) return;
        const x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
        if (x < -40 || y < -20 || x > w + 40 || y > h + 20) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'nom-bot';
        btn.dataset.bot = String(p.id);
        btn.style.left = x.toFixed(0) + 'px';
        btn.style.top = y.toFixed(0) + 'px';
        if (/^#[0-9a-fA-F]{3,8}$/.test(p.color || '')) btn.style.setProperty('--c', p.color);
        btn.textContent = corto(p.nombre);
        noms.append(btn);
      });
    }
  }

  function moverPuertas(poses, dt) {
    const k = 1 - Math.exp(-8 * dt);
    Object.keys(edif3).forEach(id => {
      const e = edif3[id];
      const abre = poses.some(p => p.edificio === id && p.abrePuerta);
      e.apertura += ((abre ? 1 : 0) - e.apertura) * k;
      e.gozneL.rotation.y = e.apertura * 1.35;
      e.gozneR.rotation.y = -e.apertura * 1.35;
      if (e.bancos) e.bancos.forEach(bn => { bn.visible = modoPuerta !== id; });
      const asc = poses.some(p => p.edificio === id && p.abreAscensor);
      e.ascAbre += ((asc ? 1 : 0) - e.ascAbre) * k;
      e.puertaAL.position.x = -0.26 - e.ascAbre * 0.38;
      e.puertaAR.position.x = 0.26 + e.ascAbre * 0.38;
      const dentro = poses.find(p => p.edificio === id && p.fase === 'ascensor');
      const metaY = dentro ? dentro.y : e.cabinaY;
      e.cabinaY += (metaY - e.cabinaY) * (1 - Math.exp(-4 * dt));
      e.cabina.position.y = e.cabinaY;
      e.grupo.visible = !abierto || abierto === id;
      const cortar = abierto === id;
      e.frente.visible = !cortar;
      if (e.laterales) e.laterales.visible = !cortar;
      e.tejado.visible = !cortar;
      if (e.interior && e.interior !== e.grupo) e.interior.visible = cortar;
      if (e.trasera) e.trasera.visible = !cortar;
      if (e.ventanasFondo) e.ventanasFondo.visible = !cortar;
      if (e.forro) e.forro.visible = !cortar;
      if (e.nucleo) e.nucleo.visible = !cortar;
      if (e.pisos && e.pisos.length) {
        let foco = 0;
        if (cortar) {
          const idx = focoPlanta != null ? focoPlanta : Nav.indiceDeAltura(e.lay.plantas, 0);
          foco = Nav.desdeSuelo(Math.max(0, Math.min(e.lay.plantas.length - 1, idx)), e.lay.plantas);
        }
        e.pisos.forEach(p => { p.visible = !cortar || p.userData.altura === foco; });
      }
      e.luzInt.distance = cortar ? 18 : 8;
    });
  }

  function situarRotulos() {
    const capa = document.getElementById('rotulos3d');
    if (!capa || !canvas) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    capa.querySelectorAll('.etiq').forEach(el => {
      if (abierto && el.dataset.edif !== abierto) { el.style.display = 'none'; return; }
      tmp.set(+el.dataset.x, +el.dataset.y, +el.dataset.z).project(camera);
      if (tmp.z > 1) { el.style.display = 'none'; return; }
      const x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
      const fuera = x < 8 || y < 8 || x > w - 8 || y > h - 8;
      el.style.display = (!el.classList.contains('on') && fuera) ? 'none' : '';
      el.style.left = x.toFixed(1) + 'px';
      el.style.top = y.toFixed(1) + 'px';
    });
    capa.querySelectorAll('.sueno').forEach(el => {
      if (abierto) { el.style.display = 'none'; return; }
      tmp.set(+el.dataset.x, +el.dataset.y, +el.dataset.z).project(camera);
      if (tmp.z > 1) { el.style.display = 'none'; return; }
      const x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
      const fuera = x < -20 || y < -20 || x > w + 20 || y > h + 20;
      el.style.display = fuera ? 'none' : '';
      el.style.left = x.toFixed(1) + 'px';
      el.style.top = y.toFixed(1) + 'px';
    });
  }

  function frame(t, luz) {
    if (!listo || !estado) return;
    if (document.hidden && !window.MC_KEEP_RENDER) return;
    const dt = Math.min(0.05, relojPrev ? (t - relojPrev) / 1000 : 0.016);
    relojPrev = t;
    const sim = Nav.simular({
      edificios: estado.edificios,
      nodos: estado.nodos,
      aristas: estado.aristas,
      layout,
      bots: estado.bots,
      loc: estado.loc,
      plantas: estado.plantas,
      puestos: estado.puestos,
      ahora: Date.now(),
    });
    const poses = aplicarCasas(sim.poses, t, luz, dt);
    moverRobots(poses, dt, t);
    moverPuertas(poses, dt);
    moverTrafico(dt);
    pintarSuenos(poses);
    window.__poses = poses;
    let casaPx = null, casaPy = null;
    if (casas.length && camera && canvas) {
      const muestra = casas[Math.min(3, casas.length - 1)];
      tmp.set(muestra.x, 2.2, muestra.z).project(camera);
      casaPx = (tmp.x * 0.5 + 0.5) * canvas.clientWidth;
      casaPy = (-tmp.y * 0.5 + 0.5) * canvas.clientHeight;
    }
    window.__barrio = {
      casas: casas.length,
      enCasa: poses.filter(p => p.casa != null).length,
      dormidos: poses.filter(p => p.dormido).length,
      sonando: poses.filter(p => p.sonando).length,
      acera: poses.filter(p => p.fase === 'acera').length,
      abierta: casaAbierta,
      px: casaPx,
      py: casaPy,
    };
    if (luz) aplicarLuz(luz, abierto);
    if (vistaV) aplicarVista(vistaV, abierto);
    situarRotulos();
    renderer.render(scene, camera);
  }

  function fachadasSegunClic() {
    casas.forEach((c, i) => { if (c.fachada) c.fachada.visible = !(casaAbierta === i && !abierto); });
  }
  function vista(V, edif) {
    abierto = edif || null;
    if (abierto) {
      modoPuerta = null;
      casaAbierta = null;
    }
    if (abierto == null) focoPlanta = null;
    fachadasSegunClic();
    aplicarVista(V, abierto);
  }
  /* Three warns if a decorative mesh has no bounding sphere. That is not a load failure. */
  function sinAvisosDeEsfera(fn) {
    const prev = console.error;
    console.error = function () {
      const t = arguments[0];
      if (typeof t === 'string' && t.indexOf('computeBoundingSphere') >= 0) return;
      prev.apply(console, arguments);
    };
    try { return fn(); }
    finally { console.error = prev; }
  }
  function casaBajoCursor(cx, cy) {
    if (!canvas || !camera) return null;
    const r = canvas.getBoundingClientRect();
    mouse.x = ((cx - r.left) / r.width) * 2 - 1;
    mouse.y = -((cy - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = sinAvisosDeEsfera(() => raycaster.intersectObjects(scene.children, true));
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o) {
        if (o.userData && typeof o.userData.casa === 'number') return o.userData.casa;
        o = o.parent;
      }
    }
    return null;
  }
  function abrirCasa(i) {
    if (typeof i !== 'number' || !casas[i]) return;
    casaAbierta = casaAbierta === i ? null : i;
    abierto = null;
    modoPuerta = null;
    fachadasSegunClic();
    if (vistaV) aplicarVista(vistaV, null);
  }
  function cerrarCasa() {
    if (casaAbierta == null) return;
    casaAbierta = null;
    fachadasSegunClic();
    if (vistaV) aplicarVista(vistaV, null);
  }

  function pick(cx, cy, pred) {
    if (!canvas || !camera) return null;
    const r = canvas.getBoundingClientRect();
    mouse.x = ((cx - r.left) / r.width) * 2 - 1;
    mouse.y = -((cy - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = sinAvisosDeEsfera(() => raycaster.intersectObjects(scene.children, true));
    for (let i = 0; i < hits.length; i++) {
      let o = hits[i].object;
      while (o) {
        const v = pred(o);
        if (v) return v;
        o = o.parent;
      }
    }
    return null;
  }

  window.Mundo = {
    asegurar, sincronizar, vista, frame,
    bajoCursor(cx, cy) { return pick(cx, cy, o => o.userData && o.userData.edif); },
    botBajoCursor(cx, cy) { return pick(cx, cy, o => o.userData && o.userData.bot); },
    casaBajoCursor, abrirCasa, cerrarCasa,
    mirarPuerta(id) {
      const b = porId[id];
      if (!b || !vistaV) return false;
      modoPuerta = id;
      abierto = null;
      focoPlanta = null;
      const e = edif3[id];
      if (e) {
        e.apertura = 1;
        e.gozneL.rotation.y = 1.35;
        e.gozneR.rotation.y = -1.35;
        if (e.bancos) e.bancos.forEach(bn => { bn.visible = false; });
      }
      aplicarVista(vistaV, null);
      camera.position.copy(querer);
      camera.lookAt(mira);
      return true;
    },
    encuadrar(id, V) {
      const b = porId[id];
      if (!b || !(V.cw > 0)) return;
      modoPuerta = null;
      const [px, py] = Nav.mundoAPixel(b.cx, b.cz);
      const k = Math.max(V.kmin || 0.3, Math.min(V.kmax || 3, (V.kmin || 0.45) * 1.35));
      V.k = k;
      V.tx = V.cw * 0.72 - px * k;
      V.ty = V.ch * 0.46 - py * k;
    },
    enfocarPlanta(i) { focoPlanta = i; if (vistaV) aplicarVista(vistaV, abierto); },
    puedeArrastrar() { return !!(ciudadDensa && window.LayoutExterior && !abierto && !modoPuerta && casaAbierta == null && !encuadreObra && !encuadreBarrio); },
    desplazar(x0, y0, x1, y1) {
      const a = sueloEn(x0, y0), b = sueloEn(x1, y1);
      if (!a || !b || !vistaV) return;
      panX += a.x - b.x; panZ += a.z - b.z;
      arrastrando = true;
      try { aplicarVista(vistaV, null); } finally { arrastrando = false; }
    },
    centrar() { panX = 0; panZ = 0; orbitYaw = 0; },
    orbitar(delta) {
      if (!vistaV) return;
      orbitYaw += Number(delta) || 0;
      arrastrando = true;
      try { aplicarVista(vistaV, null); } finally { arrastrando = false; }
    },
  };
})();
