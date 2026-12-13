"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import { cn } from "../../lib/utils"

interface BeamOptions {
  left: string
  duration: number
  delay: number
  height: number
}

interface BackgroundBeamsWithCollisionProps {
  children?: React.ReactNode
  className?: string
  containerClassName?: string
  isDark?: boolean
  isMobile?: boolean
  /** Kept for compatibility. The NOWEN animation switch is the explicit source of truth. */
  reducedMotion?: boolean
  paused?: boolean
}

interface Explosion {
  id: number
  left: string
}

type AnimationStyle = React.CSSProperties & Record<`--${string}`, string | number>

// Pair opposite sides half a cycle apart. Each pass lasts 49% of a cycle,
// so no more than four desktop trails (two mobile) can appear at once.
const DESKTOP_BEAMS: BeamOptions[] = [
  { left: "4%", duration: 12.8, delay: -7.8, height: 52 },
  { left: "13%", duration: 10.4, delay: -1.1, height: 32 },
  { left: "21%", duration: 15.2, delay: -13.2, height: 68 },
  { left: "32%", duration: 13.7, delay: -3.5, height: 40 },
  { left: "67%", duration: 10.4, delay: -6.3, height: 36 },
  { left: "77%", duration: 12.8, delay: -1.4, height: 58 },
  { left: "88%", duration: 13.7, delay: -10.35, height: 28 },
  { left: "96%", duration: 15.2, delay: -5.6, height: 46 },
]

const MOBILE_BEAMS: BeamOptions[] = [
  { left: "6%", duration: 14.4, delay: -9.2, height: 36 },
  { left: "81%", duration: 14.4, delay: -2, height: 28 },
  { left: "94%", duration: 12.6, delay: -10.9, height: 42 },
]

const BEAM_STYLES = `
  /* Rest between passes. The tip reaches the bottom exactly at iteration end. */
  @keyframes nowen-beam-fall {
    0%, 51% { transform: translate3d(0, -100%, 0); opacity: 0; }
    59% { opacity: 0.68; }
    78% { opacity: 0.86; }
    96% { opacity: 0.52; }
    100% {
      transform: translate3d(0, calc(100vh - 100%), 0);
      transform: translate3d(0, calc(100dvh - 100%), 0);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .nowen-beam-streak, .nowen-impact { display: none; }
  }

  @keyframes nowen-impact-life {
    0%, 35% { opacity: 0.52; }
    100% { opacity: 0; }
  }

  @keyframes nowen-impact-ring {
    0% { transform: translate3d(-50%, 0, 0) scale(0.12); opacity: 1; }
    100% { transform: translate3d(-50%, -8px, 0) scale(1); opacity: 0; }
  }

  @keyframes nowen-impact-core {
    0% { transform: translate3d(-50%, 0, 0) scale(0.35); opacity: 1; }
    50% { transform: translate3d(-50%, -3px, 0) scale(1.8); opacity: 0.82; }
    100% { transform: translate3d(-50%, -5px, 0) scale(0.15); opacity: 0; }
  }

  @keyframes nowen-impact-droplet {
    0% { transform: translate3d(0, 0, 0) rotate(0deg) scale(0.9); opacity: 1; }
    58% { transform: translate3d(var(--drop-x), var(--drop-y), 0) rotate(var(--drop-rotate)) scale(1.12); opacity: 0.94; }
    100% { transform: translate3d(var(--drop-x-end), 10px, 0) rotate(var(--drop-rotate-end)) scale(0.24); opacity: 0; }
  }

  .nowen-beam-streak {
    animation-name: nowen-beam-fall;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
    transform: translate3d(0, 0, 0);
    backface-visibility: hidden;
    will-change: transform, opacity;
  }

  .nowen-impact {
    animation: nowen-impact-life 1050ms linear forwards;
    transform: translateZ(0);
    contain: layout style;
  }

  .nowen-impact-ring {
    animation: nowen-impact-ring 820ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
  }

  .nowen-impact-core {
    animation: nowen-impact-core 780ms ease-out forwards;
  }

  .nowen-impact-droplet {
    animation-name: nowen-impact-droplet;
    animation-timing-function: cubic-bezier(0.16, 0.84, 0.32, 1);
    animation-fill-mode: forwards;
    transform: translateZ(0);
    will-change: transform, opacity;
  }
`

