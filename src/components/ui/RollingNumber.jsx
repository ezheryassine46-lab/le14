import React from "react";
import NumberFlow from "@number-flow/react";
import { cn } from "../../utils/cn";

export function RollingNumber({ value = 0, suffix = "", className = "" }) {
  return <span className={cn("inline-flex items-center tabular-nums align-bottom", className)}>
    <NumberFlow value={Number(value) || 0} suffix={suffix} />
  </span>;
}
export default RollingNumber;
