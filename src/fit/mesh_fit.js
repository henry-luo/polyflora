// Port of Homer/home_flora/tools/mesh_fit.cpp. Batch query for indexed
// triangle meshes. Each instance has an ordered list of admissible local
// rotations/scales, supplied by the caller. Keep the first clear pose and
// insert its transformed triangles into the fixed set.
//
// The C++ helper searches trials in parallel lanes but always reports the
// lowest clear index, so this sequential search returns the same picks.
// The bounding volume hierarchy reproduces libc++'s nth_element so that
// leaf groupings, and hence near-contact decisions, match the native build.
import { Vec, Box, Frame, Input } from './vec.js';
import * as leaf_fit from './leaf_fit.js';
import * as buffers from './mesh_buffers.js';

const lesser = (a, b) => (b < a ? b : a);
const greater = (a, b) => (a < b ? b : a);

// ---- libc++ std::nth_element (branchy __sort3, selection sort below 8) ----
function sort3(x, y, z, less, swap) {
  if (!less(y, x)) {
    if (!less(z, y)) return false;
    swap(y, z);
    if (less(y, x)) swap(x, y);
    return true;
  }
  if (less(z, y)) { swap(x, z); return true; }
  swap(x, y);
  if (less(z, y)) swap(y, z);
  return true;
}
function selectionSort(first, last, less, swap) {
  for (const lm1 = last - 1; first !== lm1; ++first) {
    let m = first;
    for (let k = first + 1; k < last; k++) if (less(k, m)) m = k;
    if (m !== first) swap(first, m);
  }
}
export function nthElement(first, nth, last, less, swap) {
  for (;;) {
    if (nth === last) return;
    const len = last - first;
    if (len <= 1) return;
    if (len === 2) { if (less(last - 1, first)) swap(first, last - 1); return; }
    if (len === 3) { sort3(first, first + 1, last - 1, less, swap); return; }
    if (len <= 7) { selectionSort(first, last, less, swap); return; }
    let m = first + Math.trunc(len / 2);
    const lm1 = last - 1;
    let swaps = sort3(first, m, lm1, less, swap) ? 1 : 0;
    let i = first, j = lm1;
    if (!less(i, m)) {
      let guard = false;
      for (;;) {
        if (i === --j) break;
        if (less(j, m)) { guard = true; break; }
      }
      if (guard) { swap(i, j); ++swaps; } else {
        ++i; j = last;
        if (!less(first, --j)) {
          for (;;) {
            if (i === j) return;
            if (less(first, i)) { swap(i, j); ++swaps; ++i; break; }
            ++i;
          }
        }
        if (i === j) return;
        for (;;) {
          while (!less(first, i)) ++i;
          do { --j; } while (less(first, j));
          if (i >= j) break;
          swap(i, j); ++swaps; ++i;
        }
        if (nth < i) return;
        first = i;
        continue;
      }
    }
    ++i;
    if (i < j) {
      for (;;) {
        while (less(i, m)) ++i;
        do { --j; } while (!less(j, m));
        if (i >= j) break;
        swap(i, j); ++swaps;
        if (m === i) m = j;
        ++i;
      }
    }
    if (i !== m && less(m, i)) { swap(i, m); ++swaps; }
    if (nth === i) return;
    if (swaps === 0) {
      let sorted = false;
      if (nth < i) {
        j = m = first;
        for (;;) { if (++j === i) { sorted = true; break; } if (less(j, m)) break; m = j; }
      } else {
        j = m = i;
        for (;;) { if (++j === last) { sorted = true; break; } if (less(j, m)) break; m = j; }
      }
      if (sorted) return;
    }
    if (nth < i) last = i; else first = ++i;
  }
}

