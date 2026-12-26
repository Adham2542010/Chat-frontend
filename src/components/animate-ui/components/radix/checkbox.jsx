import React from 'react';

/**
 * Minimal re-implementation of the animate-ui Radix checkbox wrapper.
 * Supports the props used by the app: checked, onCheckedChange, size, onClick, aria-label.
 */
const Checkbox = ({
  checked,
  defaultChecked,
  onCheckedChange,
  size = 'sm',
  className = '',
  onClick,
  ...props
}) => {
  const [internal, setInternal] = React.useState(defaultChecked);
  const isChecked = checked !== undefined ? checked : internal;

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={isChecked}
      data-state={isChecked ? 'checked' : 'unchecked'}
      data-size={size}
      className={`inline-flex items-center justify-center rounded border transition-colors focus:outline-none focus:ring-2 ${
        isChecked ? 'bg-primary border-primary' : 'bg-background border-border'
      } ${size === 'lg' ? 'h-5 w-5' : 'h-4 w-4'} ${className}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
        onCheckedChange?.(!isChecked);
        setInternal(!isChecked);
      }}
      {...props}
    />
  );
};

export { Checkbox };