export const BackgroundBeamsWithCollision = ({
  children,
  className,
  containerClassName,
  isDark = true,
  isMobile = false,
  paused = false,
}: BackgroundBeamsWithCollisionProps) => {
  const beams = isMobile ? MOBILE_BEAMS : DESKTOP_BEAMS
  const [explosions, setExplosions] = useState<Explosion[]>([])
  const [isDocumentVisible, setIsDocumentVisible] = useState(() =>
    typeof document === "undefined" || document.visibilityState !== "hidden",
  )

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsDocumentVisible(document.visibilityState !== "hidden")
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange)
  }, [])

  const animationPaused = paused || !isDocumentVisible

  const beamGradient = isDark
    ? "linear-gradient(to top, rgba(162,218,255,.8), rgba(150,150,255,.34) 42%, transparent)"
    : "linear-gradient(to top, rgba(59,130,246,.62), rgba(147,100,224,.3) 42%, transparent)"

  const beamShadow = isDark
    ? "0 0 6px rgba(147,197,253,.38)"
    : "0 0 5px rgba(99,102,241,.24)"

  const lineGradient = "linear-gradient(90deg, transparent 8%, var(--color-glow) 50%, transparent 92%)"
  const explosionColor = isDark ? "rgba(165,220,255,.8)" : "rgba(59,130,246,.6)"
  const explosionAccent = isDark ? "rgba(196,181,253,.7)" : "rgba(139,92,246,.45)"

  const addExplosion = useCallback((left: string) => {
    const id = Date.now() + Math.random()
    // Keep the visual impact while bounding transient DOM work on slower devices.
    setExplosions((current) => [...current.slice(-4), { id, left }])
  }, [])

  const removeExplosion = useCallback((id: number) => {
    setExplosions((current) => current.filter((explosion) => explosion.id !== id))
  }, [])

  return (
    <div
      data-testid="background-beams"
      data-beam-count={beams.length}
      data-animation-profile="compositor"
      data-paused={animationPaused ? "true" : "false"}
      className={cn("absolute inset-0 overflow-hidden pointer-events-none", containerClassName)}
      style={{ contain: "layout paint style" }}
    >
      <style>{BEAM_STYLES}</style>
      <div className={cn("relative h-full w-full overflow-hidden", className)}>
        {beams.map((beam, index) => (
          <BeamEffect
            key={`${beam.left}-${index}`}
            beamOptions={beam}
            beamGradient={beamGradient}
            beamShadow={beamShadow}
            paused={animationPaused}
            onCollision={addExplosion}
          />
        ))}

        {children}

        {explosions.map((explosion) => (
          <ImpactDroplets
            key={explosion.id}
            left={explosion.left}
            color={explosionColor}
            accent={explosionAccent}
            mobile={isMobile}
            onComplete={() => removeExplosion(explosion.id)}
          />
        ))}

        <div
          className="absolute bottom-0 inset-x-0 h-px"
          style={{
            background: lineGradient,
            opacity: 0.55,
          }}
        />
      </div>
    </div>
  )
}

const ImpactDroplets = React.memo(({
  left,
  color,
  accent,
  mobile,
  onComplete,
}: {
  left: string
  color: string
  accent: string
  mobile: boolean
  onComplete: () => void
}) => {
  const particleCount = mobile ? 4 : 7
  const particles = useMemo(
    () => Array.from({ length: particleCount }, (_, index) => {
      const progress = index / (particleCount - 1)
      const angle = Math.PI + progress * Math.PI
      const variance = ((index * 17) % 11) / 11
      const speed = (mobile ? 8 : 13) + variance * (mobile ? 5 : 9)
      const dx = Math.cos(angle) * speed
      const lift = Math.sin(angle) * speed - (mobile ? 2 : 4)

      return {
        dx,
        lift,
        size: 1 + variance * 1.4,
        duration: 720 + variance * 330,
        delay: (index % 4) * 16,
        color: index % 3 === 0 ? accent : color,
      }
    }),
    [accent, color, mobile, particleCount],
  )

  return (
    <div
      className="nowen-impact absolute bottom-[3px] h-px w-px pointer-events-none"
      style={{ left } as React.CSSProperties}
      onAnimationEnd={(event) => {
        if (event.currentTarget === event.target) onComplete()
      }}
    >
      <span
        className="nowen-impact-ring absolute bottom-[-2px] left-0 h-[7px] w-[32px] rounded-full border"
        style={{
          borderColor: color,
          boxShadow: `0 0 6px ${color}, inset 0 0 4px ${accent}`,
        }}
      />

      <span
        className="nowen-impact-core absolute bottom-[-3px] left-0 h-[3px] w-[3px] rounded-full"
        style={{
          background: color,
          boxShadow: `0 0 6px ${color}, 0 0 9px ${accent}`,
        }}
      />

      {particles.map((particle, index) => {
        const style: AnimationStyle = {
          width: particle.size,
          height: particle.size * 1.15,
          left: -particle.size / 2,
          bottom: 0,
          background: particle.color,
          boxShadow: `0 0 ${particle.size * 3}px ${particle.color}`,
          animationDuration: `${particle.duration}ms`,
          animationDelay: `${particle.delay}ms`,
          "--drop-x": `${particle.dx}px`,
          "--drop-y": `${particle.lift}px`,
          "--drop-x-end": `${particle.dx * 1.16}px`,
          "--drop-rotate": particle.dx > 0 ? "22deg" : "-22deg",
          "--drop-rotate-end": particle.dx > 0 ? "46deg" : "-46deg",
        }

        return (
          <span
            key={index}
            className="nowen-impact-droplet absolute rounded-full"
            style={style}
          />
        )
      })}
    </div>
  )
})

ImpactDroplets.displayName = "ImpactDroplets"

const BeamEffect = React.memo(({
  beamOptions,
  beamGradient,
  beamShadow,
  paused,
  onCollision,
}: {
  beamOptions: BeamOptions
  beamGradient: string
  beamShadow: string
  paused: boolean
  onCollision: (left: string) => void
}) => {
  const animationStyle: AnimationStyle = {
    left: beamOptions.left,
    width: 1,
    height: beamOptions.height,
    background: beamGradient,
    boxShadow: beamShadow,
    animationDuration: `${beamOptions.duration}s`,
    animationDelay: `${beamOptions.delay}s`,
    animationPlayState: paused ? "paused" : "running",
  }

  return (
    <div
      data-testid="beam-streak"
      className="nowen-beam-streak absolute top-0 rounded-full"
      style={animationStyle}
      onAnimationIteration={() => onCollision(beamOptions.left)}
    />
  )
})

BeamEffect.displayName = "BeamEffect"

export default BackgroundBeamsWithCollision
