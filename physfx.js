// Formula for Victory: the small things that fly about when cars touch, and the smoke off a tyre.
//   - BITS: little chips of carbon and of the cars' own paint. A bump throws a handful: they fly on with the cars' speed,
//     tumble, bounce on the road, slide to a stop and shrink away.
//   - SMOKE: a soft grey-white puff that drifts, grows and fades. From a front tyre that locks under very hard braking,
//     and from the place two cars meet.
// IT ONLY CHANGES WHAT YOU SEE. Nothing here reads or changes a car's speed, grip, steering or place on the road.
// Kept cheap for the tablet:
//   - each kind is ONE thing to draw however many there are (an "instanced" shape), and nothing at all is drawn while
//     none is in the air;
//   - the pools are a fixed size, made once: nothing is created while racing. When a pool is full the oldest goes;
//   - Low graphics has none of it, Medium fewer bits than High (setLevel);
//   - its random numbers are its own, so the race's own dice fall exactly as they did before (a test race with the
//     same seed gives the same result with or without this file).
import * as THREE from './lib/three.module.min.js';

const BITS = 40, PUFFS = 48;
const BIT_FADE = 0.45;                        // seconds a bit takes to shrink away at the end of its time
const CARBON = new THREE.Color(0x17191d);

// its own small repeatable random-number maker (see the note above)
let seedNow = 0x9E3779B9;
const reseed = s => { seedNow = (s >>> 0) || 0x9E3779B9; };
const rnd = () => { seedNow = (seedNow + 0x6D2B79F5) >>> 0; let t = seedNow; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const fxRandom = rnd;                  // (race.js rolls these dice too, for when a tyre locks)

function softDot() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(0.35, 'rgba(255,255,255,0.42)'); g.addColorStop(0.7, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
}

export class PhysFx {
    constructor(scene) {
        this.level = 2;                       // 0 none (Low graphics), 1 fewer (Medium), 2 all (High)
        this.tone = 1;                        // how bright the smoke is (darker at night)
        this.baseY = 0;
        // ---- the bits ----
        const bg = new THREE.BoxGeometry(1, 1, 1);
        this.bits = new THREE.InstancedMesh(bg, new THREE.MeshLambertMaterial({ color: 0xffffff }), BITS);
        this.bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.bits.frustumCulled = false; this.bits.castShadow = false; this.bits.receiveShadow = false; this.bits.visible = false;
        this.bp = new Float32Array(BITS * 3); this.bv = new Float32Array(BITS * 3); this.br = new Float32Array(BITS * 3); this.bw = new Float32Array(BITS * 3);
        this.bs = new Float32Array(BITS * 3); this.bLife = new Float32Array(BITS); this.bMax = new Float32Array(BITS); this.bFloor = new Float32Array(BITS);
        this.bitNext = 0; this.bitsLive = 0;
        this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.col = new THREE.Color();
        this.m4.makeScale(0, 0, 0);
        for (let i = 0; i < BITS; i++) { this.bits.setMatrixAt(i, this.m4); this.bits.setColorAt(i, CARBON); }
        scene.add(this.bits);
        // ---- the smoke ----
        // (flat squares turned to face the camera; each has its own strength, 'fade', which the picture's see-through-ness
        // is multiplied by: the two small additions to three.js's own plain material below)
        const pg = new THREE.PlaneGeometry(1, 1);
        this.fade = new Float32Array(PUFFS);
        this.fadeAttr = new THREE.InstancedBufferAttribute(this.fade, 1); this.fadeAttr.setUsage(THREE.DynamicDrawUsage);
        pg.setAttribute('fade', this.fadeAttr);
        const pm = new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, color: 0xe6e8ec });
        pm.onBeforeCompile = sh => {
            sh.vertexShader = 'attribute float fade;\nvarying float vFade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFade = fade;');
            sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.a *= vFade;');
        };
        this.smoke = new THREE.InstancedMesh(pg, pm, PUFFS);
        this.smoke.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.smoke.frustumCulled = false; this.smoke.castShadow = false; this.smoke.visible = false; this.smoke.renderOrder = 1;
        this.pp = new Float32Array(PUFFS * 3); this.pv = new Float32Array(PUFFS * 3); this.pLife = new Float32Array(PUFFS); this.pMax = new Float32Array(PUFFS);
        this.pSize = new Float32Array(PUFFS * 2); this.pA = new Float32Array(PUFFS);       // (size: at the start, and how much it grows; A: how strong at its strongest)
        this.puffNext = 0; this.puffsLive = 0;
        for (let i = 0; i < PUFFS; i++) this.smoke.setMatrixAt(i, this.m4);
        scene.add(this.smoke);
    }
    // 0 none, 1 fewer, 2 all. Turning it down sweeps away what is in the air.
    setLevel(n) { if (n !== this.level) { this.level = n; if (!n) this.clear(); } }
    // the things whose drawing programs should be made ready before the race (so the first bump doesn't stutter)
    warmUp() { return [this.bits, this.smoke]; }

    // one puff of smoke at a place, drifting with (vx, vz): size in metres, strength 0 to 1, how long it lasts
    puff(x, y, z, vx, vz, size = 0.6, strength = 0.45, life = 0.8) {
        if (!this.level) return;
        const i = this.puffNext = (this.puffNext + 1) % PUFFS, k = i * 3;
        this.pp[k] = x; this.pp[k + 1] = y; this.pp[k + 2] = z;
        this.pv[k] = vx + (rnd() - 0.5) * 0.8; this.pv[k + 1] = 0.5 + rnd() * 0.6; this.pv[k + 2] = vz + (rnd() - 0.5) * 0.8;
        this.pLife[i] = 1e-4; this.pMax[i] = life * (0.8 + rnd() * 0.4);
        this.pSize[i * 2] = size * (0.8 + rnd() * 0.4); this.pSize[i * 2 + 1] = size * (1.5 + rnd() * 1.1); this.pA[i] = strength;
        this.puffsLive = Math.max(this.puffsLive, 1); this.smoke.visible = true;
    }
    // A bump at (x, y, z) between things moving at about (vx, vz), thrown out along (nx, nz), the way the car was pushed.
    // sev: how hard, 0 to 1. own: the car's paint; other: what it hit (a Color, or null for a barrier). floor: the road's height.
    burst(x, y, z, vx, vz, nx, nz, sev, own, other, floor, seed) {
        if (!this.level) return;
        reseed(seed);
        const n = Math.round((this.level > 1 ? 3 + sev * 7 : 2 + sev * 4));
        for (let b = 0; b < n; b++) {
            const i = this.bitNext = (this.bitNext + 1) % BITS, k = i * 3, pick = rnd();
            this.bp[k] = x + (rnd() - 0.5) * 0.3; this.bp[k + 1] = Math.max(floor + 0.08, y + (rnd() - 0.5) * 0.25); this.bp[k + 2] = z + (rnd() - 0.5) * 0.3;
            // on with most of the cars' speed, out from the bump, and up
            const keep = 0.55 + rnd() * 0.4, out = (1.2 + rnd() * 3.2) * (0.6 + sev), side = (rnd() - 0.5) * 5;
            this.bv[k] = vx * keep + nx * out - nz * side; this.bv[k + 1] = 1.6 + rnd() * (2.2 + sev * 2.6); this.bv[k + 2] = vz * keep + nz * out + nx * side;
            this.br[k] = rnd() * 6; this.br[k + 1] = rnd() * 6; this.br[k + 2] = rnd() * 6;
            this.bw[k] = (rnd() - 0.5) * 26; this.bw[k + 1] = (rnd() - 0.5) * 14; this.bw[k + 2] = (rnd() - 0.5) * 26;
            // thin flat chips, a few centimetres across
            const big = 0.06 + rnd() * (0.08 + sev * 0.08);
            this.bs[k] = big; this.bs[k + 1] = 0.008 + rnd() * 0.012; this.bs[k + 2] = big * (0.35 + rnd() * 0.6);
            this.bLife[i] = 1e-4; this.bMax[i] = 1.9 + rnd() * 1.3; this.bFloor[i] = floor + this.bs[k + 1] / 2 + 0.012;
            this.bits.setColorAt(i, pick < 0.5 || !own ? CARBON : pick < 0.86 || !other ? own : other);
        }
        this.bits.instanceColor.needsUpdate = true; this.bitsLive = Math.max(this.bitsLive, 1); this.bits.visible = true;
        // a little smoke and dust where they met
        const puffs = this.level > 1 ? 2 + Math.round(sev * 2) : 1 + Math.round(sev);
        for (let p = 0; p < puffs; p++) this.puff(x + (rnd() - 0.5) * 0.6, floor + 0.35 + rnd() * 0.3, z + (rnd() - 0.5) * 0.6, vx * 0.5, vz * 0.5, 0.55 + sev * 0.35, 0.16 + sev * 0.14, 0.9);
    }

    // every frame (it does nothing at all while nothing is in the air)
    update(dt) {
        if (this.bitsLive) {
            let live = 0; const P = this.bp, V = this.bv, R = this.br, W = this.bw, S = this.bs;
            for (let i = 0; i < BITS; i++) {
                if (!(this.bLife[i] > 0)) continue;
                const k = i * 3, t = this.bLife[i] += dt, left = this.bMax[i] - t;
                if (left <= 0) { this.bLife[i] = 0; this.m4.makeScale(0, 0, 0); this.bits.setMatrixAt(i, this.m4); continue; }
                live++;
                V[k + 1] -= 16 * dt;
                P[k] += V[k] * dt; P[k + 1] += V[k + 1] * dt; P[k + 2] += V[k + 2] * dt;
                R[k] += W[k] * dt; R[k + 1] += W[k + 1] * dt; R[k + 2] += W[k + 2] * dt;
                if (P[k + 1] < this.bFloor[i]) {
                    P[k + 1] = this.bFloor[i];
                    if (V[k + 1] < -1.2) { V[k + 1] *= -0.4; V[k] *= 0.7; V[k + 2] *= 0.7; W[k] *= 0.6; W[k + 1] *= 0.6; W[k + 2] *= 0.6; }   // a bounce
                    else { V[k + 1] = 0; const f = Math.max(0, 1 - dt * 3.2); V[k] *= f; V[k + 2] *= f; W[k] *= f; W[k + 1] *= f; W[k + 2] *= f; }   // sliding to a stop
                }
                const o = left < BIT_FADE ? left / BIT_FADE : 1;
                this.e.set(R[k], R[k + 1], R[k + 2]); this.q.setFromEuler(this.e);
                this.v.set(P[k], P[k + 1], P[k + 2]); this.s.set(S[k] * o, S[k + 1] * o, S[k + 2] * o);
                this.m4.compose(this.v, this.q, this.s); this.bits.setMatrixAt(i, this.m4);
            }
            this.bits.instanceMatrix.needsUpdate = true;
            this.bitsLive = live; if (!live) this.bits.visible = false;
        }
        if (this.puffsLive) {
            let live = 0; const P = this.pp, V = this.pv, drag = Math.max(0, 1 - dt * 1.8);
            for (let i = 0; i < PUFFS; i++) {
                if (!(this.pLife[i] > 0)) continue;
                const k = i * 3, t = (this.pLife[i] += dt) / this.pMax[i];
                if (t >= 1) { this.pLife[i] = 0; this.fade[i] = 0; continue; }
                live++;
                P[k] += V[k] * dt; P[k + 1] += V[k + 1] * dt; P[k + 2] += V[k + 2] * dt; V[k] *= drag; V[k + 2] *= drag;
                this.fade[i] = this.pA[i] * Math.min(1, t * 8) * (1 - t) * (1 - t);
            }
            this.fadeAttr.needsUpdate = true;
            this.puffsLive = live; if (!live) this.smoke.visible = false; else this.smoke.material.color.setRGB(0.74 * this.tone, 0.75 * this.tone, 0.77 * this.tone);   // (a soft grey: white would glow)
        }
    }
    // turn the smoke to face a camera (called for each view just before it is drawn: with two players, once each)
    face(camera) {
        if (!this.puffsLive) return;
        const P = this.pp, q = camera.quaternion;
        for (let i = 0; i < PUFFS; i++) {
            if (!(this.pLife[i] > 0)) { this.s.set(0, 0, 0); this.v.set(0, -1000, 0); }
            else { const k = i * 3, t = this.pLife[i] / this.pMax[i], sz = this.pSize[i * 2] + this.pSize[i * 2 + 1] * t; this.v.set(P[k], P[k + 1], P[k + 2]); this.s.set(sz, sz, 1); }
            this.m4.compose(this.v, q, this.s); this.smoke.setMatrixAt(i, this.m4);
        }
        this.smoke.instanceMatrix.needsUpdate = true;
    }
    // sweep everything away (a new race, a replay starting again)
    clear() {
        this.bLife.fill(0); this.pLife.fill(0); this.fade.fill(0); this.fadeAttr.needsUpdate = true;
        this.m4.makeScale(0, 0, 0);
        for (let i = 0; i < BITS; i++) this.bits.setMatrixAt(i, this.m4);
        for (let i = 0; i < PUFFS; i++) this.smoke.setMatrixAt(i, this.m4);
        this.bits.instanceMatrix.needsUpdate = this.smoke.instanceMatrix.needsUpdate = true;
        this.bitsLive = this.puffsLive = 0; this.bits.visible = this.smoke.visible = false;
    }
    // testing only: how many are in the air
    count() { let b = 0, p = 0; for (let i = 0; i < BITS; i++) if (this.bLife[i] > 0) b++; for (let i = 0; i < PUFFS; i++) if (this.pLife[i] > 0) p++; return { bits: b, puffs: p, shown: [this.bits.visible, this.smoke.visible] }; }
}
