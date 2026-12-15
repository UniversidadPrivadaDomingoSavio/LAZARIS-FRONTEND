import { LayoutGrid } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mx-auto flex w-full max-w-[1180px] items-center justify-center gap-2 px-1 py-5 text-xs font-medium text-slate-500 md:justify-start md:py-6">
      <LayoutGrid aria-hidden="true" size={17} strokeWidth={2.3} />
      <strong className="font-extrabold tracking-[0.09em] text-slate-600">
        LAZARIS
      </strong>
      <span className="ml-1 border-l border-slate-300 pl-3">
        © {new Date().getFullYear()}
      </span>
    </footer>
  );
}
