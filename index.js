import * as THREE from "three";
import Stats from "stats.js";
import { OrbitControls } from "three/examples/jsm/Addons.js";
import addApex, { addRing, connectRings, connectRingToApex } from "./utils";

//#region ------------------Init------------------
const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: true });
const cam = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
var worldAxes = new THREE.AxesHelper(7);
const stats = new Stats();
const controls = new OrbitControls(cam, renderer.domElement);

cam.position.set(0, 2.5, 5);
cam.lookAt(0, 0, 0);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMappingExposure = 2.3;
renderer.gammaFactor = 0;
renderer.outputEncoding = THREE.sRGBEncoding;

let dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(0, 5, 5);
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 100;
dirLight.shadow.camera.left = -10;
dirLight.shadow.camera.right = 10;
dirLight.shadow.camera.top = 10;
dirLight.shadow.camera.bottom = -10;
dirLight.castShadow = true;

let dirl2 = new THREE.DirectionalLight(0xffffff, 0.5);
dirl2.position.set(0, 5, -5);
dirl2.shadow.mapSize.width = 1024;
dirl2.shadow.mapSize.height = 1024;
dirl2.shadow.camera.near = 0.5;
dirl2.shadow.camera.far = 100;
dirl2.shadow.camera.left = -10;
dirl2.shadow.camera.right = 10;
dirl2.shadow.camera.top = 10;
dirl2.shadow.camera.bottom = -10;
dirl2.castShadow = true;

scene.add(worldAxes, dirLight, dirl2);

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.render(scene, cam);
document.body.appendChild(renderer.domElement);

window.addEventListener("resize", () =>
{
    cam.aspect = window.innerWidth / window.innerHeight;
    cam.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

stats.showPanel(0);
document.body.appendChild(stats.dom);
//#endregion

export function createModel(params = {}) {
    const p =
    {
        height: params.height ?? 1.8,
        shoulderWidth: params.shoulderWidth ?? 0.45,
        chestWidth: params.chestWidth ?? 0.4,
        waistWidth: params.waistWidth ?? 0.32,
        headSize: params.headSize ?? 0.22,
        segments: params.segments ?? 8
    };

    const verts = [];
    const indices = [];
    const rings = [];

    // Head (Upper)
    const headRing = addRing(verts, p.height + 0.24, 0.12, 0.12, p.segments);
    rings.push(headRing);
    connectRingToApex(indices, headRing, addApex(verts, p.height + 0.28));

    // Head (Lower)
    rings.push(addRing(verts, p.height + 0.03, p.headSize - 0.03, p.headSize, p.segments));

    // Neck
    rings.push(addRing(verts, p.height - 0.15, 0.12, 0.12, p.segments));

    // Shoulders
    rings.push(addRing(verts, p.height - 0.3, p.shoulderWidth, 0.25, p.segments));

    // Left arm
    // rings.push(addRing(verts, p.height - 0.6, p.chestWidth, 0.23, p.segments));

    // Chest
    rings.push(addRing(verts, p.height - 0.6, p.chestWidth, 0.23, p.segments));

    // Waist
    // rings.push(addRing(verts, p.height - 0.9, p.waistWidth, 0.22, p.segments));

    // Connect all rings
    for (let i = 0; i < rings.length - 1; i++) {
        connectRings(indices, rings[i], rings[i + 1]);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    return new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
            color: 0xdddddd,
            flatShading: true,
        })
    );
}

let _model = createModel({ height: 1.9, bodyWidth: 0.5, chestWidth: 0.4, waistWidth: 0.32, headSize: 0.22, segments: 8 });
scene.add(_model);

//#region --------------Update Loop---------------
function updateLoop(timeStamp)
{
    requestAnimationFrame(updateLoop);

    stats.begin();
    renderer.render(scene, cam);
    stats.end();
}

requestAnimationFrame(updateLoop);
//#endregion