import React from 'react';
import { cn } from '../../utils/cn';
export default function GlassCard({ children, className = '', style = {}, radius = 20, isLight = false, as: Component = 'div', ...props }) {
  const borderRadius = typeof radius === 'number' ? radius + 'px' : radius;
  return <Component style={{ borderRadius, ...style }} className={cn('relative overflow-hidden border transition-colors duration-300', isLight ? 'bg-white/80 border-stone-300/80 text-stone-900' : 'bg-[#141210]/85 border-white/10 text-[#F5F1E8]', className)} {...props}>{children}</Component>;
}