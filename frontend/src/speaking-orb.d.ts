import React from "react";

export interface SpeakingOrbElement extends HTMLElement {
  state: "listening" | "thinking" | "searching" | "speaking" | "done";
  level: number;
  particles: number;
  say(
    text: string,
    opts?: {
      voice?: SpeechSynthesisVoice;
      audio?: HTMLAudioElement;
      words?: Array<{ w: string; start: number; end: number }>;
    }
  ): Promise<void> | void;
  listen(): Promise<() => void>;
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "speaking-orb": React.DetailedHTMLProps<
        React.HTMLAttributes<SpeakingOrbElement> & {
          id?: string;
          state?: "listening" | "thinking" | "searching" | "speaking" | "done";
          level?: string | number;
          particles?: string | number;
          rest?: string;
          class?: string;
          style?: React.CSSProperties;
        },
        SpeakingOrbElement
      >;
    }
  }
}
