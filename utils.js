import * as THREE from "three";

export function addApex(verts, y)
{
    const index = verts.length / 3;
    verts.push(0, y, 0);
    return index;
}

export function addRing(verts, y, rx, rz, segments)
{
    const ring = [];
    for (let i = 0; i < segments; i++)
    {
        const a = (i / segments) * Math.PI * 2;
        ring.push(verts.length / 3);
        verts.push(Math.cos(a) * rx, y, Math.sin(a) * rz);
    }
    return ring;
}

export function connectRingToApex(indices, ring, apexIndex)
{
    const len = ring.length;
    for(let i = 0; i < len; i++)
    {
        const a = ring[i];
        const b = ring[(i + 1) % len];
        indices.push(b, a, apexIndex);
    }
}

export function connectRings(indices, r1, r2)
{
    const len = r1.length;
    for (let i = 0; i < len; i++)
    {
        const a = r1[i];
        const b = r1[(i + 1) % len];
        const c = r2[(i + 1) % len];
        const d = r2[i];

        indices.push(a, b, d);
        indices.push(b, c, d);
    }
}

export function findOppositeEdgeByAxis(verts, ring, axis = "x")
{
    const len = ring.length;
    const half = len / 2;
    let bestIndex = 0;
    let bestValue = -Infinity;

    for (let i = 0; i < len; i++)
    {
        const vi = ring[i] * 3;
        const value = axis === "x" ? verts[vi] : verts[vi + 2];

        if (value > bestValue)
        {
            bestValue = value;
            bestIndex = i;
        }
    }

    return [ring[bestIndex], ring[(bestIndex + half) % len]];
}

export function splitRingIntoArcs(ring, a, b)
{
    const ia = ring.indexOf(a);
    const ib = ring.indexOf(b);
    const len = ring.length;

    const arc1 = [];
    let i = ia;
    while (true)
    {
        arc1.push(ring[i]);
        if (i === ib) break;
        i = (i + 1) % len;
    }

    const arc2 = [];
    i = ib;
    while (true)
    {
        arc2.push(ring[i]);
        if (i === ia) break;
        i = (i + 1) % len;
    }

    return [arc1, arc2];
}

function computeRingCenter(verts, ring)
{
    let x = 0, y = 0, z = 0;

    for (const v of ring)
    {
        const i = v * 3;
        x += verts[i];
        y += verts[i + 1];
        z += verts[i + 2];
    }

    const n = ring.length;
    return { x: x / n, y: y / n, z: z / n };
}

export function extrudeLeg(verts, indices, ring, { steps = 8, stepHeight = -0.14, tThigh = 1, tKnee = 0.55, tCalf = 0.7, spread = 0.02, dir = 1 })
{
    let prev = ring;

    for (let s = 0; s < steps; s++)
    {
        const center = computeRingCenter(verts, prev);
        // const dir = Math.sign(center.x || 1);
        const next = [];

        let r;
        if (s < 3)
            r = tThigh;
        else if (s === 3)
            r = tKnee;
        else
            r = tCalf;

        for (const vi of prev)
        {
            const i = vi * 3;
            let dx = verts[i] - center.x;
            let dz = verts[i + 2] - center.z;
            let len = Math.hypot(dx, dz) || 1;
            let nx = dx / len;
            let nz = dz / len;
            const x = center.x + nx * r + dir * spread;
            const y = verts[i + 1] + stepHeight;
            const z = center.z + nz * r;

            next.push(verts.length / 3);
            verts.push(x, y, z);
        }

        connectRings(indices, prev, next);
        prev = next;
    }

    return prev;
}

export function offsetRingOutward(verts, ring, amount)
{
    const center = computeRingCenter(verts, ring);
    const dir = Math.sign(center.x || 1);

    for (const v of ring)
    {
        verts[v * 3] += dir * amount;
    }
}

export function closeArcToRing(verts, arc)
{
    const ring = [];

    for (const v of arc)
    {
        const i = v * 3;
        ring.push(verts.length / 3);
        verts.push(
            verts[i],
            verts[i + 1],
            verts[i + 2]
        );
    }

    return ring;
}

export function morphAnkleToFootBase(
    verts,
    ring,
    {
        soleDrop = 0.06,
        instepLift = 0.04,
        widthScale = 1.25
    } = {}
) {
    const center = computeRingCenter(verts, ring);

    for (const v of ring) {
        const i = v * 3;

        const dx = verts[i] - center.x;
        const dz = verts[i + 2] - center.z;

        const angle = Math.atan2(dz, dx);

        // widen foot sideways (X only)
        verts[i] = center.x + dx * widthScale;

        // bottom of foot (sin < 0) → sole
        if (Math.sin(angle) < 0) {
            verts[i + 1] -= soleDrop;
        } else {
            // top of foot
            verts[i + 1] += instepLift;
        }
    }
}

export function extrudeFootFromBase(
    verts,
    indices,
    baseRing,
    {
        steps = 6,
        stepForward = 0.08,
        widthStart = 1.0,
        widthEnd = 1.35,
        heightFalloff = 0.7
    } = {}
) {
    let prev = baseRing;
    const baseCenter = computeRingCenter(verts, baseRing);

    for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const width = THREE.MathUtils.lerp(widthStart, widthEnd, t);
        const heightScale = 1.0 - t * heightFalloff;

        const next = [];

        for (const vi of prev) {
            const i = vi * 3;

            const dx = verts[i] - baseCenter.x;
            const dy = verts[i + 1] - baseCenter.y;

            next.push(verts.length / 3);
            verts.push(
                baseCenter.x + dx * width,
                baseCenter.y + dy * heightScale,
                verts[i + 2] + stepForward
            );
        }

        connectRings(indices, prev, next);
        prev = next;
    }

    return prev;
}

export function capRing(indices, ring, reverse = false) {
    const centerIndex = ring[0]; // fan center hack (low poly)

    for (let i = 1; i < ring.length - 1; i++) {
        if (!reverse)
            indices.push(centerIndex, ring[i], ring[i + 1]);
        else
            indices.push(centerIndex, ring[i + 1], ring[i]);
    }
}
