import starlight from "@/assets/starlight.png.asset.json";
import { cn } from "@/lib/utils";

export const StarlightAvatar = ({ christmas, className, alt = "" }: {
  christmas: boolean;
  className?: string;
  alt?: string;
}) => (
  <span className={cn("relative inline-block shrink-0", className)}>
    <img src={starlight.url} alt={alt} className="h-full w-full select-none object-contain" draggable={false} />
    {christmas && (
      <svg aria-hidden="true" viewBox="0 0 64 64" className="starlight-christmas-hat pointer-events-none absolute inset-0 !h-full !w-full overflow-visible">
        <path className="starlight-hat-fabric" d="M22 16 C23 6 28 -6 38 -5 C47 -4 50 2 48 8 C43 1 40 2 38 5 L43 16 Z" />
        <path className="starlight-hat-trim" d="M21 13 Q32 10 44 13 Q46 15 44 18 Q32 16 21 18 Q18 16 21 13 Z" />
        <circle className="starlight-hat-trim" cx="48" cy="8" r="4" />
      </svg>
    )}
  </span>
);