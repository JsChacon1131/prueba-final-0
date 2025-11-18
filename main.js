import * as THREE from "three";
import { FBXLoader } from "three/addons/loaders/FBXLoader.js";
import { VRButton } from 'three/addons/webxr/VRButton.js';

// =============================================================
// ESCENA, CÁMARA, RENDER
// =============================================================
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
// Cámara elevada tipo vista aérea para RV
camera.position.set(0, 5, 8);
camera.rotation.x = 0;   // mira hacia abajo ~60°

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local');
document.body.appendChild(VRButton.createButton(renderer));

// HUD velocidad (puede estar en tu HTML)
const hudSpeed = document.getElementById("hud-speed");

// HUD de récord/puntaje en esquina (similar a GAME OVER pero pequeño)
const hudStats = document.createElement("div");
hudStats.style.position = "fixed";
hudStats.style.right = "20px";
hudStats.style.top = "20px";
hudStats.style.fontSize = "20px";
hudStats.style.fontWeight = "700";
hudStats.style.color = "#fff";
hudStats.style.textShadow = "0 0 10px black, 0 0 20px black";
hudStats.style.pointerEvents = "none";
document.body.appendChild(hudStats);

// GAME OVER overlay grande
const gameOverText = document.createElement("div");
gameOverText.style.position = "fixed";
gameOverText.style.left = "50%";
gameOverText.style.top = "50%";
gameOverText.style.transform = "translate(-50%, -50%)";
gameOverText.style.fontSize = "64px";
gameOverText.style.fontWeight = "900";
gameOverText.style.color = "#fff";
gameOverText.style.textShadow = "0 0 20px black, 0 0 40px red";
gameOverText.style.display = "none";
document.body.appendChild(gameOverText);

// =============================================================
// TÍTULO PRINCIPAL AL INICIAR / REINICIAR
// =============================================================
const gameTitle = document.createElement("div");
gameTitle.style.position = "fixed";
gameTitle.style.left = "50%";
gameTitle.style.top = "32%";
gameTitle.style.transform = "translate(-50%, -50%) scale(1)";
gameTitle.style.fontSize = "80px";
gameTitle.style.fontWeight = "900";
gameTitle.style.letterSpacing = "4px";
gameTitle.style.color = "#ffffff";
gameTitle.style.textAlign = "center";
gameTitle.style.pointerEvents = "none";
gameTitle.style.opacity = "1";
gameTitle.style.transition = "opacity 1.5s ease-out, transform 1.5s ease-out";
gameTitle.style.textShadow =
  "0 0 20px #00aaff, 0 0 40px #00aaff, 0 0 80px #0088ff, 0 0 140px #0066ff";
gameTitle.innerHTML = `
  <span style="display:block; font-size:88px; font-style:italic;">
    RAPI2 Y FURIOSO
  </span>
  <span style="font-size:42px; font-style:italic;">
    RETO VILLAVO
  </span>
`;
document.body.appendChild(gameTitle);

function showGameTitle() {
  // lo mostramos de nuevo full
  gameTitle.style.display = "block";
  gameTitle.style.opacity = "1";
  gameTitle.style.transform = "translate(-50%, -50%) scale(1)";

  // después de 3s empieza a desvanecerse lento
  setTimeout(() => {
    gameTitle.style.opacity = "0";
    gameTitle.style.transform = "translate(-50%, -50%) scale(1.15)";
  }, 3000);
}

// =============================================================
// SKYBOX (REEMPLAZO COMPLETO DEL CIELO)
// =============================================================
const loaderCube = new THREE.CubeTextureLoader();
const skyboxTexture = loaderCube.load([
  "skybox/px.png",
  "skybox/nx.png",
  "skybox/py.png",
  "skybox/ny.png",
  "skybox/pz.png",
  "skybox/nz.png"
]);
scene.background = skyboxTexture;

// =============================================================
// LUCES
// =============================================================
scene.add(new THREE.AmbientLight(0xffffff, 0.6));

const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(-30, 60, 20);
sun.castShadow = true;
scene.add(sun);

// =============================================================
// LUZ EXTRA SUPER INTENSA PARA VR + NIEBLA SUAVE
// =============================================================
const vrLight = new THREE.DirectionalLight(0xffffff, 3.5);
vrLight.position.set(0, 200, -200);
vrLight.castShadow = false;
scene.add(vrLight);

// Niebla suave para profundidad (ayuda en RV)
scene.fog = new THREE.Fog(0x87cefa, 50, 600);

// =============================================================
// CARRETERA INFINITA (ANILLO VR-FRIENDLY)
// =============================================================
const ROAD_WIDTH = 8;
const SEGMENT_LENGTH = 4;
const NUM_SEGMENTS = 200; // largo para VR

const roadGroup = new THREE.Group();
scene.add(roadGroup);

