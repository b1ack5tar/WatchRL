import React from 'react';

interface ParamSliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue?: string;
  hint?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

export const ParamSlider: React.FC<ParamSliderProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  displayValue,
  hint,
  disabled,
  onChange,
}) => {
  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className="param-item" style={{ opacity: disabled ? 0.5 : 1 }}>
      <div className="param-top">
        <label className="param-label" htmlFor={id}>
          {label}
        </label>
        <span className="param-value">{displayValue ?? value.toFixed(2)}</span>
      </div>
      <input
        id={id}
        type="range"
        className="param-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={{ '--slider-pct': `${pct.toFixed(1)}%` } as React.CSSProperties}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      {hint && <span className="param-hint">{hint}</span>}
    </div>
  );
};
