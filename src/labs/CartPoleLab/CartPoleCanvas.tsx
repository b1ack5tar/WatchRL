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

  const W = 640;
  const H = 290;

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

    const trackY = 228;
    const trackLeft = 56;
    const trackRight = W - 56;
    const trackW = trackRight - trackLeft;
    const pxPerMeter = trackW / (xThreshold * 2);
    const cartX = W / 2 + x * pxPerMeter;
    const cartW = 68;
    const cartH = 30;
    const cartY = trackY - cartH / 2 - 9;

    const polePx = 128;
    const pivotX = cartX;
    const pivotY = cartY - cartH / 2 + 4;
    const tipX = pivotX + Math.sin(theta) * polePx;
    const tipY = pivotY - Math.cos(theta) * polePx;

    tipTrailRef.current.push({ x: tipX, y: tipY });
    if (tipTrailRef.current.length > 26) tipTrailRef.current.shift();

    ctx.save();
    ctx.scale(dpr, dpr);

    // Paper canvas background
    ctx.fillStyle = '#FAF8F4';
    ctx.fillRect(0, 0, W, H);

    // Subtle danger boundary zones at left/right track ends
    ctx.fillStyle = 'rgba(225, 29, 72, 0.05)';
    ctx.fillRect(0, 0, trackLeft, H);
    ctx.fillRect(trackRight, 0, W - trackRight, H);

    // Vertical boundary guides
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.35)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(trackLeft, 34);
    ctx.lineTo(trackLeft, trackY + 14);
    ctx.moveTo(trackRight, 34);
    ctx.lineTo(trackRight, trackY + 14);
    ctx.stroke();
    ctx.setLineDash([]);

    // Center line
    ctx.strokeStyle = '#E5E0D5';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 2, 42);
    ctx.lineTo(W / 2, trackY);
    ctx.stroke();

    // Precision engineering rail
    ctx.strokeStyle = '#C8C0B2';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(trackLeft - 14, trackY);
    ctx.lineTo(trackRight + 14, trackY);
    ctx.stroke();

    // Ruler ticks along track
    ctx.fillStyle = '#8A8277';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let m = -2; m <= 2; m++) {
      const tx = W / 2 + m * pxPerMeter;
      ctx.strokeStyle = '#B8B0A4';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx, trackY + 3);
      ctx.lineTo(tx, trackY + 10);
      ctx.stroke();
      ctx.fillText(`${m === 0 ? '0' : `${m > 0 ? '+' : ''}${m}m`}`, tx, trackY + 23);
    }

    // ±12° Balance Protractor Arc centered at pivot
    const angleRatio = Math.min(1, Math.abs(theta) / thetaThresholdRad);
    const arcR = 54;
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
        ? 'rgba(15, 118, 110, 0.09)'
        : angleRatio < 0.82
          ? 'rgba(245, 158, 11, 0.14)'
          : 'rgba(225, 29, 72, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 25, 23, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Pole tip motion trail
    if (tipTrailRef.current.length > 2) {
      for (let i = 1; i < tipTrailRef.current.length; i++) {
        const p0 = tipTrailRef.current[i - 1];
        const p1 = tipTrailRef.current[i];
        const alpha = (i / tipTrailRef.current.length) * 0.4;
        ctx.strokeStyle = `rgba(15, 118, 110, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }

    // Thrust Force Vector Arrow (shows which direction the neural net pushed!)
    const pushDir = telemetry.action === 1 ? 1 : -1;
    const thrustColor = telemetry.wasExploration ? '#D97706' : '#0F766E';
    const arrowStartX = cartX + pushDir * (cartW / 2 + 5);
    const arrowEndX = arrowStartX + pushDir * 28;
    ctx.strokeStyle = thrustColor;
    ctx.fillStyle = thrustColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(arrowStartX, cartY);
    ctx.lineTo(arrowEndX, cartY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(arrowEndX + pushDir * 3, cartY);
    ctx.lineTo(arrowEndX - pushDir * 6, cartY - 5.5);
    ctx.lineTo(arrowEndX - pushDir * 6, cartY + 5.5);
    ctx.closePath();
    ctx.fill();

    // Cart wheels
    const drawWheel = (wx: number) => {
      const wy = trackY - 7;
      ctx.beginPath();
      ctx.arc(wx, wy, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#292524';
      ctx.fill();
      ctx.strokeStyle = '#FAF8F4';
      ctx.lineWidth = 1.4;
      const sx = Math.cos(wheelAngleRef.current) * 4.5;
      const sy = Math.sin(wheelAngleRef.current) * 4.5;
      ctx.beginPath();
      ctx.moveTo(wx - sx, wy - sy);
      ctx.lineTo(wx + sx, wy + sy);
      ctx.stroke();
    };
    drawWheel(cartX - 20);
    drawWheel(cartX + 20);

    // Cart Chassis
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.roundRect(cartX - cartW / 2, cartY - cartH / 2, cartW, cartH, 7);
    ctx.fill();
    // Subtle top metallic highlight
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(cartX - cartW / 2 + 6, cartY - cartH / 2 + 3, cartW - 12, 3);

    // Pole Shaft
    const poleColor =
      angleRatio < 0.55 ? '#0F766E' : angleRatio < 0.82 ? '#D97706' : '#E11D48';
    ctx.strokeStyle = poleColor;
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Inner bright pole highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Pivot pin
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#FAF8F4';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#1C1917';
    ctx.stroke();

    // Pole tip mass
    ctx.beginPath();
    ctx.arc(tipX, tipY, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#1C1917';
    ctx.fill();

    // Interactive Wind / Poke Impulse Graphic
    if (Math.abs(telemetry.lastImpulse) > 0.06) {
      const dir = telemetry.lastImpulse > 0 ? 1 : -1;
      const alpha = Math.min(1, Math.abs(telemetry.lastImpulse));
      const midX = (pivotX + tipX) / 2;
      const midY = (pivotY + tipY) / 2;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#D97706';
      ctx.fillStyle = '#D97706';
      ctx.lineWidth = 3;
      const startX = midX - dir * 56;
      const endX = midX - dir * 12;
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
      ctx.fillText('POKE!', startX - dir * 6, midY + 4);
      ctx.restore();
    }

    // Top-left live telemetry HUD
    const deg = (theta * 180) / Math.PI;
    ctx.fillStyle = '#57534E';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`θ = ${deg >= 0 ? '+' : ''}${deg.toFixed(1)}°`, 16, 22);
    ctx.fillText(`x = ${x >= 0 ? '+' : ''}${x.toFixed(2)}m`, 112, 22);

    // Top-right survival progress bar
    const barW = 140;
    const barX = W - barW - 16;
    const barY = 12;
    const prog = Math.min(1, telemetry.currentEpSteps / maxSteps);
    ctx.fillStyle = '#E8E3D9';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, 10, 5);
    ctx.fill();
    ctx.fillStyle = prog >= 0.4 ? '#0F766E' : '#1D4ED8';
    ctx.beginPath();
    ctx.roundRect(barX, barY, Math.max(4, barW * prog), 10, 5);
    ctx.fill();
    ctx.fillStyle = '#57534E';
    ctx.textAlign = 'right';
    ctx.fillText(`${telemetry.currentEpSteps} / ${maxSteps}`, barX - 8, 21);

    ctx.restore();
  }, [telemetry]);

  return <canvas ref={canvasRef} className="cartpole-canvas" style={{ maxWidth: W }} />;
};
