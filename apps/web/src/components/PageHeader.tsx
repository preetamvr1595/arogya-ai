import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { ReactNode } from "react";

export default function PageHeader({ title, subtitle, back = true, right, children }: { title: string; subtitle?: string; back?: boolean; right?: ReactNode; children?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="header-wave bg-primary px-5 pb-7 pt-5 text-white">
      <div className="relative z-10 flex items-center gap-3">
        {back && <button onClick={() => nav(-1)} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full bg-white/20"><ArrowLeft size={20} /></button>}
        <div className="min-w-0 flex-1"><h1 className="truncate text-xl font-bold">{title}</h1>{subtitle && <p className="truncate text-sm text-white/90">{subtitle}</p>}</div>
        {right}
      </div>
      {children && <div className="relative z-10 mt-4">{children}</div>}
    </header>
  );
}
