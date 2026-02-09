import * as THREE from 'three';

// --- SETUP ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x333333);
// Fog for atmosphere
scene.fog = new THREE.FogExp2(0x333333, 0.02);

// Isometric Camera
const aspect = window.innerWidth / window.innerHeight;
const d = 20;
const camera = new THREE.OrthographicCamera(-d * aspect, d * aspect, d, -d, 1, 1000);
camera.position.set(20, 20, 20);
camera.lookAt(scene.position);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0x404040);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(10, 20, 10);
dirLight.castShadow = true;
scene.add(dirLight);

// --- GAME OBJECTS ---
// Ground
const groundGeo = new THREE.PlaneGeometry(100, 100);
const groundMat = new THREE.MeshStandardMaterial({ color: 0x1a472a });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Player
const playerGeo = new THREE.BoxGeometry(1, 2, 1);
const playerMat = new THREE.MeshStandardMaterial({ color: 0x3498db });
const player = new THREE.Mesh(playerGeo, playerMat);
player.position.y = 1;
player.castShadow = true;
scene.add(player);

// Zombies
const zombies = [];
const zombieGeo = new THREE.BoxGeometry(1, 2, 1);
const zombieMat = new THREE.MeshStandardMaterial({ color: 0xe74c3c });

function spawnZombie() {
    const z = new THREE.Mesh(zombieGeo, zombieMat);
    // Random position around
    const angle = Math.random() * Math.PI * 2;
    const dist = 15 + Math.random() * 10;
    z.position.x = player.position.x + Math.cos(angle) * dist;
    z.position.z = player.position.z + Math.sin(angle) * dist;
    z.position.y = 1;
    z.castShadow = true;
    z.userData = { hp: 2 };
    scene.add(z);
    zombies.push(z);
}

// Bullets
const bullets = [];
const bulletGeo = new THREE.SphereGeometry(0.2);
const bulletMat = new THREE.MeshBasicMaterial({ color: 0xffff00 });

// --- INPUT ---
const keys = { w: false, a: false, s: false, d: false };
const mouse = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = true;
});
window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = false;
});
window.addEventListener('mousemove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
});
window.addEventListener('click', () => {
    shoot();
});

// --- LOGIC ---
let score = 0;
let playerHp = 100;
const speed = 0.15;
const zombieSpeed = 0.05;
const bulletSpeed = 0.5;

function shoot() {
    const bullet = new THREE.Mesh(bulletGeo, bulletMat);
    bullet.position.copy(player.position);
    bullet.position.y = 1.5;
    
    // Calculate direction to mouse cursor in world space
    raycaster.setFromCamera(mouse, camera);
    const target = new THREE.Vector3();
    raycaster.ray.intersectPlane(plane, target);
    
    const dir = new THREE.Vector3().subVectors(target, player.position).normalize();
    bullet.userData = { dir: dir, life: 60 };
    scene.add(bullet);
    bullets.push(bullet);
}

function update() {
    if (playerHp <= 0) {
        document.getElementById('ui').innerHTML = `<h1>GAME OVER</h1><p>Score: ${score}</p>`;
        return;
    }

    // Player Move
    if (keys.w) player.position.z -= speed;
    if (keys.s) player.position.z += speed;
    if (keys.a) player.position.x -= speed;
    if (keys.d) player.position.x += speed;

    // Camera Follow
    camera.position.x = player.position.x + 20;
    camera.position.z = player.position.z + 20;
    
    // Spawner
    if (Math.random() < 0.02) spawnZombie();

    // Zombies
    for (let i = zombies.length - 1; i >= 0; i--) {
        const z = zombies[i];
        const dir = new THREE.Vector3().subVectors(player.position, z.position).normalize();
        z.position.add(dir.multiplyScalar(zombieSpeed));
        z.lookAt(player.position);

        // Collision with player
        if (z.position.distanceTo(player.position) < 1.2) {
            playerHp -= 1;
            document.getElementById('hp').innerText = playerHp;
        }
    }

    // Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.position.add(b.userData.dir.clone().multiplyScalar(bulletSpeed));
        b.userData.life--;

        // Collision Zombie
        let hit = false;
        for (let j = zombies.length - 1; j >= 0; j--) {
            if (b.position.distanceTo(zombies[j].position) < 1) {
                scene.remove(zombies[j]);
                zombies.splice(j, 1);
                hit = true;
                score += 10;
                document.getElementById('score').innerText = score;
                break;
            }
        }

        if (b.userData.life <= 0 || hit) {
            scene.remove(b);
            bullets.splice(i, 1);
        }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(update);
}

update();

// Resize
window.addEventListener('resize', () => {
    const aspect = window.innerWidth / window.innerHeight;
    camera.left = -d * aspect;
    camera.right = d * aspect;
    camera.top = d;
    camera.bottom = -d;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
