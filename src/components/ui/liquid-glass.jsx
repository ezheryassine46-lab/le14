import React from "react";
import { GlassCard, GlassButton } from "@zakisheriff/liquid-glass";
import "@zakisheriff/liquid-glass/styles.css";

export function LiquidDock({ children, isLight, className = "", style = {}, ...props }) {
  return <GlassCard intensity={7} frost={isLight ? 0.55 : 0.35} style={{ borderRadius: 26, ...style }} className={"relative overflow-hidden " + className} {...props}>{children}</GlassCard>;
}

export function LiquidButton({ children, onClick = () => {}, primary = false, disabled = false, className = "", ...props }) {
  return <GlassButton disabled={disabled} onClick={onClick} intensity={6} className={(primary ? "!bg-[#e9aa73] !text-[#2b170e] font-bold " : "font-semibold ") + className} {...props}>{children}</GlassButton>;
}

export const LiquidRippleButton = LiquidButton;
export const LiquidGlass = LiquidDock;
export default LiquidDock;