// ---- Separating axes for triangles including the coplanar case ----
let Bx, By, Bz, Cx, Cy, Cz, Dx, Dy, Dz, Ex, Ey, Ez, Fx, Fy, Fz;
function min3(a, b, c) { let m = a; if (b < m) m = b; if (c < m) m = c; return m; }
function max3(a, b, c) { let m = a; if (m < b) m = b; if (m < c) m = c; return m; }
function apart(nx, ny, nz) {
  const x = nx * Bx + ny * By + nz * Bz, y = nx * Cx + ny * Cy + nz * Cz;
  const u = nx * Dx + ny * Dy + nz * Dz, v = nx * Ex + ny * Ey + nz * Ez, w = nx * Fx + ny * Fy + nz * Fz;
  const gap = greater(min3(u, v, w) - max3(0, x, y), min3(0, x, y) - max3(u, v, w));
  return gap > 0 && gap * gap > 4e-8 * (nx * nx + ny * ny + nz * nz);
}
// apart(i x j)
const apartCross = (ix, iy, iz, jx, jy, jz) => apart(iy * jz - iz * jy, iz * jx - ix * jz, ix * jy - iy * jx);
function crosses(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, ex, ey, ez, fx, fy, fz) {
  Bx = bx - ax; By = by - ay; Bz = bz - az;
  Cx = cx - ax; Cy = cy - ay; Cz = cz - az;
  Dx = dx - ax; Dy = dy - ay; Dz = dz - az;
  Ex = ex - ax; Ey = ey - ay; Ez = ez - az;
  Fx = fx - ax; Fy = fy - ay; Fz = fz - az;
  const nx = By * Cz - Bz * Cy, ny = Bz * Cx - Bx * Cz, nz = Bx * Cy - By * Cx;
  const e1x = Ex - Dx, e1y = Ey - Dy, e1z = Ez - Dz, e2x = Fx - Dx, e2y = Fy - Dy, e2z = Fz - Dz;
  const e3x = Fx - Ex, e3y = Fy - Ey, e3z = Fz - Ez;
  const mx = e1y * e2z - e1z * e2y, my = e1z * e2x - e1x * e2z, mz = e1x * e2y - e1y * e2x;
  if (apart(nx, ny, nz) || apart(mx, my, mz)) return false;
  const gx = Cx - Bx, gy = Cy - By, gz = Cz - Bz;
  for (let k = 0; k < 3; k++) {
    const ix = k === 0 ? Bx : k === 1 ? Cx : gx, iy = k === 0 ? By : k === 1 ? Cy : gy, iz = k === 0 ? Bz : k === 1 ? Cz : gz;
    if (apartCross(ix, iy, iz, e1x, e1y, e1z) || apartCross(ix, iy, iz, e2x, e2y, e2z) ||
      apartCross(ix, iy, iz, e3x, e3y, e3z)) return false;
    if (apartCross(nx, ny, nz, ix, iy, iz)) return false;
  }
  if (apartCross(mx, my, mz, e1x, e1y, e1z) || apartCross(mx, my, mz, e2x, e2y, e2z) ||
    apartCross(mx, my, mz, e3x, e3y, e3z)) return false;
  return true;
}
const crossesV = (a, b, c, d, e, f) => crosses(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z, e.x, e.y, e.z, f.x, f.y, f.z);

// ---- Indexed mesh with a median-split BVH ----
class Mesh {
  constructor() { this.P = new Float64Array(0); this.n = 0; this.F = new Int32Array(0); this.C = new Uint8Array(0); this.nf = 0; this.clearTree(); }
  clearTree() { this.L = []; this.R = []; this.B = []; }
  setPoints(list) { this.P = Float64Array.from(list); this.n = list.length / 3; }
  setFaces(list, connector = null) {
    this.F = Int32Array.from(list); this.nf = list.length / 3;
    this.C = connector ? Uint8Array.from(connector) : new Uint8Array(this.nf);
  }
  point(k) { return new Vec(this.P[3 * k], this.P[3 * k + 1], this.P[3 * k + 2]); }
  root() { return new Box(new Vec(this.B[0], this.B[1], this.B[2]), new Vec(this.B[3], this.B[4], this.B[5])); }
  buildTree() {
    this.clearTree();
    this.key = new Float64Array(this.nf);
    this.build(0, this.nf);
    this.key = null;
    this.L = Int32Array.from(this.L); this.R = Int32Array.from(this.R); this.B = Float64Array.from(this.B);
  }
  build(first, last) {
    const P = this.P, F = this.F, C = this.C, key = this.key;
    const id = this.L.length;
    this.L.push(0); this.R.push(0); this.B.push(0, 0, 0, 0, 0, 0);
    let lx = 1e20, ly = 1e20, lz = 1e20, hx = -1e20, hy = -1e20, hz = -1e20;
    for (let j = first; j < last; j++) for (let k = 0; k < 3; k++) {
      const v = 3 * F[3 * j + k], x = P[v], y = P[v + 1], z = P[v + 2];
      if (x < lx) lx = x; if (y < ly) ly = y; if (z < lz) lz = z;
      if (hx < x) hx = x; if (hy < y) hy = y; if (hz < z) hz = z;
    }
    const B = this.B, o = 6 * id;
    B[o] = lx; B[o + 1] = ly; B[o + 2] = lz; B[o + 3] = hx; B[o + 4] = hy; B[o + 5] = hz;
    if (last - first <= 4) { this.L[id] = -first; this.R[id] = last; return id; }
    const sx = hx - lx, sy = hy - ly, sz = hz - lz;
    let axis = sx > sy ? 0 : 1;
    if (sz > (axis === 0 ? sx : sy)) axis = 2;
    for (let j = first; j < last; j++) key[j] = P[3 * F[3 * j] + axis] + P[3 * F[3 * j + 1] + axis] + P[3 * F[3 * j + 2] + axis];
    const less = (a, b) => key[a] < key[b];
    const swap = (a, b) => {
      let t = key[a]; key[a] = key[b]; key[b] = t;
      for (let k = 0; k < 3; k++) { t = F[3 * a + k]; F[3 * a + k] = F[3 * b + k]; F[3 * b + k] = t; }
      t = C[a]; C[a] = C[b]; C[b] = t;
    };
    const mid = Math.trunc((first + last) / 2);
    nthElement(first, mid, last, less, swap);
    const left = this.build(first, mid), right = this.build(mid, last);
    this.L[id] = left; this.R[id] = right;
    return id;
  }
  nodes() { return this.L.length; }
}
const packPose = (f) => Float64Array.of(f.x.x, f.x.y, f.x.z, f.y.x, f.y.y, f.y.z, f.z.x, f.z.y, f.z.z, f.o.x, f.o.y, f.o.z);
const size2 = (A, o) => { const x = A[o + 3] - A[o], y = A[o + 4] - A[o + 1], z = A[o + 5] - A[o + 2]; return x * x + y * y + z * z; };
const toBox = (A, o) => new Box(new Vec(A[o], A[o + 1], A[o + 2]), new Vec(A[o + 3], A[o + 4], A[o + 5]));
// Frame.bounds for a packed pose and a packed box.
function boundsInto(T, src, s, dst, d) {
  const wx = (src[s + 3] - src[s]) * 0.5, wy = (src[s + 4] - src[s + 1]) * 0.5, wz = (src[s + 5] - src[s + 2]) * 0.5;
  const px = (src[s] + src[s + 3]) * 0.5, py = (src[s + 1] + src[s + 4]) * 0.5, pz = (src[s + 2] + src[s + 5]) * 0.5;
  for (let k = 0; k < 3; k++) {
    const c = T[k] * px + T[3 + k] * py + T[6 + k] * pz + T[9 + k];
    const e = Math.abs(T[k]) * wx + Math.abs(T[3 + k]) * wy + Math.abs(T[6 + k]) * wz + 0.0002;
    dst[d + k] = c - e; dst[d + 3 + k] = c + e;
  }
}

