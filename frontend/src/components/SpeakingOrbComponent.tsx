import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { SpeakingOrbElement } from "../speaking-orb";

export type OrbVisualState = "listening" | "thinking" | "searching" | "speaking" | "done";

export interface SpeakingOrbHandle {
  say: (
    text: string,
    opts?: {
      voice?: SpeechSynthesisVoice;
      audio?: HTMLAudioElement;
      words?: Array<{ w: string; start: number; end: number }>;
    }
  ) => void;
  listen: () => Promise<() => void>;
  stopListen: () => void;
  setState: (state: OrbVisualState) => void;
  element: SpeakingOrbElement | null;
}

export interface SpeakingOrbProps {
  state?: OrbVisualState;
  rest?: OrbVisualState;
  level?: number;
  particles?: number;
  mini?: boolean;
  className?: string;
  onClick?: () => void;
  onEnd?: () => void;
}

const SpeakingOrbComponent = forwardRef<SpeakingOrbHandle, SpeakingOrbProps>(
  (
    {
      state = "listening",
      rest = "listening",
      level = 0.35,
      particles,
      mini = false,
      className = "",
      onClick,
      onEnd,
    },
    ref
  ) => {
    const orbRef = useRef<SpeakingOrbElement | null>(null);
    const stopMicRef = useRef<(() => void) | null>(null);

    // Imperative API for parent
    useImperativeHandle(ref, () => ({
      say: (text: string, opts) => {
        if (orbRef.current && typeof orbRef.current.say === "function") {
          orbRef.current.setAttribute("rest", rest);
          orbRef.current.say(text, opts);
        }
      },
      listen: async () => {
        if (orbRef.current && typeof orbRef.current.listen === "function") {
          try {
            const stop = await orbRef.current.listen();
            stopMicRef.current = stop;
            return stop;
          } catch (err) {
            console.warn("speaking-orb listen() mic error:", err);
            throw err;
          }
        }
        return () => {};
      },
      stopListen: () => {
        if (stopMicRef.current) {
          stopMicRef.current();
          stopMicRef.current = null;
        }
      },
      setState: (s: OrbVisualState) => {
        if (orbRef.current) {
          orbRef.current.state = s;
        }
      },
      element: orbRef.current,
    }));

    // Keep orb.state synced with state prop
    useEffect(() => {
      if (orbRef.current) {
        orbRef.current.state = state;
      }
    }, [state]);

    // Handle end event when speaking completes
    useEffect(() => {
      const el = orbRef.current;
      if (!el) return;
      const handleEnd = () => {
        onEnd?.();
      };
      el.addEventListener("end", handleEnd);
      return () => {
        el.removeEventListener("end", handleEnd);
      };
    }, [onEnd]);

    // Cleanup mic on unmount
    useEffect(() => {
      return () => {
        if (stopMicRef.current) {
          stopMicRef.current();
          stopMicRef.current = null;
        }
      };
    }, []);

    // Sizing styles
    const containerStyle: React.CSSProperties = mini
      ? {
          width: "130px",
          height: "130px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto",
        }
      : {
          width: "min(100%, 420px)",
          margin: "0 auto",
          position: "relative",
        };

    return (
      <div
        className={`speaking-orb-wrapper cursor-pointer select-none transition-transform active:scale-[0.98] ${className}`}
        style={containerStyle}
        onClick={onClick}
      >
        <speaking-orb
          ref={orbRef as any}
          state={state}
          rest={rest}
          level={level}
          {...(particles ? { particles } : {})}
          style={{ width: "100%", height: "100%" }}
        />
      </div>
    );
  }
);

SpeakingOrbComponent.displayName = "SpeakingOrbComponent";

export default SpeakingOrbComponent;
