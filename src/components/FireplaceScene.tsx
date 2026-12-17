import React, { useEffect, useRef, useState } from 'react';
import { getRoomById } from '../data/rooms';
import { FireIntensity, HearthMood, RoomId } from '../types';

interface FireplaceSceneProps {
  roomId: RoomId;
  intensity: FireIntensity;
  mood: HearthMood;
  snowfall: boolean;
  roomWarmth: number;
  treeLightsIntensity: number;
  fireExtinguished?: boolean;
  onStoke: () => void;
  onTreeWobble?: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
}

interface TreeSpark {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface TreeWobble {
  regionIndex: number;
  startTime: number;
}

interface FlameLayer {
  offsetX: number;
  phase: number;
  speed: number;
  heightScale: number;
  widthScale: number;
  hueOffset: number;
  opacity: number;
}

interface Snowflake {
  nx: number;
  ny: number;
  speedY: number;
  swayPhase: number;
  radius: number;
  opacity: number;
}

interface FairyLight {
  nx: number;
  ny: number;
  phase: number;
  speed: number;
  radius: number;
}

const IMAGE_ASPECT = 16 / 9;

export const FireplaceScene: React.FC<FireplaceSceneProps> = ({
  roomId,
  intensity,
  mood,
  snowfall,
  roomWarmth,
  treeLightsIntensity,
  fireExtinguished = false,
  onStoke,
  onTreeWobble,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [imageError, setImageError] = useState(false);

  const room = getRoomById(roomId);
  const settingsRef = useRef({
    room,
    intensity,
    mood,
    snowfall,
    roomWarmth,
    treeLightsIntensity,
    fireExtinguished,
  });
  settingsRef.current = {
    room,
    intensity,
    mood,
    snowfall,
    roomWarmth,
    treeLightsIntensity,
    fireExtinguished,
  };

  useEffect(() => {
    setImageError(false);
  }, [roomId]);

  const sparksRef = useRef<Spark[]>([]);
  const treeSparksRef = useRef<TreeSpark[]>([]);
  const treeWobblesRef = useRef<TreeWobble[]>([]);
  const stokePulseRef = useRef(0);

  const spawnBurst = (count: number) => {
    const { mood: activeMood } = settingsRef.current;
    const baseHue = activeMood === 'pine' ? 30 : activeMood === 'amber' ? 22 : 26;
    for (let i = 0; i < count; i++) {
      sparksRef.current.push({
        x: (Math.random() - 0.5) * 0.6,
        y: -0.02 + Math.random() * 0.12,
        vx: (Math.random() - 0.5) * 0.46,
        vy: -(0.42 + Math.random() * 0.88),
        life: 0,
        maxLife: 0.75 + Math.random() * 1.1,
        size: 1.3 + Math.random() * 2.2,
        hue: baseHue + Math.random() * 20,
      });
    }
  };

  const spawnTreeSparkles = (region: { minX: number; maxX: number; minY: number; maxY: number }) => {
    for (let i = 0; i < 18; i++) {
      treeSparksRef.current.push({
        nx: region.minX + Math.random() * (region.maxX - region.minX),
        ny: region.minY + Math.random() * (region.maxY - region.minY),
        vx: (Math.random() - 0.5) * 0.04,
        vy: 0.02 + Math.random() * 0.05,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.55,
        size: 1.8 + Math.random() * 2.4,
      });
    }
  };

  const handleSceneClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const vw = rect.width;
    const vh = rect.height;
    const containerAspect = vw / vh;
    const drawW = containerAspect > IMAGE_ASPECT ? vw : vh * IMAGE_ASPECT;
    const drawH = containerAspect > IMAGE_ASPECT ? vw / IMAGE_ASPECT : vh;
    const offsetX = (vw - drawW) * 0.5;
    const offsetY = (vh - drawH) * 0.5;

    const nx = (e.clientX - rect.left - offsetX) / drawW;
    const ny = (e.clientY - rect.top - offsetY) / drawH;

    // 1. Check interactive Christmas trees in the active room
    const regions = settingsRef.current.room.treeRegions;
    for (let i = 0; i < regions.length; i++) {
      const r = regions[i];
      if (nx >= r.minX - 0.02 && nx <= r.maxX + 0.02 && ny >= r.minY - 0.02 && ny <= r.maxY + 0.02) {
        treeWobblesRef.current = [
          ...treeWobblesRef.current.filter((w) => w.regionIndex !== i),
          { regionIndex: i, startTime: performance.now() },
        ];
        spawnTreeSparkles(r);
        onTreeWobble?.();
        return;
      }
    }

    // 2. Check firebox click (re-lights if extinguished, or stokes sparks)
    const fb = settingsRef.current.room.firebox;
    if (
      Math.abs(nx - fb.centerX) < fb.width * 0.9 &&
      ny > fb.baseY - fb.height * 1.3 &&
      ny < fb.baseY + fb.height * 0.4
    ) {
      stokePulseRef.current = 1;
      spawnBurst(24);
      onStoke();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const flameLayers: FlameLayer[] = Array.from({ length: 18 }, (_, i) => {
      const centerBias = 1 - Math.abs(i / 17 - 0.5) * 1.45;
      return {
        offsetX: (i / 17 - 0.5) * 0.68 + (Math.random() - 0.5) * 0.08,
        phase: Math.random() * Math.PI * 2,
        speed: 2.1 + Math.random() * 2.5,
        heightScale: 0.45 + Math.max(0.1, centerBias) * 0.52 + Math.random() * 0.16,
        widthScale: 0.24 + Math.random() * 0.18,
        hueOffset: (Math.random() - 0.5) * 14,
        opacity: 0.24 + Math.random() * 0.2,
      };
    });

    const snowflakes: Snowflake[] = Array.from({ length: 48 }, () => ({
      nx: Math.random(),
      ny: Math.random(),
      speedY: 0.06 + Math.random() * 0.1,
      swayPhase: Math.random() * Math.PI * 2,
      radius: 1 + Math.random() * 1.8,
      opacity: 0.28 + Math.random() * 0.55,
    }));

    const treeLights: FairyLight[] = Array.from({ length: 34 }, () => ({
      nx: Math.random(),
      ny: Math.random(),
      phase: Math.random() * Math.PI * 2,
      speed: 1.2 + Math.random() * 2.1,
      radius: 2 + Math.random() * 2.6,
    }));

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth;
      height = container.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animId = 0;
    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now / 1000;

      const {
        room: activeRoom,
        intensity: activeIntensity,
        mood: activeMood,
        snowfall: showSnow,
        roomWarmth: warmth,
        treeLightsIntensity: treeGlow,
        fireExtinguished: isExtinguished,
      } = settingsRef.current;

      const intensityFactor =
        activeIntensity === 'gentle' ? 0.65 : activeIntensity === 'cozy' ? 1.0 : 1.32;

      stokePulseRef.current = Math.max(0, stokePulseRef.current - dt * 1.6);
      const pulse = stokePulseRef.current;
      const effectiveIntensity = intensityFactor + pulse * 0.36;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const containerAspect = width / height;
      const drawW = containerAspect > IMAGE_ASPECT ? width : height * IMAGE_ASPECT;
      const drawH = containerAspect > IMAGE_ASPECT ? width / IMAGE_ASPECT : height;
      const offsetX = (width - drawW) * 0.5;
      const offsetY = (height - drawH) * 0.5;

      const toX = (nx: number) => offsetX + nx * drawW;
      const toY = (ny: number) => offsetY + ny * drawH;

      // Compute active tree wobbles (damped pendulum swing around base of each tapped tree)
      const wobbleAngles = new Map<number, number>();
      const activeWobbles: TreeWobble[] = [];
      for (const w of treeWobblesRef.current) {
        const age = (now - w.startTime) / 1000;
        if (age < 1.25) {
          activeWobbles.push(w);
          const angle = reducedMotion
            ? 0
            : Math.sin(age * 24) * Math.exp(-age * 3.1) * 0.075;
          wobbleAngles.set(w.regionIndex, angle);
        }
      }
      treeWobblesRef.current = activeWobbles;

      // Draw wobbling clipped tree slices directly from the room photograph
      const roomImg = imgRef.current;
      if (
        wobbleAngles.size > 0 &&
        roomImg &&
        roomImg.complete &&
        roomImg.naturalWidth > 0
      ) {
        for (const [regionIdx, angle] of wobbleAngles.entries()) {
          const region = activeRoom.treeRegions[regionIdx];
          if (!region || Math.abs(angle) < 0.0005) continue;

          const rx = toX(region.minX);
          const ry = toY(region.minY);
          const rw = (region.maxX - region.minX) * drawW;
          const rh = (region.maxY - region.minY) * drawH;
          const pivotX = rx + rw * 0.5;
          const pivotY = ry + rh * 0.94;

          const sx = region.minX * roomImg.naturalWidth;
          const sy = region.minY * roomImg.naturalHeight;
          const sw = (region.maxX - region.minX) * roomImg.naturalWidth;
          const sh = (region.maxY - region.minY) * roomImg.naturalHeight;

          // Subtle shadow mask behind the swinging tree silhouette
          ctx.save();
          const shadowGrad = ctx.createRadialGradient(
            pivotX,
            ry + rh * 0.55,
            rw * 0.1,
            pivotX,
            ry + rh * 0.55,
            Math.max(rw, rh) * 0.62
          );
          shadowGrad.addColorStop(0, 'rgba(10, 6, 4, 0.55)');
          shadowGrad.addColorStop(1, 'rgba(10, 6, 4, 0)');
          ctx.fillStyle = shadowGrad;
          ctx.fillRect(rx - rw * 0.1, ry - rh * 0.05, rw * 1.2, rh * 1.1);

          // Rotated tree slice with soft elliptical feather clip
          ctx.translate(pivotX, pivotY);
          ctx.rotate(angle);
          ctx.scale(1.03, 1.03);
          ctx.beginPath();
          ctx.ellipse(0, -rh * 0.44, rw * 0.48, rh * 0.5, 0, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(
            roomImg,
            sx,
            sy,
            sw,
            sh,
            -rw * 0.5,
            -rh * 0.94,
            rw,
            rh
          );
          ctx.restore();
        }
      }

      // 1. Snowfall inside room's windows
      if (showSnow) {
        for (const win of activeRoom.windows) {
          const winL = toX(win.left);
          const winT = toY(win.top);
          const winW = (win.right - win.left) * drawW;
          const winH = (win.bottom - win.top) * drawH;

          ctx.save();
          ctx.beginPath();
          ctx.rect(winL, winT, winW, winH);
          ctx.clip();

          for (const flake of snowflakes) {
            if (!reducedMotion) {
              flake.ny += flake.speedY * dt;
              if (flake.ny > 1.05) {
                flake.ny = -0.05;
                flake.nx = Math.random();
              }
            }
            const sway = Math.sin(t * 1.1 + flake.swayPhase) * 0.025;
            const fx = winL + ((flake.nx + sway + 1) % 1) * winW;
            const fy = winT + flake.ny * winH;

            ctx.fillStyle = `rgba(225, 240, 255, ${flake.opacity * 0.72})`;
            ctx.beginPath();
            ctx.arc(fx, fy, flake.radius * (drawW / 1440 + 0.4), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      const fb = activeRoom.firebox;
      const fireCenterX = toX(fb.centerX);
      const fireBaseY = toY(fb.baseY);
      const boxW = fb.width * drawW;
      const boxH = fb.height * drawH;

      // When extinguished by the sleep timer, mask out the photograph flames cleanly
      if (isExtinguished) {
        sparksRef.current = [];
        ctx.save();
        const ashMask = ctx.createRadialGradient(
          fireCenterX,
          fireBaseY - boxH * 0.32,
          boxW * 0.08,
          fireCenterX,
          fireBaseY - boxH * 0.28,
          Math.max(boxW, boxH) * 0.88
        );
        ashMask.addColorStop(0, 'rgba(10, 7, 6, 0.96)');
        ashMask.addColorStop(0.55, 'rgba(12, 8, 7, 0.86)');
        ashMask.addColorStop(0.85, 'rgba(14, 9, 7, 0.42)');
        ashMask.addColorStop(1, 'rgba(14, 9, 7, 0)');
        ctx.fillStyle = ashMask;
        ctx.beginPath();
        ctx.ellipse(
          fireCenterX,
          fireBaseY - boxH * 0.28,
          boxW * 0.78,
          boxH * 0.76,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }

      const flicker =
        1 +
        Math.sin(t * 6.8) * 0.04 +
        Math.sin(t * 12.9) * 0.025 +
        Math.cos(t * 3.9) * 0.03 +
        pulse * 0.15;

      const glowHue = activeMood === 'pine' ? 28 : activeMood === 'amber' ? 22 : 25;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      if (!isExtinguished) {
        // 2. Warm room hearth glow
        const roomGlowRadius = drawW * (0.44 + warmth * 0.16) * flicker;
        const roomGlow = ctx.createRadialGradient(
          fireCenterX,
          fireBaseY - boxH * 0.25,
          boxW * 0.1,
          fireCenterX,
          fireBaseY,
          roomGlowRadius
        );
        const glowAlpha = Math.min(0.45, (0.14 + warmth * 0.22) * effectiveIntensity);
        roomGlow.addColorStop(0, `hsla(${glowHue + 8}, 100%, 60%, ${glowAlpha})`);
        roomGlow.addColorStop(0.36, `hsla(${glowHue}, 94%, 46%, ${glowAlpha * 0.52})`);
        roomGlow.addColorStop(0.76, `hsla(${glowHue - 6}, 86%, 30%, ${glowAlpha * 0.14})`);
        roomGlow.addColorStop(1, 'hsla(20, 80%, 20%, 0)');
        ctx.fillStyle = roomGlow;
        ctx.fillRect(0, 0, width, height);

        // 3. Ember bed
        const emberBedGrad = ctx.createRadialGradient(
          fireCenterX,
          fireBaseY - boxH * 0.04,
          boxW * 0.04,
          fireCenterX,
          fireBaseY - boxH * 0.04,
          boxW * 0.56
        );
        emberBedGrad.addColorStop(0, `hsla(28, 100%, 66%, ${0.65 * effectiveIntensity})`);
        emberBedGrad.addColorStop(0.42, `hsla(14, 98%, 48%, ${0.42 * effectiveIntensity})`);
        emberBedGrad.addColorStop(1, 'hsla(8, 90%, 24%, 0)');
        ctx.fillStyle = emberBedGrad;
        ctx.beginPath();
        ctx.ellipse(
          fireCenterX,
          fireBaseY - boxH * 0.03,
          boxW * 0.52,
          boxH * 0.18,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        // 4. Soft feathered organic flames
        ctx.filter = `blur(${Math.max(2, Math.round(boxW * 0.024))}px)`;
        for (const tongue of flameLayers) {
          const wave = reducedMotion ? 0 : Math.sin(t * tongue.speed + tongue.phase);
          const wave2 = reducedMotion
            ? 0
            : Math.cos(t * (tongue.speed * 1.37) + tongue.phase * 1.6);

          const tx = fireCenterX + tongue.offsetX * boxW * 0.64 + wave * boxW * 0.04;
          const ty = fireBaseY - boxH * 0.04;
          const fH = boxH * tongue.heightScale * effectiveIntensity * (0.86 + wave2 * 0.14);
          const fW = boxW * tongue.widthScale * (0.9 + wave * 0.12);
          const tipX = tx + wave * fW * 0.52 + wave2 * fW * 0.24;
          const tipY = ty - fH;

          const flameGrad = ctx.createLinearGradient(tx, ty + fH * 0.08, tipX, tipY);
          const hue = glowHue + tongue.hueOffset;
          flameGrad.addColorStop(0, `hsla(${hue + 14}, 100%, 70%, 0)`);
          flameGrad.addColorStop(0.18, `hsla(${hue + 18}, 100%, 74%, ${tongue.opacity * 1.25})`);
          flameGrad.addColorStop(0.48, `hsla(${hue + 4}, 100%, 54%, ${tongue.opacity})`);
          flameGrad.addColorStop(0.82, `hsla(${hue - 8}, 96%, 44%, ${tongue.opacity * 0.45})`);
          flameGrad.addColorStop(1, `hsla(${hue - 14}, 90%, 34%, 0)`);

          ctx.fillStyle = flameGrad;
          ctx.beginPath();
          ctx.moveTo(tx, ty + fH * 0.05);
          ctx.bezierCurveTo(
            tx - fW * 0.62,
            ty - fH * 0.18,
            tipX - fW * 0.34,
            ty - fH * 0.68,
            tipX,
            tipY
          );
          ctx.bezierCurveTo(
            tipX + fW * 0.34,
            ty - fH * 0.66,
            tx + fW * 0.62,
            ty - fH * 0.18,
            tx,
            ty + fH * 0.05
          );
          ctx.closePath();
          ctx.fill();
        }
        ctx.filter = 'none';

        // 5. Floating sparks
        const targetSpawnRate =
          activeIntensity === 'gentle' ? 2.2 : activeIntensity === 'cozy' ? 5.5 : 11;
        if (!reducedMotion && Math.random() < targetSpawnRate * dt) {
          spawnBurst(1);
        }

        const nextSparks: Spark[] = [];
        for (const s of sparksRef.current) {
          s.life += dt;
          if (s.life >= s.maxLife) continue;
          s.x += (s.vx + Math.sin(t * 5 + s.y * 8) * 0.14) * dt;
          s.y += s.vy * dt * effectiveIntensity;
          s.vy -= 0.08 * dt;

          const progress = s.life / s.maxLife;
          const alpha = (1 - progress) * (0.85 + pulse * 0.15);
          const sx = fireCenterX + s.x * boxW * 0.65;
          const sy = fireBaseY + s.y * boxH * 1.1;

          const sparkGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.size * 2.1);
          sparkGrad.addColorStop(0, `hsla(${s.hue + 14}, 100%, 84%, ${alpha})`);
          sparkGrad.addColorStop(0.5, `hsla(${s.hue}, 100%, 58%, ${alpha * 0.58})`);
          sparkGrad.addColorStop(1, `hsla(${s.hue - 10}, 100%, 40%, 0)`);

          ctx.fillStyle = sparkGrad;
          ctx.beginPath();
          ctx.arc(sx, sy, s.size * 2.1, 0, Math.PI * 2);
          ctx.fill();

          nextSparks.push(s);
        }
        sparksRef.current = nextSparks;
      }

      // 6. Candles shimmer
      for (let i = 0; i < activeRoom.candles.length; i++) {
        const c = activeRoom.candles[i];
        const cx = toX(c.nx);
        const cy = toY(c.ny);
        const cFlicker = reducedMotion ? 1 : 0.85 + Math.sin(t * 6.5 + i * 1.9) * 0.15;
        const r = drawW * 0.015 * cFlicker;

        const cGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        cGrad.addColorStop(0, 'rgba(255, 240, 195, 0.52)');
        cGrad.addColorStop(0.5, 'rgba(255, 175, 75, 0.18)');
        cGrad.addColorStop(1, 'rgba(255, 140, 40, 0)');
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Twinkling Christmas tree lights (synced with wobble rotation if tree is wobbling)
      if (treeGlow > 0.02) {
        for (let rIdx = 0; rIdx < activeRoom.treeRegions.length; rIdx++) {
          const region = activeRoom.treeRegions[rIdx];
          const angle = wobbleAngles.get(rIdx) ?? 0;
          const pivotX = toX((region.minX + region.maxX) * 0.5);
          const pivotY = toY(region.minY + (region.maxY - region.minY) * 0.94);

          ctx.save();
          if (Math.abs(angle) >= 0.0005) {
            ctx.translate(pivotX, pivotY);
            ctx.rotate(angle);
            ctx.translate(-pivotX, -pivotY);
          }

          for (let i = 0; i < 16; i++) {
            const light = treeLights[(i * 7 + rIdx) % treeLights.length];
            const rx = region.minX + light.nx * (region.maxX - region.minX);
            const ry = region.minY + light.ny * (region.maxY - region.minY);
            const lx = toX(rx);
            const ly = toY(ry);
            const twinkle = reducedMotion
              ? 0.55
              : 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * light.speed + light.phase));
            const r = light.radius * (drawW / 1440) * (2.2 + treeGlow * 1.6);
            const lGrad = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
            lGrad.addColorStop(0, `rgba(255, 240, 195, ${twinkle * treeGlow * 0.72})`);
            lGrad.addColorStop(1, 'rgba(255, 200, 110, 0)');
            ctx.fillStyle = lGrad;
            ctx.beginPath();
            ctx.arc(lx, ly, r, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }
      }

      // 8. Golden sparkles when a Christmas tree is tapped/wobbled
      const nextTreeSparks: TreeSpark[] = [];
      for (const ts of treeSparksRef.current) {
        ts.life += dt;
        if (ts.life >= ts.maxLife) continue;
        ts.nx += ts.vx * dt;
        ts.ny += ts.vy * dt;
        const alpha = 1 - ts.life / ts.maxLife;
        const sx = toX(ts.nx);
        const sy = toY(ts.ny);
        const sGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, ts.size * 2.8);
        sGrad.addColorStop(0, `rgba(255, 245, 205, ${alpha})`);
        sGrad.addColorStop(0.5, `rgba(251, 191, 36, ${alpha * 0.65})`);
        sGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, ts.size * 2.8, 0, Math.PI * 2);
        ctx.fill();
        nextTreeSparks.push(ts);
      }
      treeSparksRef.current = nextTreeSparks;

      ctx.restore();
      ctx.restore();

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, []);

  const moodOverlayClass =
    mood === 'pine'
      ? 'bg-gradient-to-t from-amber-950/25 via-emerald-950/10 to-slate-950/25'
      : mood === 'amber'
      ? 'bg-gradient-to-t from-orange-950/35 via-amber-900/15 to-stone-950/20'
      : 'bg-gradient-to-t from-black/30 via-transparent to-black/15';

  return (
    <div
      ref={containerRef}
      onClick={handleSceneClick}
      className="fixed inset-0 w-full h-full overflow-hidden select-none cursor-default"
      aria-label={room.name.de}
    >
      {!imageError ? (
        <img
          ref={imgRef}
          key={room.id}
          src={room.imagePath}
          alt={room.name.de}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImageError(true)}
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none transition-opacity duration-500"
        />
      ) : (
        <div
          className="absolute inset-0 w-full h-full"
          style={{
            background:
              'radial-gradient(circle at 50% 72%, #7c2d12 0%, #431407 38%, #1c100b 75%, #0d0806 100%)',
          }}
        />
      )}

      <div
        className={`absolute inset-0 pointer-events-none transition-colors duration-700 ${moodOverlayClass}`}
        style={{ opacity: 0.42 + roomWarmth * 0.36 }}
      />

      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      <div
        className="absolute inset-x-0 bottom-0 h-36 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(10, 6, 4, 0.72) 0%, rgba(10, 6, 4, 0.22) 55%, rgba(10, 6, 4, 0) 100%)',
        }}
      />
    </div>
  );
};