// A mounted stalk may enter its named parent. Clip its triangles against
// the six faces of the small insertion box and test every exterior piece.
// A long triangle from root to tip still collides outside the joint.
class Joint {
  constructor(first = 0, end = 0, radius = 0) { this.first = first; this.end = end; this.radius = radius; }
  outside(x, y, z, origin, a, b, c) {
    const tri = [x, y, z];
    for (let k = 0; k < 3; k++) for (const sign of [-1, 1]) {
      const out = [];
      for (let i = 0; i < 3; i++) {
        const p = tri[i], q = tri[(i + 1) % 3];
        const u = sign * p.sub(origin).at(k) - this.radius, v = sign * q.sub(origin).at(k) - this.radius;
        if (u > 0) out.push(p);
        if ((u > 0) !== (v > 0)) out.push(p.add(q.sub(p).mul(u / (u - v))));
      }
      for (let i = 2; i < out.length; i++) if (crossesV(out[0], out[i - 1], out[i], a, b, c)) return true;
    }
    return false;
  }
}
const SCRATCH = new Float64Array(6);
class Instance {
  constructor(mesh, pose, sparse = false) {
    this.insertion = new Joint();
    this.wood = false;
    this.mesh = mesh;
    this.pose = pose; this.T = packPose(pose);
    const nodes = sparse ? 0 : mesh.nodes(), n = sparse ? 0 : mesh.n;
    this.boxes = new Float64Array(6 * nodes);
    for (let i = 0; i < 6 * nodes; i += 6) { this.boxes[i] = this.boxes[i + 1] = this.boxes[i + 2] = 1e20; this.boxes[i + 3] = this.boxes[i + 4] = this.boxes[i + 5] = -1e20; }
    this.points = new Float64Array(3 * n);
    this.seen = new Int32Array(nodes); this.visited = new Int32Array(n);
    this.revision = 0;
    this.sparse = sparse;
  }
  set(f) { this.pose = f; this.T = packPose(f); ++this.revision; }
  // Offset of node i's world box in this.boxes, transforming on demand.
  box(i) {
    const o = 6 * i;
    if (this.seen[i] !== this.revision) { boundsInto(this.T, this.mesh.B, o, this.boxes, o); this.seen[i] = this.revision; }
    return o;
  }
  // Offset of vertex k in this.points.
  pt(k) {
    const o = 3 * k;
    if (this.visited[k] !== this.revision) {
      const T = this.T, P = this.mesh.P, x = P[o], y = P[o + 1], z = P[o + 2], Q = this.points;
      Q[o] = T[0] * x + T[3] * y + T[6] * z + T[9];
      Q[o + 1] = T[1] * x + T[4] * y + T[7] * z + T[10];
      Q[o + 2] = T[2] * x + T[5] * y + T[8] * z + T[11];
      this.visited[k] = this.revision;
    }
    return o;
  }
  tighten() {
    const m = this.mesh, B = this.boxes, Q = this.points;
    for (let i = m.nodes() - 1; i >= 0; --i) {
      let lx = 1e20, ly = 1e20, lz = 1e20, hx = -1e20, hy = -1e20, hz = -1e20;
      const add = (x, y, z) => {
        if (x < lx) lx = x; if (y < ly) ly = y; if (z < lz) lz = z;
        if (hx < x) hx = x; if (hy < y) hy = y; if (hz < z) hz = z;
      };
      if (m.L[i] > 0) {
        for (const j of [m.L[i], m.R[i]]) { const o = 6 * j; add(B[o], B[o + 1], B[o + 2]); add(B[o + 3], B[o + 4], B[o + 5]); }
      } else {
        for (let j = -m.L[i]; j < m.R[i]; j++) for (let k = 0; k < 3; k++) {
          const o = this.pt(m.F[3 * j + k]); add(Q[o], Q[o + 1], Q[o + 2]);
        }
      }
      const o = 6 * i;
      B[o] = lx; B[o + 1] = ly; B[o + 2] = lz; B[o + 3] = hx; B[o + 4] = hy; B[o + 5] = hz;
      this.seen[i] = this.revision;
    }
  }
  // Large inflorescences can carry millions of vertices. Keep a pose
  // and a shared local BVH for each, transform only the nodes reached.
  // At a leaf use the same tight bounds as a materialised instance.
  worldInto(i, dst) {
    if (!this.sparse) { for (let k = 0; k < 6; k++) dst[k] = this.boxes[6 * i + k]; return; }
    const m = this.mesh;
    if (m.L[i] > 0) { boundsInto(this.T, m.B, 6 * i, dst, 0); return; }
    const T = this.T, P = m.P;
    let lx = 1e20, ly = 1e20, lz = 1e20, hx = -1e20, hy = -1e20, hz = -1e20;
    for (let j = -m.L[i]; j < m.R[i]; j++) for (let k = 0; k < 3; k++) {
      const o = 3 * m.F[3 * j + k], x0 = P[o], y0 = P[o + 1], z0 = P[o + 2];
      const x = T[0] * x0 + T[3] * y0 + T[6] * z0 + T[9], y = T[1] * x0 + T[4] * y0 + T[7] * z0 + T[10], z = T[2] * x0 + T[5] * y0 + T[8] * z0 + T[11];
      if (x < lx) lx = x; if (y < ly) ly = y; if (z < lz) lz = z;
      if (hx < x) hx = x; if (hy < y) hy = y; if (hz < z) hz = z;
    }
    dst[0] = lx; dst[1] = ly; dst[2] = lz; dst[3] = hx; dst[4] = hy; dst[5] = hz;
  }
  world(i) { const b = new Float64Array(6); this.worldInto(i, b); return toBox(b, 0); }
  hit(i, other, j, joint = 0, support = false) { return this.intersect(i, other, j, joint, support, other.sparse); }
  intersect(i, other, j, joint, support, sparse) {
    const A = this.boxes, a = this.box(i);
    let R, b;
    if (sparse) { other.worldInto(j, SCRATCH); R = SCRATCH; b = 0; } else { R = other.boxes; b = other.box(j); }
    if (!(A[a] <= R[b + 3] && A[a + 3] >= R[b] && A[a + 1] <= R[b + 4] && A[a + 4] >= R[b + 1] && A[a + 2] <= R[b + 5] && A[a + 5] >= R[b + 2])) return false;
    const ma = this.mesh, mb = other.mesh;
    const al = ma.L[i], ar = ma.R[i], bl = mb.L[j], br = mb.R[j];
    // Compare world extents. Local millimetre flowers against metre
    // hosts would otherwise descend to individual petals first.
    if (al > 0 && (bl <= 0 || size2(A, a) > size2(R, b))) {
      return this.intersect(al, other, j, joint, support, sparse) || this.intersect(ar, other, j, joint, support, sparse);
    }
    if (bl > 0) return this.intersect(i, other, bl, joint, support, sparse) || this.intersect(i, other, br, joint, support, sparse);
    const Q = this.points, T = this.T, OT = other.T, OQ = other.points, OP = mb.P;
    const ox = T[9] - OT[9], oy = T[10] - OT[10], oz = T[11] - OT[11];
    const together = Math.sqrt(ox * ox + oy * oy + oz * oz) < 0.001;
    const third = 1 / 3;
    for (let p = -al; p < ar; p++) {
      const uc = ma.C[p];
      const x = this.pt(ma.F[3 * p]), y = this.pt(ma.F[3 * p + 1]), z = this.pt(ma.F[3 * p + 2]);
      // A pedicel has to enter the base. Excuse only triangles at
      // that insertion, never the whole supporting branch.
      if (support && uc) continue;
      if (joint > 0) {
        const cx = (Q[x] + Q[y] + Q[z]) * third - T[9], cy = (Q[x + 1] + Q[y + 1] + Q[z + 1]) * third - T[10], cz = (Q[x + 2] + Q[y + 2] + Q[z + 2]) * third - T[11];
        if (Math.sqrt(cx * cx + cy * cy + cz * cz) <= joint) continue;
      }
      for (let q = -bl; q < br; q++) {
        if (uc && mb.C[q] && together) continue;
        const va = mb.F[3 * q], vb = mb.F[3 * q + 1], vc = mb.F[3 * q + 2];
        let dx, dy, dz, ex, ey, ez, fx, fy, fz;
        if (sparse) {
          let o = 3 * va, X = OP[o], Y = OP[o + 1], Z = OP[o + 2];
          dx = OT[0] * X + OT[3] * Y + OT[6] * Z + OT[9]; dy = OT[1] * X + OT[4] * Y + OT[7] * Z + OT[10]; dz = OT[2] * X + OT[5] * Y + OT[8] * Z + OT[11];
          o = 3 * vb; X = OP[o]; Y = OP[o + 1]; Z = OP[o + 2];
          ex = OT[0] * X + OT[3] * Y + OT[6] * Z + OT[9]; ey = OT[1] * X + OT[4] * Y + OT[7] * Z + OT[10]; ez = OT[2] * X + OT[5] * Y + OT[8] * Z + OT[11];
          o = 3 * vc; X = OP[o]; Y = OP[o + 1]; Z = OP[o + 2];
          fx = OT[0] * X + OT[3] * Y + OT[6] * Z + OT[9]; fy = OT[1] * X + OT[4] * Y + OT[7] * Z + OT[10]; fz = OT[2] * X + OT[5] * Y + OT[8] * Z + OT[11];
        } else {
          const d = other.pt(va), e = other.pt(vb), f = other.pt(vc);
          dx = OQ[d]; dy = OQ[d + 1]; dz = OQ[d + 2]; ex = OQ[e]; ey = OQ[e + 1]; ez = OQ[e + 2]; fx = OQ[f]; fy = OQ[f + 1]; fz = OQ[f + 2];
        }
        if (!crosses(Q[x], Q[x + 1], Q[x + 2], Q[y], Q[y + 1], Q[y + 2], Q[z], Q[z + 1], Q[z + 2], dx, dy, dz, ex, ey, ez, fx, fy, fz)) continue;
        if (other.wood && va >= this.insertion.first && va < this.insertion.end &&
          !this.insertion.outside(new Vec(Q[x], Q[x + 1], Q[x + 2]), new Vec(Q[y], Q[y + 1], Q[y + 2]), new Vec(Q[z], Q[z + 1], Q[z + 2]),
            this.pose.o, new Vec(dx, dy, dz), new Vec(ex, ey, ez), new Vec(fx, fy, fz))) continue;
        return true;
      }
    }
    return false;
  }
}

