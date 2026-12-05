// Dashboard banner illustration: an illustration downloaded from Storyset (saved as src/assets/hero img.png).
import Image from "next/image";
import hero from "@/assets/hero img.png";
import { cn } from "@/lib/utils";

export function HeroIllustration({ className }: { className?: string }) {
  return (
    <Image
      src={hero}
      alt=""
      aria-hidden
      priority
      unoptimized
      draggable={false}
      className={cn("select-none", className)}
    />
  );
}