const roadMat1 = new THREE.MeshStandardMaterial({ color: 0x303030 });
const roadMat2 = new THREE.MeshStandardMaterial({ color: 0x353535 });

// Carretera centrada en -L/2…+L/2
function createRoad() {
  const geo = new THREE.PlaneGeometry(ROAD_WIDTH, SEGMENT_LENGTH);
  const half = NUM_SEGMENTS / 2;

  for (let i = -half; i < half; i++) {
    const mat = i % 2 === 0 ? roadMat1 : roadMat2;
    const seg = new THREE.Mesh(geo, mat);
    seg.rotation.x = -Math.PI / 2;
    seg.position.z = i * SEGMENT_LENGTH;
    roadGroup.add(seg);
  }
}
createRoad();

// Líneas blancas
const linesGroup = new THREE.Group();
scene.add(linesGroup);

function createLaneLines() {
  const lineGeo = new THREE.PlaneGeometry(0.4, 1.7);
  const lineMat = new THREE.MeshBasicMaterial({ color: "#fff" });

  const half = NUM_SEGMENTS / 2;
  for (let i = -half; i < half; i++) {
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.y = 0.01;
    line.position.z = i * SEGMENT_LENGTH;
    linesGroup.add(line);
  }
}
createLaneLines();

// Suelo exterior con textura
const textureLoader = new THREE.TextureLoader();
const grassTexture = textureLoader.load("tex/pas.jpg");
grassTexture.wrapS = THREE.RepeatWrapping;
grassTexture.wrapT = THREE.RepeatWrapping;
grassTexture.repeat.set(30, 60);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 800),
  new THREE.MeshStandardMaterial({ map: grassTexture })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.06;
scene.add(ground);

// =============================================================
// PALMERAS (con FBX, delante y detrás, se mueven con la carretera)
// =============================================================
let palmModel = null;
const palmsGroup = new THREE.Group();
scene.add(palmsGroup);

function createPalm(x, z) {
  let palm = palmModel
    ? palmModel.clone()
    : new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.2, 3),
        new THREE.MeshStandardMaterial({ color: 0x8b5a2b })
      );
  palm.position.set(x, -0.2, z);
  palmsGroup.add(palm);
}

function populatePalms() {
  palmsGroup.clear();
  const spacing = 10;

  const totalLen = NUM_SEGMENTS * SEGMENT_LENGTH;
  const half = totalLen / 2;

  for (let z = -half; z <= half; z += spacing) {
    const jitter = (Math.random() - 0.5) * 3;
    createPalm(-ROAD_WIDTH / 2 - 1, z + jitter);
    createPalm(ROAD_WIDTH / 2 + 1, z + jitter);
  }
}
populatePalms();

const palmLoader = new FBXLoader();
palmLoader.load("fbx/palm.fbx", (fbx) => {
  fbx.scale.set(0.02, 0.02, 0.02);
  palmModel = fbx;
  populatePalms();
});

// =============================================================
// COCHE DEL JUGADOR
// =============================================================
const player = new THREE.Group();
player.position.set(0, 0.4, 2);
scene.add(player);

const hitbox = new THREE.Mesh(
  new THREE.BoxGeometry(1, 0.5, 2),
  new THREE.MeshBasicMaterial({ visible: false })
);
player.add(hitbox);

const carLoader = new FBXLoader();
carLoader.load("fbx/car.fbx", (fbx) => {
  fbx.scale.set(0.6, 0.6, 0.6);
  fbx.position.set(-7, -0.7, -5);
  player.add(fbx);
});

// =============================================================
// ENEMIGOS
// =============================================================
const enemies = [];
let spawnTimer = 1;

function spawnEnemy() {
  const e = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.6, 2),
    new THREE.MeshStandardMaterial({ color: Math.random() * 0xffffff })
  );
  const lane = Math.floor(Math.random() * 3) - 1;
  e.position.set(lane * 2, 0.4, -220);
  enemies.push({ mesh: e, speed: 22 + Math.random() * 12 });
  scene.add(e);
}

// =============================================================
// CONTROL CON MOUSE
// =============================================================
let mouseXNorm = 0;
window.addEventListener("mousemove", (e) => {
  mouseXNorm = (e.clientX / window.innerWidth - 0.5) * 2;
});

// =============================================================
// MÚSICA (LOOP SYNTHWAVE)
// =============================================================
const music = new Audio("mus/tok.mp3");
music.loop = true;
music.volume = 0.4;

let musicStarted = false;

function startMusicOnce() {
  if (!musicStarted) {
    music.play().catch(() => {});
    musicStarted = true;
  }
}

window.addEventListener("click", startMusicOnce);
window.addEventListener("keydown", startMusicOnce);

// =============================================================
// VELOCIDAD + TIEMPO DE PARTIDA / RÉCORD
// =============================================================
const clock = new THREE.Clock();
let currentSpeed = 0;
const MAX_SPEED = 54;
const ACCEL = 2;

