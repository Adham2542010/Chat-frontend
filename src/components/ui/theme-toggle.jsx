import { Moon, Sun } from "lucide-react"
import { useTheme } from "./theme-provider"
import { Button } from "@/components/ui/button"
import { useState, useEffect } from "react"

// Helper function to get system theme
function getSystemEffective() {
  if (typeof window === "undefined") return "light"
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

// Helper function to get clip keyframes for animation
function getClipKeyframes(direction) {
  switch (direction) {
    case "ltr":
      return ["inset(0 100% 0 0)", "inset(0 0 0 0)"]
    case "rtl":
      return ["inset(0 0 0 100%)", "inset(0 0 0 0)"]
    case "ttb":
      return ["inset(0 0 100% 0)", "inset(0 0 0 0)"]
    case "btt":
      return ["inset(100% 0 0 0)", "inset(0 0 0 0)"]
    default:
      return ["inset(0 100% 0 0)", "inset(0 0 0 0)"]
  }
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [resolvedTheme, setResolvedTheme] = useState(theme === "system" ? getSystemEffective() : theme)
  const [isAnimating, setIsAnimating] = useState(false)
  const direction = "ltr"

  useEffect(() => {
    setResolvedTheme(theme === "system" ? getSystemEffective() : theme)
  }, [theme])

  const toggleTheme = async () => {
    if (isAnimating) return
    
    const newTheme = theme === "light" ? "dark" : "light"
    const newResolved = newTheme === "system" ? getSystemEffective() : newTheme
    
    setIsAnimating(true)
    
    // If View Transitions API is available, use it
    if (document.startViewTransition) {
      const transition = document.startViewTransition(() => {
        document.documentElement.classList.toggle("dark", newResolved === "dark")
      })
      
      const [fromClip, toClip] = getClipKeyframes(direction)
      
      await transition.ready
      
      document.documentElement.animate(
        { clipPath: [fromClip, toClip] },
        {
          duration: 1000,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        }
      ).finished
    } else {
      // Fallback for browsers that don't support View Transitions
      document.documentElement.classList.toggle("dark", newResolved === "dark")
    }
    
    setTheme(newTheme)
    setResolvedTheme(newResolved)
    setTimeout(() => setIsAnimating(false), 400)
  }

  return (
    <>
      <Button
        variant="outline"
        size="icon"
        onClick={toggleTheme}
        disabled={isAnimating}
        className="rounded-full relative overflow-hidden"
      >
        <Sun className={`h-[1.2rem] w-[1.2rem] transition-all ${
          resolvedTheme === "light" 
            ? "rotate-0 scale-100" 
            : "-rotate-90 scale-0"
        }`} />
        <Moon className={`absolute h-[1.2rem] w-[1.2rem] transition-all ${
          resolvedTheme === "dark" 
            ? "rotate-0 scale-100" 
            : "rotate-90 scale-0"
        }`} />
        <span className="sr-only">Toggle theme</span>
      </Button>
      <style>{`::view-transition-old(root), ::view-transition-new(root){animation:none;mix-blend-mode:normal;}`}</style>
    </>
  )
}
