import { Moon, Sun, Sunrise } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useTheme } from "./theme-provider";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const MODES = [
  { id: "light", label: "Light", icon: Sun },
  { id: "sand", label: "Sand", icon: Sunrise },
  { id: "dark", label: "Dark", icon: Moon },
];

export function ThemeToggle({ className = "", showLabel = false }) {
  const { resolvedTheme, setTheme } = useTheme();
  const currentIndex = Math.max(0, MODES.findIndex((m) => m.id === resolvedTheme));
  const current = MODES[currentIndex];
  const next = MODES[(currentIndex + 1) % MODES.length];
  const Icon = current.icon;

  const cycleTheme = () => {
    setTheme(next.id);
  };

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size={showLabel ? "sm" : "icon"}
            onClick={cycleTheme}
            className={`relative overflow-hidden rounded-xl border border-border/70 bg-card/80 hover:bg-accent text-foreground shadow-xs transition-all ${className}`}
            aria-label={`Switch theme (current: ${current.label}, next: ${next.label})`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={resolvedTheme}
                initial={{ y: 8, opacity: 0, rotate: -25 }}
                animate={{ y: 0, opacity: 1, rotate: 0 }}
                exit={{ y: -8, opacity: 0, rotate: 25 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-1.5"
              >
                <Icon className="h-[1.05rem] w-[1.05rem]" />
                {showLabel && <span className="text-xs font-medium">{current.label}</span>}
              </motion.span>
            </AnimatePresence>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {current.label} mode · Click for {next.label}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
