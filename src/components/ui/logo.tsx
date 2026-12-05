import Image from "next/image";
import logo from "../../assets/todo-app-logo.png";
import { cn } from "@/lib/utils";

interface LogoProps {
  /** Height of the logo in pixels (width follows the image's aspect ratio). */
  size?: number;
  tone?: "original" | "white" | "auto";
  className?: string;
}

export function Logo({ size = 56, tone = "original", className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center", className)}>
      <Image
        src={logo}
        alt="Taskora logo"
        priority
        style={{ height: size, width: "auto" }}
        className={cn(tone === "white" && "brightness-0 invert", tone === "auto" && "dark:brightness-0 dark:invert")}
      />
    </span>
  );
}