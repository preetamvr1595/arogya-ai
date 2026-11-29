import ArogyaOnboarding from "./ArogyaOnboarding";

interface ArogyaSplashProps {
  onEnter: (target?: "/" | "/talk") => void;
}

export default function ArogyaSplash({ onEnter }: ArogyaSplashProps) {
  return <ArogyaOnboarding onComplete={(target) => onEnter(target)} />;
}
