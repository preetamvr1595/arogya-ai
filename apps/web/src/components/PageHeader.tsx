import type { ReactNode } from "react";
import WavyHeader from "./WavyHeader";

export default function PageHeader({
  title,
  subtitle,
  back = true,
  right,
  badge,
  children,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
  badge?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <WavyHeader title={title} subtitle={subtitle} back={back} right={right} badge={badge}>
      {children}
    </WavyHeader>
  );
}
