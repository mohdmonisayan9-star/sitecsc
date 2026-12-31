import Image from "next/image";
import mark from "@/app/icon.png";

export function Logo({ name, light }: { name: string; light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <Image src={mark} width={40} height={40} alt="" className="h-10 w-10 shrink-0" unoptimized />
      <span className={`font-display text-base leading-tight font-extrabold tracking-tight sm:text-lg ${light ? "text-white" : "text-ink"}`}>{name}</span>
    </span>
  );
}
