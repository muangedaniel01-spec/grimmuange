import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const scene = new THREE.Scene();
scene.fog = new THREE.Fog("#1b1840", 40, 120);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 500);
camera.position.set(18, 18, 24);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.autoRotate = true;
controls.autoRotateSpeed = 0.6;

const sun = new THREE.DirectionalLight("#ffffff", 2);
sun.position.set(10, 20, 5);
scene.add(sun, new THREE.AmbientLight("#8f86ff", 1));
const city = new THREE.Group();
scene.add(city);

function build(files) {
  city.clear();
  const side = Math.ceil(Math.sqrt(files.length));
  files.forEach((file, i) => {
    const height = 0.5 + Math.log2(1 + file.size / 200);
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(1, height, 1),
      new THREE.MeshStandardMaterial({
        color: file.recent ? "#ffb454" : "#6c63d9",
        emissive: file.recent ? "#ff8a00" : "#000000"
      })
    );
    block.position.set((i % side - side / 2) * 1.5, height / 2, (Math.floor(i / side) - side / 2) * 1.5);
    block.userData = file;
    city.add(block);
  });
}

async function load() {
  const info = document.querySelector("#info");
  info.textContent = "Building...";
  const res = await fetch(`/api/city/${document.querySelector("#repo").value.trim()}`);
  const data = await res.json().catch(() => ({ error: "Use the form owner/repo." }));
  if (!res.ok) return info.textContent = data.error || "Use the form owner/repo.";
  build(data);
  info.textContent = `${data.length} files. Amber means recently changed.`;
}

document.querySelector("#search").addEventListener("submit", e => { e.preventDefault(); load(); });

renderer.setAnimationLoop(time => {
  city.children.forEach(b => {
    if (b.userData.recent) b.material.emissiveIntensity = 0.5 + Math.sin(time / 400) * 0.3;
  });
  controls.update();
  renderer.render(scene, camera);
});

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

scene.add(new THREE.GridHelper(60, 40, "#4b45a8", "#2d2970"));

const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2();

renderer.domElement.addEventListener("pointermove", e => {
  mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(city.children)[0];
  controls.autoRotate = !hit;
  if (hit) {
    const { path, size } = hit.object.userData;
    document.querySelector("#info").textContent = `${path} (${(size / 1024).toFixed(1)} KB)`;
  }
});