let gameOver = false;

// tiempo de partida (segundos) y récord (máximo tiempo sobrevivido)
let runTime = 0;
let bestTime = 0;

// =============================================================
// UPDATE LOOPS
// =============================================================
function updatePlayer(dt) {
  const targetX = mouseXNorm * 3;
  player.position.x += (targetX - player.position.x) * 10 * dt;
  camera.position.x = player.position.x * 0.4;
}

function updateRoad(dt) {
  const move = currentSpeed * dt;
  const totalLen = NUM_SEGMENTS * SEGMENT_LENGTH;
  const half = totalLen / 2;

  // carretera
  roadGroup.children.forEach((seg) => {
    seg.position.z += move;
    if (seg.position.z > half) seg.position.z -= totalLen;
    if (seg.position.z < -half) seg.position.z += totalLen;
  });

  // líneas
  linesGroup.children.forEach((line) => {
    line.position.z += move;
    if (line.position.z > half) line.position.z -= totalLen;
    if (line.position.z < -half) line.position.z += totalLen;
  });

  // palmeras
  palmsGroup.children.forEach((palm) => {
    palm.position.z += move;
    if (palm.position.z > half) palm.position.z -= totalLen;
    if (palm.position.z < -half) palm.position.z += totalLen;
  });
}

function updateEnemies(dt) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    e.mesh.position.z += e.speed * dt;

    if (e.mesh.position.z > 20) {
      scene.remove(e.mesh);
      enemies.splice(i, 1);
      continue;
    }

    if (
      !gameOver &&
      Math.abs(e.mesh.position.x - player.position.x) < 1 &&
      Math.abs(e.mesh.position.z - player.position.z) < 2
    ) {
      // === GAME OVER: calcular tiempo y récord ===
      gameOver = true;

      const tiempoActual = runTime; // en segundos
      let nuevoRecord = false;

      if (tiempoActual > bestTime) {
        bestTime = tiempoActual;
        nuevoRecord = true;
      }

      const tiempoTexto = tiempoActual.toFixed(2);
      const recordTexto = bestTime.toFixed(2);

      const recordLine = nuevoRecord
        ? `<span style="color:#0f0">🎉 ¡Nuevo récord!</span><br>Récord: ${recordTexto} s`
        : `Récord: ${recordTexto} s`;

      gameOverText.innerHTML = `
        GAME OVER<br>
        <span style="font-size:26px">Tiempo: ${tiempoTexto} s</span><br>
        <span style="font-size:22px">${recordLine}</span><br><br>
        <span style="font-size:20px">Presiona R para reiniciar</span>
      `;
      gameOverText.style.display = "block";
    }
  }
}

// =============================================================
// RESET
// =============================================================
function resetGame() {
  enemies.forEach((e) => scene.remove(e.mesh));
  enemies.length = 0;
  currentSpeed = 0;
  runTime = 0; // reiniciamos el tiempo de partida
  gameOver = false;
  gameOverText.style.display = "none";
  player.position.set(0, 0.4, 2);

  // mostrar el título del juego y que se desvanezca después
  showGameTitle();
}
window.addEventListener("keydown", (e) => {
  if (e.code === "KeyR") resetGame();
});

// =============================================================
// ANIMATE LOOP
// =============================================================
function animate() {
  // En modo XR, three.js intercepta esto y lo usa para VR también
  renderer.setAnimationLoop(() => {
    const dt = clock.getDelta();

    if (!gameOver) {
      // acumulamos tiempo de partida
      runTime += dt;

      if (currentSpeed < MAX_SPEED) currentSpeed += ACCEL * dt;

      updateRoad(dt);
      updatePlayer(dt);
      updateEnemies(dt);

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnEnemy();
        spawnTimer = 0.8;
      }

      // ===== Datos para HUD =====
      const vel = Math.round(currentSpeed * 12);       // km/h arcade
      const tiempoTexto = runTime.toFixed(2) + " s";
      const recordTexto = bestTime > 0 ? bestTime.toFixed(2) + " s" : "--";

      let porcentajeTexto = "--";
      if (bestTime > 0) {
        const pct = Math.min(100, (runTime / bestTime) * 100);
        porcentajeTexto = pct.toFixed(0) + " %";
      }

      // Velocidad: en el HUD original
      if (hudSpeed) {
        hudSpeed.textContent = `Vel: ${vel} km/h`;
      }

      // Record + puntaje (tiempo / progreso) en la esquina, estilo letras
      hudStats.innerHTML = `
        Tiempo: ${tiempoTexto}<br>
        Récord: ${recordTexto}<br>
        Progreso: ${porcentajeTexto}
      `;
    }

    renderer.render(scene, camera);
  });
}

resetGame();
animate();