// ---- Numeric request reader ----
function geometry(input, n) {
  if (!n) throw new Error('empty vertex set');
  const pts = new Array(3 * n);
  for (let i = 0; i < 3 * n; i++) pts[i] = input.number();
  const nf = input.count();
  const faces = new Array(3 * nf);
  for (let i = 0; i < 3 * nf; i++) faces[i] = input.count(n - 1);
  return { pts, faces };
}
// An assembly is a single collision object. Expand the shared local
// buffers here, in group/pose/vertex order, before building its BVH.
function assembly(input) {
  const pts = [], faces = [];
  const parts = input.count(10000);
  for (let k = 0; k < parts; k++) {
    const local = geometry(input, input.count());
    const copies = input.count();
    const ln = local.pts.length / 3, lf = local.faces.length / 3;
    if (ln * copies + pts.length / 3 > 10000000 || lf * copies + faces.length / 3 > 10000000) throw new Error('oversized assembly');
    for (let j = 0; j < copies; j++) {
      const m = input.pose();
      const start = pts.length / 3;
      for (let i = 0; i < ln; i++) {
        const p = m.apply(new Vec(local.pts[3 * i], local.pts[3 * i + 1], local.pts[3 * i + 2]));
        pts.push(p.x, p.y, p.z);
      }
      for (const f of local.faces) faces.push(start + f);
    }
  }
  return { pts, faces };
}

