// Supercar Legends: speed effects for the race. Sparks, tyre smoke and dust, speed lines, camera shake.
// Everything uses small reusable pools, so nothing is created while racing and the tablet stays smooth.
import * as THREE from './lib/three.module.min.js';

function softDot(inner, outer) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, inner); g.addColorStop(1, outer);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
}

export class Effects {
    constructor(scene, overlay) {
        this.scene = scene;
        this.overlay = overlay; this.ctx2d = overlay.getContext('2d');
        // smoke and dust: soft sprites that grow and fade
        this.puffs = [];
        const smokeTex = softDot('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)');
        for (let i = 0; i < 90; i++) {   // (enough for spray behind several cars in the rain)
            const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 }));
            s.visible = false; scene.add(s); this.puffs.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, grow: 1 });
        }
        this.puffIdx = 0;
        // sparks: bright points with gravity
        this.SPARKS = 160;
        const g = new THREE.BufferGeometry();
        this.sparkPos = new Float32Array(this.SPARKS * 3); this.sparkVel = new Float32Array(this.SPARKS * 3); this.sparkLife = new Float32Array(this.SPARKS);
        g.setAttribute('position', new THREE.BufferAttribute(this.sparkPos, 3));
        this.sparks = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffc04a, size: 0.22, map: softDot('rgba(255,240,200,1)', 'rgba(255,140,0,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        this.sparks.frustumCulled = false; scene.add(this.sparks);
        this.sparkIdx = 0;
        for (let i = 0; i < this.SPARKS; i++) this.sparkPos[i * 3 + 1] = -100;
        // speed lines
        this.lines = Array.from({ length: 46 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), speed: 0.6 + Math.random() * 0.8 }));
        this.shake = 0; this.still = false;
        this.enabled = true;
    }
    // a burst of sparks at a point, flying away from 'dir'
    sparksAt(x, y, z, dirX, dirZ, count = 24) {
        if (!this.enabled) return;
        for (let n = 0; n < count; n++) {
            const i = this.sparkIdx = (this.sparkIdx + 1) % this.SPARKS;
            this.sparkPos.set([x, y, z], i * 3);
            const sp = 4 + Math.random() * 7, side = (Math.random() - 0.5) * 6;
            this.sparkVel.set([dirX * sp - dirZ * side, 2 + Math.random() * 4, dirZ * sp + dirX * side], i * 3);
            this.sparkLife[i] = 0.35 + Math.random() * 0.4;
        }
        this.shake = Math.max(this.shake, 0.35);
    }
    // one puff of tyre smoke (grey-white) or dust (brown)
    puff(x, z, kind, vx = 0, vz = 0) {
        if (!this.enabled) return;
        const p = this.puffs[this.puffIdx = (this.puffIdx + 1) % this.puffs.length];
        p.s.position.set(x, (this.baseY || 0) + 0.4, z); p.s.visible = true;
        p.s.material.color.set({ dust: 0xb59a6a, spray: 0xc3cad3, powder: 0xffffff }[kind] || 0xe6e8ec);
        p.life = 0; p.max = { dust: 1.1, spray: 0.55, powder: 0.8 }[kind] || 0.9; p.grow = { dust: 3.5, spray: 3.2, powder: 3.0 }[kind] || 2.6;
        p.vx = vx * 0.2 + (Math.random() - 0.5); p.vy = 0.6 + Math.random() * 0.5; p.vz = vz * 0.2 + (Math.random() - 0.5);
        p.s.scale.setScalar(0.8);
    }
    bump(amount) { this.shake = Math.max(this.shake, amount); }
    update(dt) {
        for (const p of this.puffs) {
            if (!p.s.visible) continue;
            p.life += dt; const t = p.life / p.max;
            if (t >= 1) { p.s.visible = false; continue; }
            p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
            p.s.scale.setScalar(0.8 + t * p.grow);
            p.s.material.opacity = 0.55 * (1 - t);
        }
        let any = false;
        for (let i = 0; i < this.SPARKS; i++) {
            if (this.sparkLife[i] <= 0) continue;
            any = true; this.sparkLife[i] -= dt;
            const k = i * 3;
            this.sparkVel[k + 1] -= 18 * dt;
            this.sparkPos[k] += this.sparkVel[k] * dt; this.sparkPos[k + 1] += this.sparkVel[k + 1] * dt; this.sparkPos[k + 2] += this.sparkVel[k + 2] * dt;
            if (this.sparkPos[k + 1] < 0.02) { this.sparkPos[k + 1] = 0.02; this.sparkVel[k + 1] *= -0.3; }
            if (this.sparkLife[i] <= 0) this.sparkPos[k + 1] = -100;
        }
        if (any || this.sparksWere) this.sparks.geometry.attributes.position.needsUpdate = true;
        this.sparksWere = any;
        this.shake = Math.max(0, this.shake - dt * 1.6);
    }
    // camera shake offset (small, and only when something happens or at very high speed)
    shakeOffset(speedFrac, t) {
        const s = this.still ? 0 : this.shake * 0.25 + Math.max(0, speedFrac - 0.8) * 0.05;   // (still: "Camera shake: Off" in Settings)
        return [Math.sin(t * 61) * s, Math.sin(t * 47 + 1) * s * 0.7];
    }
    // speed lines drawn on a 2D layer over the 3D view, getting stronger with speed (and with slipstream)
    // (view: { x, y, w, h }, one driver's part of the screen in a two-player race; left out, the whole screen)
    drawSpeedLines(speedFrac, boost, dt, view = null) {
        const c = this.overlay, x = this.ctx2d;
        const W = c.clientWidth, H = c.clientHeight;
        if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
        const vx = view ? view.x : 0, vy = view ? view.y : 0, w = view ? view.w : W, h = view ? view.h : H;
        x.clearRect(vx, vy, w, h);
        const strength = Math.max(0, (speedFrac - 0.55) / 0.45) + (boost ? 0.5 : 0);
        if (!this.enabled || strength <= 0) return;
        const cx = vx + w / 2, cy = vy + h * 0.42, R = Math.hypot(w, h) / 2;
        x.lineCap = 'round';
        if (view) { x.save(); x.beginPath(); x.rect(vx, vy, w, h); x.clip(); dt *= 0.5; }   // (kept inside that part; the lines are shared, so each view moves them half as far)
        for (const l of this.lines) {
            l.r += dt * l.speed * (1.2 + strength * 2.5);
            if (l.r > 1) { l.r = 0.25 + Math.random() * 0.2; l.a = Math.random() * Math.PI * 2; }
            const r0 = R * l.r, r1 = r0 + R * (0.05 + 0.12 * strength) * l.speed;
            x.strokeStyle = boost ? `rgba(0,229,255,${0.35 * Math.min(1, strength)})` : `rgba(255,255,255,${0.28 * Math.min(1, strength)})`;
            x.lineWidth = 1.5 + l.speed * 1.5;
            x.beginPath(); x.moveTo(cx + Math.cos(l.a) * r0, cy + Math.sin(l.a) * r0 * 0.7); x.lineTo(cx + Math.cos(l.a) * r1, cy + Math.sin(l.a) * r1 * 0.7); x.stroke();
        }
        if (view) x.restore();
    }
    // in the chase cameras in the rain, now and then a drop lands on the 'camera lens' and fades away (call after drawSpeedLines)
    lensDrops(dt, raining) {
        this.lens = this.lens || [];
        if (raining && this.enabled && Math.random() < dt * 0.9 && this.lens.length < 6) this.lens.push({ x: Math.random(), y: Math.random() * 0.7, r: 14 + Math.random() * 26, life: 0, max: 2.5 + Math.random() * 2 });
        const c = this.overlay, x = this.ctx2d, w = c.clientWidth, h = c.clientHeight;
        for (let i = this.lens.length - 1; i >= 0; i--) {
            const d = this.lens[i]; d.life += dt; if (d.life > d.max) { this.lens.splice(i, 1); continue; }
            const a = Math.min(1, d.life * 6) * (1 - d.life / d.max), cx = d.x * w, cy = d.y * h + d.life * 6;
            const g = x.createRadialGradient(cx - d.r * 0.25, cy - d.r * 0.3, 0, cx, cy, d.r);
            g.addColorStop(0, `rgba(255,255,255,${0.55 * a})`); g.addColorStop(0.6, `rgba(210,222,235,${0.2 * a})`); g.addColorStop(0.92, `rgba(40,50,65,${0.4 * a})`); g.addColorStop(1, 'rgba(40,50,65,0)');
            x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, d.r, d.r * 1.08, 0, 0, Math.PI * 2); x.fill();
        }
    }
    clear() {
        this.lens = [];
        for (const p of this.puffs) p.s.visible = false;
        this.sparkLife.fill(0); for (let i = 0; i < this.SPARKS; i++) this.sparkPos[i * 3 + 1] = -100;
        this.sparks.geometry.attributes.position.needsUpdate = true;
        this.ctx2d.clearRect(0, 0, this.overlay.width, this.overlay.height);
    }
}
