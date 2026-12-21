"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

type Orb = {
  size: number;
  color: string;
  x: string;
  y: string;
  delay: number;
  duration: number;
};

const ORBS: Orb[] = [
  {
    size: 520,
    color: "rgba(59,130,246,0.22)",
    x: "-12%",
    y: "-18%",
    delay: 0,
    duration: 16,
  },
  {
    size: 460,
    color: "rgba(124,58,237,0.20)",
    x: "58%",
    y: "-10%",
    delay: 2.5,
    duration: 19,
  },
  {
    size: 380,
    color: "rgba(56,189,248,0.14)",
    x: "22%",
    y: "48%",
    delay: 1.2,
    duration: 14,
  },
];

const PARTICLES = Array.from({ length: 26 }, (_, index) => ({
  left: `${(index * 37) % 100}%`,
  top: `${(index * 61) % 100}%`,
  size: 1 + (index % 3),
  delay: (index % 7) * 0.6,
  duration: 9 + (index % 5) * 2.4,
}));

/**
 * Animated technology backdrop: gradient orbs, a drifting grid and particles.
 * Purely decorative and disabled when the visitor prefers reduced motion.
 */
export function HeroBackdrop() {
  const reduce = useReducedMotion();

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(10,12,24,0.9),var(--color-background)_62%)]" />

      <div className="absolute inset-0 cyber-grid opacity-[0.35]" />

      {ORBS.map((orb, index) => (
        <motion.div
          key={index}
          className="absolute rounded-full blur-3xl"
          style={{
            width: orb.size,
            height: orb.size,
            left: orb.x,
            top: orb.y,
            background: `radial-gradient(circle, ${orb.color}, transparent 68%)`,
          }}
          animate={
            reduce
              ? undefined
              : {
                  x: [0, 40, -25, 0],
                  y: [0, 30, -18, 0],
                  scale: [1, 1.08, 0.95, 1],
                }
          }
          transition={{
            duration: orb.duration,
            delay: orb.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}

      {!reduce &&
        PARTICLES.map((particle, index) => (
          <motion.span
            key={index}
            className="absolute rounded-full bg-[#7dd3fc] opacity-40"
            style={{
              left: particle.left,
              top: particle.top,
              width: particle.size,
              height: particle.size,
            }}
            animate={{ y: [0, -26, 0], opacity: [0.15, 0.6, 0.15] }}
            transition={{
              duration: particle.duration,
              delay: particle.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}

      <svg className="absolute inset-0 h-full w-full opacity-[0.22]">
        <defs>
          <linearGradient id="line-fade" x1="0" x2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
            <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[
          { x1: "8%", y1: "78%", x2: "46%", y2: "34%" },
          { x1: "46%", y1: "34%", x2: "82%", y2: "62%" },
          { x1: "22%", y1: "92%", x2: "68%", y2: "12%" },
        ].map((line, index) => (
          <motion.line
            key={index}
            {...line}
            stroke="url(#line-fade)"
            strokeWidth="1"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={reduce ? { opacity: 0.35 } : { pathLength: 1, opacity: 0.55 }}
            transition={{
              duration: 3.2,
              delay: index * 0.5,
              repeat: Infinity,
              repeatDelay: 2.5,
              ease: "easeInOut",
            }}
          />
        ))}
      </svg>
    </div>
  );
}
