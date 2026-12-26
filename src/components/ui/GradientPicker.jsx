import React, { useState } from 'react';
import { Check, ChevronDown, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

const PRESET_GRADIENTS = [
    { name: 'Ocean', start: '#3b82f6', end: '#06b6d4' },
    { name: 'Sunset', start: '#f97316', end: '#ec4899' },
    { name: 'Forest', start: '#22c55e', end: '#14b8a6' },
    { name: 'Royal', start: '#8b5cf6', end: '#6366f1' },
    { name: 'Cherry', start: '#ef4444', end: '#db2777' },
    { name: 'Gold', start: '#eab308', end: '#f59e0b' },
    { name: 'Midnight', start: '#1e293b', end: '#0f172a' },
    { name: 'Lavender', start: '#c084fc', end: '#a855f7' },
    { name: 'Rose', start: '#f43f5e', end: '#be185d' },
    { name: 'Emerald', start: '#10b981', end: '#059669' },
    { name: 'Amber', start: '#f59e0b', end: '#d97706' },
    { name: 'Slate', start: '#64748b', end: '#475569' },
];

const GradientPicker = ({ startColor, endColor, opacity = 80, onChange, className }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [localStart, setLocalStart] = useState(startColor || '#3b82f6');
    const [localEnd, setLocalEnd] = useState(endColor || '#06b6d4');
    const [localOpacity, setLocalOpacity] = useState(opacity);

    // Sync local state when the external props change (adjust state during render)
    const [prevProps, setPrevProps] = useState({ startColor, endColor, opacity });
    if (prevProps.startColor !== startColor || prevProps.endColor !== endColor || prevProps.opacity !== opacity) {
      setPrevProps({ startColor, endColor, opacity });
      setLocalStart(startColor || '#3b82f6');
      setLocalEnd(endColor || '#06b6d4');
      setLocalOpacity(opacity ?? 80);
    }

    const handleColorChange = (type, value) => {
        if (type === 'start') {
            setLocalStart(value);
            onChange(value, localEnd, localOpacity);
        } else if (type === 'end') {
            setLocalEnd(value);
            onChange(localStart, value, localOpacity);
        } else if (type === 'opacity') {
            const opacityVal = parseInt(value, 10);
            setLocalOpacity(opacityVal);
            onChange(localStart, localEnd, opacityVal);
        }
    };

    const applyPreset = (preset) => {
        setLocalStart(preset.start);
        setLocalEnd(preset.end);
        onChange(preset.start, preset.end, localOpacity);
    };

    const reverseGradient = () => {
        const newStart = localEnd;
        const newEnd = localStart;
        setLocalStart(newStart);
        setLocalEnd(newEnd);
        onChange(newStart, newEnd, localOpacity);
    };

    // Convert opacity (0-100) to hex alpha
    const opacityToHex = (op) => {
        const alpha = Math.round((op / 100) * 255);
        return alpha.toString(16).padStart(2, '0').toUpperCase();
    };

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className={`w-full h-12 justify-between px-3 border-input bg-background hover:bg-accent/50 transition-all ${className}`}
                >
                    <div className="flex items-center gap-3">
                        <div
                            className="w-8 h-8 rounded-full shadow-sm border border-border/50"
                            style={{ background: `linear-gradient(to bottom right, ${localStart}${opacityToHex(localOpacity)}, ${localEnd}${opacityToHex(localOpacity)})` }}
                        />
                        <span className="text-sm font-medium text-muted-foreground">
                            Profile Color
                        </span>
                    </div>
                    <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-4" align="start">
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h4 className="font-medium leading-none">Profile Card Color</h4>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={reverseGradient}
                            title="Reverse Colors"
                        >
                            <RefreshCw className="h-3.5 w-3.5" />
                        </Button>
                    </div>

                    {/* Preview */}
                    <div 
                        className="h-16 rounded-lg border border-border/50"
                        style={{ 
                            background: `linear-gradient(to bottom right, ${localStart}${opacityToHex(localOpacity)}, ${localEnd}${opacityToHex(localOpacity)})` 
                        }}
                    />

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">Start Color</Label>
                            <div className="flex gap-2">
                                <div
                                    className="w-8 h-8 rounded-md border border-border shrink-0"
                                    style={{ backgroundColor: localStart }}
                                />
                                <Input
                                    type="color"
                                    value={localStart}
                                    onChange={(e) => handleColorChange('start', e.target.value)}
                                    className="h-8 w-full p-1 cursor-pointer"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs text-muted-foreground">End Color</Label>
                            <div className="flex gap-2">
                                <div
                                    className="w-8 h-8 rounded-md border border-border shrink-0"
                                    style={{ backgroundColor: localEnd }}
                                />
                                <Input
                                    type="color"
                                    value={localEnd}
                                    onChange={(e) => handleColorChange('end', e.target.value)}
                                    className="h-8 w-full p-1 cursor-pointer"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Opacity Slider */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label className="text-xs text-muted-foreground">Card Opacity</Label>
                            <span className="text-xs text-muted-foreground">{localOpacity}%</span>
                        </div>
                        <input
                            type="range"
                            min="20"
                            max="100"
                            value={localOpacity}
                            onChange={(e) => handleColorChange('opacity', e.target.value)}
                            className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Presets</Label>
                        <div className="grid grid-cols-4 gap-2">
                            {PRESET_GRADIENTS.map((preset) => (
                                <button
                                    key={preset.name}
                                    onClick={() => applyPreset(preset)}
                                    className="group relative w-full aspect-square rounded-lg border border-border/50 hover:border-primary/50 transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary/20"
                                    title={preset.name}
                                >
                                    <div
                                        className="absolute inset-0 rounded-lg"
                                        style={{ background: `linear-gradient(to bottom right, ${preset.start}, ${preset.end})` }}
                                    />
                                    {localStart === preset.start && localEnd === preset.end && (
                                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-lg">
                                            <Check className="w-4 h-4 text-white drop-shadow-md" />
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
};

export default GradientPicker;