// Same protocol as the native helper: a nested numeric array in, the
// parsed JSON result (or numeric streams) out.
export function run(args) {
  const input = new Input(args);
  const tag = input.count(10009);
  if (tag === 10009) return buffers.velvet(input);
  if (tag === 10007) return buffers.canopy(input);
  if (tag === 10006) return leaf_fit.sites(input);
  if (tag === 10005) return leaf_fit.grow(input);
  if (tag === 10004) return buffers.stalks(input);
  if (tag === 10003) return buffers.surface(input);
  if (tag === 10002) return leaf_fit.solve(input);
  return fit(input, tag);
}

// 10001 is outside the v1 trial-count range. The extension adds a wood
// vertex interval and insertion radius per mounted instance.
function fit(input, count) {
  const restore = count === 10008;
  const mounted = count === 10001 || restore;
  if (mounted) count = input.count(10000);
  const options = [];
  for (let i = 0; i < count; i++) options.push(input.frame());
  const meshCount = input.count(10000);
  const meshes = Array.from({ length: meshCount }, () => new Mesh());
  // The optional folded pose shares the free mesh's topology. Build a
  // separate BVH because the optimal triangle ordering can differ.
  const folds = Array.from({ length: meshCount }, () => new Mesh());
  const entries = [], supports = [], joints = [];
  if (restore && (meshCount === 0 || !count)) throw new Error('empty attachment query');
  let cards = null, cardConnector = null;
  const hidden = [];
  let cardPose = new Frame();
  for (let k = 0; k < meshCount; k++) {
    const g = meshes[k];
    const n0 = input.count();
    const raw = mounted && !n0 ? assembly(input) : geometry(input, n0);
    g.setPoints(raw.pts); g.setFaces(raw.faces);
    const n = g.n, nf = g.nf;
    const body = input.count(nf);
    if (body) for (let j = body; j < nf; j++) g.C[j] = 1;
    if (nf === 0) throw new Error('empty triangle set');
    const folded = input.count(3);
    if (folded) {
      const fold = folds[k];
      fold.F = g.F.slice(); fold.C = g.C.slice(); fold.nf = nf;
      const pts = [];
      if (folded === 1) {
        for (let j = 0; j < 3 * n; j++) pts.push(input.number());
      } else {
        // variation.folded uses the same rows and indices. Only
        // generate normals and colours if this pose is selected.
        const rows = input.count(n), width = Math.trunc(n / (rows + 1));
        if (rows < 1 || width < 2 || width * (rows + 1) !== n) throw new Error('invalid fold grid');
        for (let j = 0; j < n; j++) {
          const px = g.P[3 * j], py = g.P[3 * j + 1], pz = g.P[3 * j + 2];
          const u = Math.trunc(j / width) / rows, d = (2 * (j % width)) / (width - 1) - 1;
          const rim = u * u * d * d;
          pts.push(px * (1 - 0.25 * rim), py + (folded === 3 ? 0.039 * pz : 0.16) * rim, pz);
        }
      }
      fold.setPoints(pts);
      fold.buildTree();
    }
    if (restore && k + 1 === meshCount) {
      if (input.number() !== -1 || input.count(1) !== 1) throw new Error('missing card support');
      cardPose = input.pose();
      cards = g.F; cardConnector = g.C;
      g.setFaces([]);
      for (let i = 0; i < entries.length; i++) {
        const list = [];
        hidden.push(list);
        const ranges = input.count(10000);
        for (let r = 0; r < ranges; r++) {
          const first = input.count(), length = input.count();
          if (first % 3 || length % 3 || first + length > 3 * nf) throw new Error('invalid card range');
          for (let j = first / 3; j < (first + length) / 3; ++j) list.push(j);
        }
      }
      break;
    }
    g.buildTree();
    // A negative radius marks immovable stem geometry.
    const radius = input.number();
    const nm = input.count();
    for (let i = 0; i < nm; i++) {
      const m = input.pose();
      if (radius < 0) {
        const s = new Instance(g, m);
        s.wood = mounted && radius === -2;
        s.set(m); s.tighten();
        supports.push(s);
      } else {
        if (mounted) { const first = input.count(), end = input.count(), r = input.number(); joints.push(new Joint(first, end, r)); }
        entries.push({ mesh: k, m, rank: m.bounds(g.root()).hi.sub(m.o).length(), joint: radius, pick: 0, folded: false });
      }
    }
  }
  // Restoring a native card only adds obstacles. A trial rejected
  // against the fixed host stays rejected in every later pass.
  const blocked = entries.map(() => (restore ? new Uint8Array(count + 1) : null));
  const passes = [];
  for (;;) {
    const fixed = supports.length;
    if (restore) {
      const g = meshes[meshCount - 1];
      const omit = new Uint8Array(cards.length / 3);
      for (const group of hidden) for (const j of group) omit[j] = 1;
      const faces = [], conn = [];
      for (let j = 0; j < omit.length; j++) if (!omit[j]) { faces.push(cards[3 * j], cards[3 * j + 1], cards[3 * j + 2]); conn.push(cardConnector[j]); }
      g.setFaces(faces, conn); g.clearTree();
      if (g.nf) {
        g.buildTree();
        const s = new Instance(g, cardPose);
        s.set(cardPose); s.tighten();
        supports.push(s);
      }
    }
    const result = pass(entries, meshes, folds, supports, options, joints, mounted, restore, blocked, count);
    if (!restore) return result.codes;
    passes.push(result.codes);
    const { best, bestCount } = result;
    if (!bestCount || bestCount === entries.length) break;
    // Preserve original slot order and rebuild the filtered support from
    // its original indices, just like the next iteration in mount.ls.
    if (supports.length > fixed) supports.pop();
    for (let i = entries.length - 1; i >= 0; i--) if (best[i] < 0) {
      entries.splice(i, 1); joints.splice(i, 1); hidden.splice(i, 1); blocked.splice(i, 1);
    }
  }
  return passes;
}

