export default function addApex(verts, y)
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