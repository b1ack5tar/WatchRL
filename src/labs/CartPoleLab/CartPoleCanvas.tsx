import React, { useEffect, useRef } from 'react';
import { CARTPOLE_CONSTANTS } from '../../rl/cartpole';
import type { CartPoleBrainTelemetry } from '../../rl/cartpoleAgents';

interface CartPoleCanvasProps {
  telemetry: CartPoleBrainTelemetry;
}

export const CartPoleCanvas: React.FC<CartPoleCanvasProps> = ({ telemetry }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tipTrailRef = useRef<{ x: number; y: number }[]>([]);
  const wheelAngleRef = useRef(0);
  const prevXRef = useRef(telemetry.state.x);
  const prevEpRef = useRef(telemetry.episode);

  const W = 660;
  const H = 304;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, theta } = telemetry.state;
    const { xThreshold, thetaThresholdRad, maxSteps } = CARTPOLE_CONSTANTS;

    if (prevEpRef.current !== telemetry.episode || telemetry.currentEpSteps <= 1) {
      tipTrailRef.current = [];
      prevEpRef.current = telemetry.episode;
    }

    const dx = x - prevXRef.current;
    wheelAngleRef.current += dx * 6.5;
    prevXRef.current = x;

    const trackY = 236;
    const trackLeft = 58;
    const trackRight = W - 58;
    const trackW = trackRight - trackLeft;
    const pxPerMeter = trackW / (xThreshold * 2);
    const cartX = W / 2 + x * pxPerMeter;
    const cartW = 72;
    const cartH = 30;
    const cartY = trackY - cartH / 2 - 10;

    const polePx = 132;
    const pivotX = cartX;
    const pivotY = cartY - cartH / 2 + 4;
    const tipX = pivotX + Math.sin(theta) * polePx;
    const tipY = pivotY - Math.cos(theta) * polePx;

    tipTrailRef.current.push({ x: tipX, y: tipY });
    if (tipTrailRef.current.length > 30) tipTrailRef.current.shift();

    ctx.save();
    ctx.scale(dpr, dpr);

    // Deep obsidian optical chamber backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#111620');
    bgGrad.addColorStop(1, '#0A0D13');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle dynamic spotlight tracking the cart
    const spot = ctx.createRadialGradient(cartX, pivotY - 20, 12, cartX, pivotY - 20, 190);
    spot.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
    spot.addColorStop(1, 'rgba(10, 13, 19, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);

    // Subtle danger boundary zones at left/right track ends
    ctx.fillStyle = 'rgba(244, 63, 94, 0.08)';
    ctx.fillRect(0, 0, trackLeft, H);
    ctx.fillRect(trackRight, 0, W - trackRight, H);

    // Vertical boundary lasers
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.42)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(trackLeft, 36);
    ctx.lineTo(trackLeft, trackY + 14);
    ctx.moveTo(trackRight, 36);
    ctx.lineTo(trackRight, trackY + 14);
    ctx.stroke();
    ctx.setLineDash([]);

    // Center reference axis
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 2, 42);
    ctx.lineTo(W / 2, trackY);
    ctx.stroke();

    // Precision metallic rail
    const railGrad = ctx.createLinearGradient(0, trackY - 2, 0, trackY + 3);
    railGrad.addColorStop(0, '#64748B');
    railGrad.addColorStop(0.5, '#334155');
    railGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = railGrad;
    ctx.beginPath();
    ctx.roundRect(trackLeft - 14, trackY - 2, trackW + 28, 5, 2.5);
    ctx.fill();

    // Millimeter & meter ruler ticks
    ctx.fillStyle = '#64748B';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let m = -2.0; m <= 2.01; m += 0.5) {
      const tx = W / 2 + m * pxPerMeter;
      const isWhole = Math.abs(m - Math.round(m)) < 0.01;
      ctx.strokeStyle = isWhole ? 'rgba(148, 163, 184, 0.45)' : 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx, trackY + 4);
      ctx.lineTo(tx, trackY + (isWhole ? 11 : 7));
      ctx.stroke();
      if (isWhole) {
        const label = m === 0 ? '0' : `${m > 0 ? '+' : ''}${Math.round(m)}m`;
        ctx.fillText(label, tx, trackY + 24);
      }
    }

    // Etched ±12° Protractor Arc centered on pivot
    const angleRatio = Math.min(1, Math.abs(theta) / thetaThresholdRad);
    const arcR = 58;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.arc(
      pivotX,
      pivotY,
      arcR,
      -Math.PI / 2 - thetaThresholdRad,
      -Math.PI / 2 + thetaThresholdRad,
    );
    ctx.closePath();
    ctx.fillStyle =
      angleRatio < 0.55
        ? 'rgba(16, 185, 129, 0.11)'
        : angleRatio < 0.82
          ? 'rgba(245, 158, 11, 0.16)'
          : 'rgba(244, 63, 94, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Vertical 0° hairline inside protractor
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(pivotX, pivotY - arcR - 6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Glowing Comet Motion Trail of Pole Tip
    if (tipTrailRef.current.length > 2) {
      for (let i = 1; i < tipTrailRef.current.length; i++) {
        const p0 = tipTrailRef.current[i - 1];
        const p1 = tipTrailRef.current[i];
        const ratio = i / tipTrailRef.current.length;
        ctx.strokeStyle = `rgba(52, 211, 153, ${(ratio * 0.55).toFixed(2)})`;
        ctx.lineWidth = 1.2 + ratio * 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    // Aerodynamic Directional Thrust Plume
    const pushDir = telemetry.action === 1 ? 1 : -1;
    const thrustColor = telemetry.wasExploration ? '#FBBF24' : '#34D399';
    const arrowStartX = cartX + pushDir * (cartW / 2 + 5);
    const arrowEndX = arrowStartX + pushDir * 30;

    // Soft thrust glow
    const plume = ctx.createLinearGradient(arrowStartX, cartY, arrowEndX + pushDir * 8, cartY);
    plume.addColorStop(0, telemetry.wasExploration ? 'rgba(251, 191, 36, 0.45)' : 'rgba(52, 211, 153, 0.45)');
    plume.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = plume;
    ctx.beginPath();
    ctx.moveTo(arrowStartX, cartY - 7);
    ctx.lineTo(arrowEndX + pushDir * 10, cartY);
    ctx.lineTo(arrowStartX, cartY + 7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = thrustColor;
    ctx.fillStyle = thrustColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(arrowStartX, cartY);
    ctx.lineTo(arrowEndX, cartY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(arrowEndX + pushDir * 4, cartY);
    ctx.lineTo(arrowEndX - pushDir * 5, cartY - 5);
    ctx.lineTo(arrowEndX - pushDir * 5, cartY + 5);
    ctx.closePath();
    ctx.fill();

    // Ground contact shadow beneath cart
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cartX, trackY + 2, cartW * 0.55, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Machined spoked wheels
    const drawWheel = (wx: number) => {
      const wy = trackY - 8;
      ctx.beginPath();
      ctx.arc(wx, wy, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      const sx = Math.cos(wheelAngleRef.current) * 5;
      const sy = Math.sin(wheelAngleRef.current) * 5;
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(wx - sx, wy - sy);
      ctx.lineTo(wx + sx, wy + sy);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wx, wy, 2, 0, Math.PI * 2);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
    };
    drawWheel(cartX - 21);
    drawWheel(cartX + 21);

    // Machined Brushed Aluminum / Slate Cart Chassis
    const cartGrad = ctx.createLinearGradient(cartX, cartY - cartH / 2, cartX, cartY + cartH / 2);
    cartGrad.addColorStop(0, '#3B4558');
    cartGrad.addColorStop(0.5, '#242B38');
    cartGrad.addColorStop(1, '#151A23');
    ctx.fillStyle = cartGrad;
    ctx.beginPath();
    ctx.roundRect(cartX - cartW / 2, cartY - cartH / 2, cartW, cartH, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Glowing status LED strip embedded on cart front
    ctx.fillStyle = thrustColor;
    ctx.beginPath();
    ctx.roundRect(cartX - 16, cartY + 2, 32, 3, 1.5);
    ctx.fill();

    // Luminous Pole Shaft
    const poleColor =
      angleRatio < 0.55 ? '#10B981' : angleRatio < 0.82 ? '#F59E0B' : '#F43F5E';
    const poleGlow =
      angleRatio < 0.55
        ? 'rgba(52, 211, 153, 0.32)'
        : angleRatio < 0.82
          ? 'rgba(251, 191, 36, 0.35)'
          : 'rgba(251, 113, 133, 0.42)';

    // Subtle outer glow on pole
    ctx.strokeStyle = poleGlow;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Main shaft
    ctx.strokeStyle = poleColor;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Specular metallic highlight ridge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Pivot hub
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#0F172A';
    ctx.stroke();

    // Glowing pole tip beacon
    const tipGlow = ctx.createRadialGradient(tipX, tipY, 2, tipX, tipY, 15);
    tipGlow.addColorStop(0, poleGlow);
    tipGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = tipGlow;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(tipX, tipY, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = poleColor;
    ctx.stroke();

    // Interactive Wind / Poke Shockwave Graphic
    if (Math.abs(telemetry.lastImpulse) > 0.06) {
      const dir = telemetry.lastImpulse > 0 ? 1 : -1;
      const alpha = Math.min(1, Math.abs(telemetry.lastImpulse));
      const midX = (pivotX + tipX) / 2;
      const midY = (pivotY + tipY) / 2;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#FBBF24';
      ctx.fillStyle = '#FBBF24';
      ctx.lineWidth = 2.8;
      const startX = midX - dir * 58;
      const endX = midX - dir * 14;
      ctx.beginPath();
      ctx.moveTo(startX, midY);
      ctx.lineTo(endX, midY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(endX + dir * 4, midY);
      ctx.lineTo(endX - dir * 7, midY - 6);
      ctx.lineTo(endX - dir * 7, midY + 6);
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = dir > 0 ? 'right' : 'left';
      ctx.fillText('IMPULSE', startX - dir * 7, midY + 4);
      ctx.restore();
    }

    // Top-left live optical HUD
    const deg = (theta * 180) / Math.PI;
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`θ ${deg >= 0 ? '+' : ''}${deg.toFixed(1)}°`, 16, 24);
    ctx.fillText(`x ${x >= 0 ? '+' : ''}${x.toFixed(2)}m`, 108, 24);

    // Top-right survival progress meter
    const barW = 144;
    const barX = W - barW - 16;
    const barY = 14;
    const prog = Math.min(1, telemetry.currentEpSteps / maxSteps);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 8, 4);
    ctx.fill();
    ctx.fillStyle = prog >= 0.4 ? '#34D399' : '#38BDF8';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(4, barW * prog), 8, 4);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.textAlign = 'right';
    ctx.fillText(`${telemetry.currentEpSteps} / ${maxSteps}`, barX - 10, 22);

    ctx.restore();
  }, [telemetry]);

  return <canvas ref={canvasRef} className="cartpole-canvas" style={{ maxWidth: W }} />;
};
