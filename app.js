const view = document.getElementById("view");
const vctx = view.getContext("2d");
const mapCanvas = document.getElementById("map");
const mctx = mapCanvas.getContext("2d");
const fpsEl = document.getElementById("fps");
const posEl = document.getElementById("pos");
const headingEl = document.getElementById("heading");

const world = [
  [1,1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,0,1,0,0,0,1],
  [1,0,1,1,0,1,0,1,0,1,0,1],
  [1,0,1,0,0,1,0,0,0,1,0,1],
  [1,0,1,0,1,1,1,1,0,1,0,1],
  [1,0,0,0,0,0,0,1,0,0,0,1],
  [1,1,1,1,1,0,0,1,1,1,0,1],
  [1,0,0,0,1,0,0,0,0,1,0,1],
  [1,0,1,0,1,1,1,1,0,1,0,1],
  [1,0,1,0,0,0,0,1,0,0,0,1],
  [1,0,0,0,1,0,0,0,0,1,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1]
];

const tile = 1;
const fov = Math.PI / 3;
const rays = 280;

const player = { x: 2.2, y: 2.2, angle: 0.3, speed: 0.055, rot: 0.04 };
const keys = new Set();

let last = performance.now();
let fps = 0;

function wallAt(x, y) {
  const gx = Math.floor(x);
  const gy = Math.floor(y);
  return world[gy]?.[gx] === 1;
}

function castRay(angle) {
  let dist = 0;
  const step = 0.01;

  while (dist < 20) {
    const x = player.x + Math.cos(angle) * dist;
    const y = player.y + Math.sin(angle) * dist;
    if (wallAt(x, y)) return { dist, x, y };
    dist += step;
  }

  return { dist: 20, x: player.x, y: player.y };
}

function update() {
  if (keys.has("a")) player.angle -= player.rot;
  if (keys.has("d")) player.angle += player.rot;

  let nx = player.x;
  let ny = player.y;

  if (keys.has("w")) {
    nx += Math.cos(player.angle) * player.speed;
    ny += Math.sin(player.angle) * player.speed;
  }
  if (keys.has("s")) {
    nx -= Math.cos(player.angle) * player.speed;
    ny -= Math.sin(player.angle) * player.speed;
  }

  if (!wallAt(nx, player.y)) player.x = nx;
  if (!wallAt(player.x, ny)) player.y = ny;
}

function draw3D() {
  vctx.clearRect(0, 0, view.width, view.height);

  const sky = vctx.createLinearGradient(0, 0, 0, view.height / 2);
  sky.addColorStop(0, "#2e3c60");
  sky.addColorStop(1, "#1f2b44");
  vctx.fillStyle = sky;
  vctx.fillRect(0, 0, view.width, view.height / 2);

  const floor = vctx.createLinearGradient(0, view.height / 2, 0, view.height);
  floor.addColorStop(0, "#232c3a");
  floor.addColorStop(1, "#12161f");
  vctx.fillStyle = floor;
  vctx.fillRect(0, view.height / 2, view.width, view.height / 2);

  for (let i = 0; i < rays; i += 1) {
    const rayAngle = player.angle - fov / 2 + (i / rays) * fov;
    const hit = castRay(rayAngle);

    const corrected = hit.dist * Math.cos(rayAngle - player.angle);
    const wallH = Math.min(view.height, view.height / Math.max(corrected, 0.001));
    const x = (i / rays) * view.width;
    const shade = Math.max(15, 255 - corrected * 30);

    vctx.fillStyle = `rgb(${shade},${shade * 0.95},${shade * 0.85})`;
    vctx.fillRect(x, (view.height - wallH) / 2, view.width / rays + 1, wallH);
  }
}

function drawMap() {
  mctx.clearRect(0, 0, mapCanvas.width, mapCanvas.height);
  mctx.fillStyle = "#0f141d";
  mctx.fillRect(0, 0, mapCanvas.width, mapCanvas.height);

  const scale = mapCanvas.width / world[0].length;

  for (let y = 0; y < world.length; y += 1) {
    for (let x = 0; x < world[y].length; x += 1) {
      mctx.fillStyle = world[y][x] ? "#3a4a63" : "#17202e";
      mctx.fillRect(x * scale, y * scale, scale - 1, scale - 1);
    }
  }

  mctx.fillStyle = "#ffcf7f";
  mctx.beginPath();
  mctx.arc(player.x * scale, player.y * scale, 5, 0, Math.PI * 2);
  mctx.fill();

  mctx.strokeStyle = "#ffdca3";
  mctx.beginPath();
  mctx.moveTo(player.x * scale, player.y * scale);
  mctx.lineTo(
    (player.x + Math.cos(player.angle) * 1.2) * scale,
    (player.y + Math.sin(player.angle) * 1.2) * scale
  );
  mctx.stroke();
}

function loop(now) {
  const dt = now - last;
  last = now;
  fps = 1000 / Math.max(dt, 1);

  update();
  draw3D();
  drawMap();

  fpsEl.textContent = fps.toFixed(0);
  posEl.textContent = `${player.x.toFixed(2)}, ${player.y.toFixed(2)}`;
  headingEl.textContent = `${(player.angle % (Math.PI * 2)).toFixed(2)} rad`;

  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (e) => keys.add(e.key.toLowerCase()));
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

requestAnimationFrame(loop);
