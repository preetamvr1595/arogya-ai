import { useEffect, useRef } from "react";
import type { Phase } from "../stores/session";

export type OrbState = Phase | "camera" | "analysing" | "searching" | "emergency";

interface ParticleVoiceOrbProps {
  phase: OrbState;
  mini?: boolean;
  onClick?: () => void;
}

export default function ParticleVoiceOrb({ phase, mini = false, onClick }: ParticleVoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    const width = (canvas.width = mini ? 140 : 280);
    const height = (canvas.height = mini ? 140 : 280);
    const cx = width / 2;
    const cy = height / 2;
    const baseRadius = mini ? 42 : 88;

    // Generate 3D spherical particle cluster
    const count = mini ? 65 : 160;
    const particles: { theta: number; phi: number; speed: number; size: number; hue: number }[] = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        theta: Math.random() * Math.PI * 2,
        phi: Math.acos(Math.random() * 2 - 1),
        speed: 0.008 + Math.random() * 0.012,
        size: mini ? Math.random() * 2 + 1.2 : Math.random() * 3 + 1.8,
        hue: Math.random() > 0.4 ? 195 : Math.random() > 0.5 ? 160 : 250, // Cyan, Emerald, Violet
      });
    }

    let angleX = 0;
    let angleY = 0;
    let pulse = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      pulse += phase === "speaking" ? 0.09 : phase === "listening" ? 0.06 : phase === "analysing" ? 0.08 : 0.03;
      const pulseMod = Math.sin(pulse) * (phase === "speaking" ? 14 : phase === "listening" ? 9 : phase === "analysing" ? 6 : 4);
      const currentRadius = baseRadius + pulseMod;

      // Rotation velocity depends on state
      const rotSpeed = phase === "thinking" || phase === "analysing"
        ? 0.035
        : phase === "listening"
        ? 0.018
        : phase === "emergency"
        ? 0.025
        : 0.008;
      angleX += rotSpeed * 0.7;
      angleY += rotSpeed;

      // Ambient radial glow behind particles
      const grad = ctx.createRadialGradient(cx, cy, 5, cx, cy, currentRadius * 1.35);
      if (phase === "emergency") {
        grad.addColorStop(0, "rgba(239, 68, 68, 0.55)");
        grad.addColorStop(0.5, "rgba(185, 28, 28, 0.25)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else if (phase === "analysing") {
        grad.addColorStop(0, "rgba(139, 92, 246, 0.6)");
        grad.addColorStop(0.5, "rgba(6, 182, 212, 0.3)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else if (phase === "camera") {
        grad.addColorStop(0, "rgba(16, 185, 129, 0.55)");
        grad.addColorStop(0.5, "rgba(6, 182, 212, 0.25)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else if (phase === "speaking") {
        grad.addColorStop(0, "rgba(16, 185, 129, 0.45)");
        grad.addColorStop(0.5, "rgba(59, 130, 246, 0.2)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else if (phase === "listening") {
        grad.addColorStop(0, "rgba(6, 182, 212, 0.55)");
        grad.addColorStop(0.5, "rgba(99, 102, 241, 0.25)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else if (phase === "thinking") {
        grad.addColorStop(0, "rgba(245, 158, 11, 0.4)");
        grad.addColorStop(0.5, "rgba(139, 92, 246, 0.2)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        grad.addColorStop(0, "rgba(37, 99, 235, 0.35)");
        grad.addColorStop(0.6, "rgba(59, 130, 246, 0.12)");
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, currentRadius * 1.35, 0, Math.PI * 2);
      ctx.fill();

      // Sort particles by projected depth Z for natural 3D layering
      const projected = particles.map((p) => {
        p.theta += p.speed * (phase === "thinking" || phase === "analysing" ? 2.5 : 1);
        let x = currentRadius * Math.sin(p.phi) * Math.cos(p.theta);
        let y = currentRadius * Math.sin(p.phi) * Math.sin(p.theta);
        let z = currentRadius * Math.cos(p.phi);

        // In analysing state: particles contract toward concentric shell
        if (phase === "analysing") {
          x *= 0.85;
          y *= 0.85;
          z *= 0.85;
        }

        // Rotate around Y axis
        const cosY = Math.cos(angleY);
        const sinY = Math.sin(angleY);
        const x1 = x * cosY - z * sinY;
        const z1 = z * cosY + x * sinY;

        // Rotate around X axis
        const cosX = Math.cos(angleX);
        const sinX = Math.sin(angleX);
        const y2 = y * cosX - z1 * sinX;
        const z2 = z1 * cosX + y * sinX;

        // Depth perspective
        const depth = (z2 + baseRadius * 1.5) / (baseRadius * 3);
        const scale = 0.5 + depth * 0.7;

        return {
          px: cx + x1 * scale,
          py: cy + y2 * scale,
          depth,
          size: p.size * scale,
          hue: phase === "emergency" ? 0 : phase === "analysing" ? 270 : phase === "camera" ? 155 : p.hue,
        };
      });

      projected.sort((a, b) => a.depth - b.depth);

      // Draw particle connections / neural web for nearby particles in center
      if (!mini) {
        ctx.lineWidth = 0.6;
        for (let i = 0; i < projected.length; i += 2) {
          for (let j = i + 1; j < Math.min(i + 5, projected.length); j++) {
            const dx = projected[i].px - projected[j].px;
            const dy = projected[i].py - projected[j].py;
            const dist = Math.hypot(dx, dy);
            if (dist < 34) {
              const alpha = (1 - dist / 34) * 0.25 * projected[i].depth;
              ctx.strokeStyle = phase === "emergency"
                ? `rgba(248, 113, 113, ${alpha})`
                : phase === "analysing"
                ? `rgba(192, 132, 252, ${alpha})`
                : `rgba(147, 197, 253, ${alpha})`;
              ctx.beginPath();
              ctx.moveTo(projected[i].px, projected[i].py);
              ctx.lineTo(projected[j].px, projected[j].py);
              ctx.stroke();
            }
          }
        }
      }

      // Draw each particle with glow
      for (const p of projected) {
        const alpha = Math.max(0.25, Math.min(1, p.depth * 1.1));
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 65%, ${alpha})`;
        ctx.shadowColor = `hsla(${p.hue}, 100%, 70%, ${alpha * 0.8})`;
        ctx.shadowBlur = mini ? 4 : 8;
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Special aperture / wave rings
      if (phase === "speaking" || phase === "listening" || phase === "analysing" || phase === "camera") {
        const ringRadius = currentRadius * (1 + Math.sin(pulse * 1.8) * 0.15);
        ctx.beginPath();
        ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle =
          phase === "speaking"
            ? "rgba(52, 211, 153, 0.45)"
            : phase === "analysing"
            ? "rgba(168, 85, 247, 0.6)"
            : phase === "camera"
            ? "rgba(16, 185, 129, 0.5)"
            : "rgba(56, 189, 248, 0.5)";
        ctx.lineWidth = mini ? 1 : 1.8;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [phase, mini]);

  return (
    <div
      onClick={onClick}
      className={`relative inline-flex items-center justify-center ${mini ? "cursor-pointer" : ""}`}
      style={{ touchAction: "manipulation" }}
    >
      <canvas
        ref={canvasRef}
        width={mini ? 140 : 280}
        height={mini ? 140 : 280}
        className="drop-shadow-2xl transition-transform duration-300 active:scale-95"
      />
    </div>
  );
}
