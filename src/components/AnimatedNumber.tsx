"use client";

import React, { useEffect, useState } from "react";
import { useMotionValue, useSpring } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
}

export function AnimatedNumber({
  value,
  decimals = 1,
  prefix = "",
  suffix = "",
}: AnimatedNumberProps) {
  const motionVal = useMotionValue(value);
  const spring = useSpring(motionVal, {
    stiffness: 190,
    damping: 26,
    mass: 0.65,
  });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    motionVal.set(value);
  }, [value, motionVal]);

  useEffect(() => {
    const unsub = spring.on("change", (latest) => {
      setDisplay(latest);
    });
    return unsub;
  }, [spring]);

  const factor = Math.pow(10, decimals);
  const formatted =
    decimals === 0
      ? String(Math.round(display))
      : String(Math.round(display * factor) / factor);

  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
}
