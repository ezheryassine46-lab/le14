import React, { useEffect, useState } from "react";

export default function RollingNumber({ value, suffix = "", className = "" }) {
  const [displayValue, setDisplayValue] = useState(value);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (value === displayValue) return;
    setAnimating(true);
    const timeout = setTimeout(() => {
      setDisplayValue(value);
      setAnimating(false);
    }, 140);
    return () => clearTimeout(timeout);
  }, [value, displayValue]);

  return (
    <span className={`inline-flex items-baseline overflow-hidden tabular-nums ${className}`}>
      <span
        className={`inline-block transition-all duration-200 ease-out ${
          animating ? "-translate-y-2 opacity-30" : "translate-y-0 opacity-100"
        }`}
      >
        {displayValue}
      </span>
      {suffix && <span className="mr-1">{suffix}</span>}
    </span>
  );
}