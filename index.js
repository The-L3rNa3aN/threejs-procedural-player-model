import * as THREE from "three";
import Stats from "stats.js";
import { OrbitControls } from "three/examples/jsm/Addons.js";
import { addApex, addRing, capRing, closeArcToRing, connectRings, connectRingToApex, extrudeFootFromBase, extrudeLeg, findOppositeEdgeByAxis, morphAnkleToFootBase, offsetRingOutward, splitRingIntoArcs } from "./utils";

//#region ------------------Init------------------
const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: true });
const cam = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
var worldAxes = new THREE.AxesHelper(7);
const stats = new Stats();
const controls = new OrbitControls(cam, renderer.domElement);

cam.position.set(0, 2, 3);
cam.lookAt(0, 0, 0);

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMappingExposure = 2.3;
renderer.gammaFactor = 0;
renderer.outputEncoding = THREE.sRGBEncoding;

const headLight = new THREE.DirectionalLight(0xffffff, 1);
headLight.position.set(0, 0, 2);
cam.add(headLight, headLight.target);

scene.add(worldAxes, cam);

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
        shoulderWidth: params.shoulderWidth ?? 0.24,
        chestWidth: params.chestWidth ?? 0.4,
        waistWidth: params.waistWidth ?? 0.32,
        headSize: params.headSize ?? 0.22,
        segments: params.segments ?? 8
    };

    const verts = [];
    const indices = [];
    const rings = [];

    // Forehead
    const headRing = addRing(verts, p.height + 0.24, p.headSize - 0.09, p.headSize - 0.09, p.segments);
    rings.push(headRing);
    connectRingToApex(indices, headRing, addApex(verts, p.height + 0.28));

    // Upper face
    rings.push(addRing(verts, p.height + 0.1, p.headSize - 0.05, p.headSize - 0.02, p.segments));

    // Lower face
    rings.push(addRing(verts, p.height - 0.05, p.headSize - 0.115, p.headSize - 0.08, p.segments));

    // Chin to neck / jawline?
    rings.push(addRing(verts, p.height - 0.065, p.headSize - 0.165, p.headSize - 0.165, p.segments));

    // Neck
    rings.push(addRing(verts, p.height - 0.115, p.headSize - 0.165, p.headSize - 0.165, p.segments));

    // Collarbone
    rings.push(addRing(verts, p.height - 0.135, p.shoulderWidth, p.chestWidth - 0.265, p.segments));

    //Upper torso (chest).
    rings.push(addRing(verts, p.height - 0.31, p.chestWidth - 0.125, p.chestWidth - 0.2, p.segments));
    
    //Middle torso (lower chest, stomach).
    rings.push(addRing(verts, p.height - 0.525, p.chestWidth - 0.175, p.chestWidth - 0.225, p.segments));

    //Pelvis
    const pelvis = addRing(verts, p.height - 0.8, p.chestWidth - 0.15, p.chestWidth - 0.225, p.segments);
    rings.push(pelvis);
    const[l, r] = findOppositeEdgeByAxis(verts, pelvis, "z");

    //Legs
    const [arcL, arcR] = splitRingIntoArcs(pelvis, l, r);
    let _legL = closeArcToRing(verts, arcL);
    let _legR = closeArcToRing(verts, arcR);

    offsetRingOutward(verts, _legL, 0);
    offsetRingOutward(verts, _legR, 0);

    connectRings(indices, arcL, _legL);
    connectRings(indices, arcR, _legR);

    // Extrude with outward spread
    let _ankleL = extrudeLeg(verts, indices, _legL, { dir: -1, tThigh: 0.12, tKnee: 0.1, tCalf: 0.09 });
    let _ankleR = extrudeLeg(verts, indices, _legR, { dir: 1, tThigh: 0.12, tKnee: 0.1, tCalf: 0.09 });

    morphAnkleToFootBase(verts, _ankleL);
    morphAnkleToFootBase(verts, _ankleR);

    let _toeL = extrudeFootFromBase(verts, indices, _ankleL);
    capRing(indices, _toeL, true);

    let _toeR = extrudeFootFromBase(verts, indices, _ankleR);
    capRing(indices, _toeR, true);

    // Connect all rings
    for (let i = 0; i < rings.length - 1; i++) {
        connectRings(indices, rings[i], rings[i + 1]);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xdddddd, flatShading: true }));
}

let _model = createModel({ height: 1.9 });
// _model.material.wireframe = true;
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