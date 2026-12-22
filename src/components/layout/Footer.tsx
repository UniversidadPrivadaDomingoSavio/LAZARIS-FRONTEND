import escudo from "../../assets/images/logo_solo.webp";

export default function Footer() {
  return (
    <footer className="mx-auto flex w-full max-w-[1180px] items-center justify-center gap-2 px-1 py-5 text-xs font-medium text-slate-500 md:justify-start md:py-6">
      <img src={escudo} width={26} height={26} alt="" className="-mx-1" />
      <strong className="font-extrabold tracking-[0.09em] text-slate-600">
        LAZARIS
      </strong>
      <span className="ml-1 border-l border-slate-300 pl-3">
        © {new Date().getFullYear()}
      </span>
    </footer>
  );
}
