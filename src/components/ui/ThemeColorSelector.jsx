import React from 'react';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const ThemeColorSelector = ({ currentTheme, onThemeChange }) => {
  const { t } = useTranslation();
  
  const themes = [
    {
      id: 'blue',
      nameKey: 'settings.colors.blue',
      primaryColor: 'oklch(0.488 0.243 264.376)',
      previewColor: 'bg-blue-500',
      css: {
        light: {
          '--primary': 'oklch(0.488 0.243 264.376)',
          '--primary-foreground': 'oklch(0.97 0.014 254.604)',
          '--ring': 'oklch(0.708 0 0)',
          '--chart-1': 'oklch(0.809 0.105 251.813)',
          '--chart-2': 'oklch(0.623 0.214 259.815)',
          '--chart-3': 'oklch(0.546 0.245 262.881)',
          '--chart-4': 'oklch(0.488 0.243 264.376)',
          '--chart-5': 'oklch(0.424 0.199 265.638)',
          '--sidebar-primary': 'oklch(0.546 0.245 262.881)',
          '--sidebar-ring': 'oklch(0.708 0 0)'
        },
        dark: {
          '--primary': 'oklch(0.488 0.243 264.376)',
          '--primary-foreground': 'oklch(0.97 0.014 254.604)',
          '--ring': 'oklch(0.556 0 0)',
          '--chart-1': 'oklch(0.809 0.105 251.813)',
          '--chart-2': 'oklch(0.623 0.214 259.815)',
          '--chart-3': 'oklch(0.546 0.245 262.881)',
          '--chart-4': 'oklch(0.488 0.243 264.376)',
          '--chart-5': 'oklch(0.424 0.199 265.638)',
          '--sidebar-primary': 'oklch(0.623 0.214 259.815)',
          '--sidebar-ring': 'oklch(0.439 0 0)'
        }
      }
    },
    {
      id: 'purple',
      nameKey: 'settings.colors.purple',
      primaryColor: 'oklch(0.541 0.281 293.009)',
      previewColor: 'bg-purple-500',
      css: {
        light: {
          '--primary': 'oklch(0.541 0.281 293.009)',
          '--primary-foreground': 'oklch(0.969 0.016 293.756)',
          '--ring': 'oklch(0.702 0.183 293.541)',
          '--chart-1': 'oklch(0.811 0.111 293.571)',
          '--chart-2': 'oklch(0.606 0.25 292.717)',
          '--chart-3': 'oklch(0.541 0.281 293.009)',
          '--chart-4': 'oklch(0.491 0.27 292.581)',
          '--chart-5': 'oklch(0.432 0.232 292.759)',
          '--sidebar-primary': 'oklch(0.541 0.281 293.009)',
          '--sidebar-ring': 'oklch(0.702 0.183 293.541)'
        },
        dark: {
          '--primary': 'oklch(0.606 0.25 292.717)',
          '--primary-foreground': 'oklch(0.969 0.016 293.756)',
          '--ring': 'oklch(0.38 0.189 293.745)',
          '--chart-1': 'oklch(0.811 0.111 293.571)',
          '--chart-2': 'oklch(0.606 0.25 292.717)',
          '--chart-3': 'oklch(0.541 0.281 293.009)',
          '--chart-4': 'oklch(0.491 0.27 292.581)',
          '--chart-5': 'oklch(0.432 0.232 292.759)',
          '--sidebar-primary': 'oklch(0.606 0.25 292.717)',
          '--sidebar-ring': 'oklch(0.38 0.189 293.745)'
        }
      }
    },
    {
      id: 'rose',
      nameKey: 'settings.colors.rose',
      primaryColor: 'oklch(0.586 0.253 17.585)',
      previewColor: 'bg-rose-500',
      css: {
        light: {
          '--primary': 'oklch(0.586 0.253 17.585)',
          '--primary-foreground': 'oklch(0.969 0.015 12.422)',
          '--ring': 'oklch(0.712 0.194 13.428)',
          '--chart-1': 'oklch(0.81 0.117 11.638)',
          '--chart-2': 'oklch(0.645 0.246 16.439)',
          '--chart-3': 'oklch(0.586 0.253 17.585)',
          '--chart-4': 'oklch(0.514 0.222 16.935)',
          '--chart-5': 'oklch(0.455 0.188 13.697)',
          '--sidebar-primary': 'oklch(0.586 0.253 17.585)',
          '--sidebar-ring': 'oklch(0.712 0.194 13.428)'
        },
        dark: {
          '--primary': 'oklch(0.645 0.246 16.439)',
          '--primary-foreground': 'oklch(0.969 0.015 12.422)',
          '--ring': 'oklch(0.41 0.159 10.272)',
          '--chart-1': 'oklch(0.81 0.117 11.638)',
          '--chart-2': 'oklch(0.645 0.246 16.439)',
          '--chart-3': 'oklch(0.586 0.253 17.585)',
          '--chart-4': 'oklch(0.514 0.222 16.935)',
          '--chart-5': 'oklch(0.455 0.188 13.697)',
          '--sidebar-primary': 'oklch(0.645 0.246 16.439)',
          '--sidebar-ring': 'oklch(0.41 0.159 10.272)'
        }
      }
    },
    {
      id: 'orange',
      nameKey: 'settings.colors.orange',
      primaryColor: 'oklch(0.646 0.222 41.116)',
      previewColor: 'bg-orange-500',
      css: {
        light: {
          '--primary': 'oklch(0.646 0.222 41.116)',
          '--primary-foreground': 'oklch(0.98 0.016 73.684)',
          '--ring': 'oklch(0.75 0.183 55.934)',
          '--chart-1': 'oklch(0.837 0.128 66.29)',
          '--chart-2': 'oklch(0.705 0.213 47.604)',
          '--chart-3': 'oklch(0.646 0.222 41.116)',
          '--chart-4': 'oklch(0.553 0.195 38.402)',
          '--chart-5': 'oklch(0.47 0.157 37.304)',
          '--sidebar-primary': 'oklch(0.646 0.222 41.116)',
          '--sidebar-ring': 'oklch(0.75 0.183 55.934)'
        },
        dark: {
          '--primary': 'oklch(0.705 0.213 47.604)',
          '--primary-foreground': 'oklch(0.98 0.016 73.684)',
          '--ring': 'oklch(0.408 0.123 38.172)',
          '--chart-1': 'oklch(0.837 0.128 66.29)',
          '--chart-2': 'oklch(0.705 0.213 47.604)',
          '--chart-3': 'oklch(0.646 0.222 41.116)',
          '--chart-4': 'oklch(0.553 0.195 38.402)',
          '--chart-5': 'oklch(0.47 0.157 37.304)',
          '--sidebar-primary': 'oklch(0.705 0.213 47.604)',
          '--sidebar-ring': 'oklch(0.408 0.123 38.172)'
        }
      }
    },
    {
      id: 'green',
      nameKey: 'settings.colors.green',
      primaryColor: 'oklch(0.648 0.2 131.684)',
      previewColor: 'bg-green-500',
      css: {
        light: {
          '--primary': 'oklch(0.648 0.2 131.684)',
          '--primary-foreground': 'oklch(0.986 0.031 120.757)',
          '--ring': 'oklch(0.841 0.238 128.85)',
          '--chart-1': 'oklch(0.871 0.15 154.449)',
          '--chart-2': 'oklch(0.723 0.219 149.579)',
          '--chart-3': 'oklch(0.627 0.194 149.214)',
          '--chart-4': 'oklch(0.527 0.154 150.069)',
          '--chart-5': 'oklch(0.448 0.119 151.328)',
          '--sidebar-primary': 'oklch(0.648 0.2 131.684)',
          '--sidebar-ring': 'oklch(0.841 0.238 128.85)'
        },
        dark: {
          '--primary': 'oklch(0.648 0.2 131.684)',
          '--primary-foreground': 'oklch(0.986 0.031 120.757)',
          '--ring': 'oklch(0.405 0.101 131.063)',
          '--chart-1': 'oklch(0.871 0.15 154.449)',
          '--chart-2': 'oklch(0.723 0.219 149.579)',
          '--chart-3': 'oklch(0.627 0.194 149.214)',
          '--chart-4': 'oklch(0.527 0.154 150.069)',
          '--chart-5': 'oklch(0.448 0.119 151.328)',
          '--sidebar-primary': 'oklch(0.768 0.233 130.85)',
          '--sidebar-ring': 'oklch(0.405 0.101 131.063)'
        }
      }
    },
    {
        id: 'pink',
  nameKey: 'settings.colors.pink',
  primaryColor: 'oklch(0.592 0.238 2.047)',
  previewColor: 'bg-pink-500',
  css: {
    light: {
      '--primary': 'oklch(0.592 0.238 2.047)',
      '--primary-foreground': 'oklch(0.98 0.008 2.047)',
      '--ring': 'oklch(0.632 0.228 2.047)',
      '--chart-1': 'oklch(0.792 0.138 2.047)',
      '--chart-2': 'oklch(0.692 0.188 2.047)',
      '--chart-3': 'oklch(0.632 0.228 2.047)',
      '--chart-4': 'oklch(0.592 0.238 2.047)',
      '--chart-5': 'oklch(0.532 0.198 2.047)',
      '--sidebar-primary': 'oklch(0.592 0.238 2.047)',
      '--sidebar-ring': 'oklch(0.632 0.228 2.047)'
    },
    dark: {
      '--primary': 'oklch(0.692 0.188 2.047)',
      '--primary-foreground': 'oklch(0.98 0.008 2.047)',
      '--ring': 'oklch(0.412 0.158 2.047)',
      '--chart-1': 'oklch(0.792 0.138 2.047)',
      '--chart-2': 'oklch(0.692 0.188 2.047)',
      '--chart-3': 'oklch(0.632 0.228 2.047)',
      '--chart-4': 'oklch(0.592 0.238 2.047)',
      '--chart-5': 'oklch(0.532 0.198 2.047)',
      '--sidebar-primary': 'oklch(0.692 0.188 2.047)',
      '--sidebar-ring': 'oklch(0.412 0.158 2.047)'
    }
  }
    }
  ];

  const applyTheme = (theme) => {
    // Apply theme to document root
    const root = document.documentElement;
    const isDark = root.classList.contains('dark');
    const themeVars = theme.css[isDark ? 'dark' : 'light'];
    
    
    Object.entries(themeVars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    
    onThemeChange(theme.id);
    
    // Save to localStorage
    localStorage.setItem('theme-color', theme.id);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {themes.map((theme) => (
          <Button
            key={theme.id}
            variant="outline"
            className={`h-16 relative overflow-hidden border-2 ${
              currentTheme === theme.id 
                ? 'border-primary ring-2 ring-primary/20' 
                : 'border-border hover:border-primary/50'
            }`}
            onClick={() => applyTheme(theme)}
          >
            <div className={`w-full h-full ${theme.previewColor} rounded-md flex items-center justify-center`}>
              {currentTheme === theme.id && (
                <Check className="h-6 w-6 text-white" />
              )}
            </div>
            <div className="absolute bottom-1 left-1 right-1 bg-background/80 backdrop-blur-sm rounded text-xs font-medium px-1 py-0.5 text-foreground">
              {t(theme.nameKey)}
            </div>
          </Button>
        ))}
      </div>
    </div>
  );
};

export default ThemeColorSelector;