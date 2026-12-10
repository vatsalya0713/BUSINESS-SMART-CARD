import { cn } from "@/lib/utils";

/**
 * Soft studio contact & ambient shadow renderer placed beneath floating 3D cards
 * and marble display pedestals.
 */
export function CardShadowRenderer({
  variant = "card",
  className,
}: {
  variant?: "card" | "pedestal";
  className?: string;
}) {
  if (variant === "pedestal") {
    return (
      <div
        aria-hidden
        className={cn(
          "pointer-events-none mx-auto h-7 w-[88%] rounded-[100%] blur-md",
          className,
        )}
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(16, 31, 60, 0.34) 0%, rgba(16, 31, 60, 0.14) 55%, transparent 78%)",
        }}
      />
    );
  }

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none mx-auto h-5 w-[76%] rounded-[100%] blur-sm",
        className,
      )}
      style={{
        background:
          "radial-gradient(ellipse at center, rgba(16, 31, 60, 0.42) 0%, rgba(16, 31, 60, 0.12) 60%, transparent 80%)",
      }}
    />
  );
}