const byKey = (key, descending = false) => (a, b) => {
  const x = key(a), y = key(b);
  return descending ? (x > y ? -1 : y > x ? 1 : 0) : (x < y ? -1 : y < x ? 1 : 0);
};
function pass(entries, meshes, folds, supports, options, joints, mounted, restore, blocked, count) {
  const scale = options.map((o) => o.x.length());
  let order = entries.map((_, i) => i).sort(byKey((i) => entries[i].rank, true));
  // Precompute a conservative neighbourhood valid for every trial. All
  // proposals are rotations with scale <= 1 about the same origin.
  const placed = [], reach = [];
  let vertices = 0;
  for (const e of entries) vertices += meshes[e.mesh].n;
  const sparse = options.length > 0 && vertices > 4000000;
  for (const e of entries) {
    const g = meshes[e.mesh];
    const inst = new Instance(g, e.m, sparse);
    if (mounted) inst.insertion = joints[placed.length];
    placed.push(inst);
    let r = 0;
    for (const mesh of [g, folds[e.mesh]]) for (let k = 0; k < mesh.n; k++) r = greater(r, e.m.apply(mesh.point(k)).sub(e.m.o).length());
    const pad = new Vec(r + 0.001, r + 0.001, r + 0.001);
    reach.push(new Box(e.m.o.sub(pad), e.m.o.add(pad)));
  }
  const neighbours = entries.map(() => []);
  const sweep = order.slice().sort(byKey((i) => reach[i].lo.x));
  for (let k = 0; k < sweep.length; k++) {
    const i = sweep[k];
    for (let l = k + 1; l < sweep.length; l++) {
      const j = sweep[l];
      if (reach[i].hi.x < reach[j].lo.x) break;
      if (reach[i].meets(reach[j])) { neighbours[i].push(j); neighbours[j].push(i); }
    }
  }
  // A validation-only pass must identify BOTH participants. Reporting
  // just the later placement can promote the wrong side of a collision.
  if (options.length === 0) {
    const contact = new Array(entries.length).fill(0);
    for (const item of placed) item.set(item.pose);
    for (const i of order) {
      for (const s of supports) if (placed[i].hit(0, s, 0, entries[i].joint, true)) contact[i] = -1;
      for (const j of neighbours[i]) if (j > i && placed[i].hit(0, placed[j], 0)) contact[i] = contact[j] = -1;
    }
    return { codes: contact, best: contact, bestCount: 0 };
  }
  let work = null;
  let best = [], bestFold = [];
  const rejected = new Array(entries.length).fill(0), start = new Array(entries.length).fill(0);
  let bestCount = entries.length + 1;
  let active = new Array(entries.length).fill(true);
  for (let round = 0; round < 12; round++) {
    let failed = 0, movableConflict = false;
    const retry = new Array(entries.length).fill(false);
    // A proposal can only encounter previously fixed neighbours. Put
    // disjoint work in the same wave, preserving that partial order.
    const level = new Array(entries.length).fill(-1);
    const waves = [];
    for (const i of order) if (active[i]) {
      let n = 0;
      for (const j of neighbours[i]) n = greater(n, level[j] + 1);
      level[i] = n;
      if (n === waves.length) waves.push([]);
      waves[n].push(i);
    }
    const conflict = new Array(entries.length).fill(false);
    const place = (i) => {
      const item = entries[i];
      const freeMesh = meshes[item.mesh], fold = folds[item.mesh];
      if (sparse) {
        if (!work || work.points.length < 3 * freeMesh.n || work.boxes.length < 6 * freeMesh.nodes()) work = new Instance(freeMesh, item.m);
        work.insertion = placed[i].insertion;
      }
      const obj = sparse ? work : placed[i];
      const near = [];
      for (const j of neighbours[i]) if (!active[j] && reach[i].meets(placed[j].world(0))) near.push(j);
      // A ground rosette can already straddle the soil at its base.
      // Allow a pivot that does not sink any deeper.
      let floorY = 0;
      if (supports.length && item.m.bounds(freeMesh.root()).lo.y < 0) {
        for (let k = 0; k < freeMesh.n; k++) floorY = lesser(floorY, item.m.apply(freeMesh.point(k)).y);
      }
      // Try an elastic response at the original position and at
      // each smaller scale before spending more reach on clearance.
      let touchedOther = false;
      const test = (candidate, close, n) => {
        const pose = n === 0 ? item.m : item.m.adjust(options[n - 1]);
        const clear = (mesh) => {
          candidate.mesh = mesh;
          candidate.set(pose);
          if (restore && blocked[i][n]) return false;
          for (const stem of supports) if (candidate.hit(0, stem, 0, item.joint, true)) {
            if (restore && fold.n === 0) blocked[i][n] = 1;
            return false;
          }
          for (let k = 0; k < close.length; k++) {
            if (candidate.hit(0, placed[close[k]], 0)) {
              const t = close[k]; close[k] = close[0]; close[0] = t;
              touchedOther = true; return false;
            }
          }
          if (n !== 0 && candidate.boxes[candidate.box(0) + 1] < 0) {
            const T = candidate.T, P = mesh.P;
            for (let k = 0; k < mesh.n; k++) {
              const y = T[1] * P[3 * k] + T[4] * P[3 * k + 1] + T[7] * P[3 * k + 2] + T[10];
              if (y < floorY - 1e-9) return false;
            }
          }
          return true;
        };
        if (clear(freeMesh)) return 1;
        const smaller = n >= 2 && scale[n - 1] + 1e-5 < scale[n - 2];
        return (n === 0 || smaller) && fold.n !== 0 && clear(fold) ? 2 : 0;
      };
      let n = start[i];
      item.folded = false;
      for (; n <= options.length; n++) {
        const hit = test(obj, near, n);
        if (hit) { item.folded = hit === 2; break; }
      }
      if (n > options.length) {
        obj.mesh = freeMesh;
        obj.set(item.m);
        n = -1;
        conflict[i] = conflict[i] || touchedOther;
        rejected[i]++;
      }
      item.pick = n;
      if (sparse) { placed[i].mesh = obj.mesh; placed[i].set(obj.pose); } else obj.tighten();
    };
    for (const wave of waves) {
      for (const i of wave) place(i);
      for (const i of wave) {
        active[i] = false;
        if (entries[i].pick < 0) { retry[i] = true; failed++; movableConflict = movableConflict || conflict[i]; }
      }
    }
    if (failed < bestCount) {
      bestCount = failed;
      best = entries.map((e) => e.pick);
      bestFold = entries.map((e) => e.folded);
    }
    // A retry cannot dislodge an immovable support. If every
    // trial in the initial pass failed on fixed geometry alone
    // the same candidates will fail regardless of ordering.
    if (!failed || (round === 0 && !movableConflict)) break;
    // Keep the rest of the specimen fixed. Re-seat trapped instances
    // first and reserve clearance on both sides of repeated conflicts.
    for (const i of order) if (entries[i].pick < 0) {
      let failedPose = placed[i];
      if (sparse) {
        work = new Instance(placed[i].mesh, placed[i].pose);
        work.set(placed[i].pose); work.tighten();
        failedPose = work;
      }
      for (const j of neighbours[i]) if (failedPose.hit(0, placed[j], 0)) {
        retry[j] = true;
        const old = greater(0, entries[j].pick);
        const limit = (old ? scale[old - 1] : 1) * (round < 2 ? 0.91 : 0.8);
        for (let t = old; t < options.length; ++t) if (scale[t] <= limit) { start[j] = t + 1; break; }
      }
    }
    active = retry;
    order = order.slice().sort(byKey((i) => rejected[i], true));
  }
  const codes = entries.map((_, i) => best[i] + (bestFold[i] ? count + 1 : 0));
  return { codes, best, bestCount };
}
