import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { cn } from '../../lib/utils'

interface MeteorsProps {
  number?: number
  className?: string
}

const MAX_VISIBLE_METEORS = 6
// Each flight occupies less than a quarter of its cycle. Keep phases stable
// across renders so that ticking the clock never restarts a trail.
const METEOR_LAYOUT = [
  { left: '62%', top: '3%', delay: -1.2, distance: 410, tail: 96, angle: 33 },
  { left: '2%', top: '17%', delay: -8.9, distance: 290, tail: 76, angle: 38 },
  { left: '73%', top: '24%', delay: -5.1, distance: 370, tail: 112, angle: 35 },
  { left: '12%', top: '1%', delay: -12.6, distance: 330, tail: 85, angle: 31 },
  { left: '68%', top: '10%', delay: -3.2, distance: 310, tail: 72, angle: 34 },
  { left: '5%', top: '28%', delay: -10.7, distance: 380, tail: 102, angle: 36 },
]

type MeteorStyle = React.CSSProperties & Record<`--${string}`, string | number>

const METEOR_STYLES = `
  @keyframes nowen-meteor-flight {
    0% { transform: rotate(var(--angle)) translate3d(0, 0, 0); opacity: 0; }
    4% { opacity: 0.78; }
    13% { opacity: 0.44; }
    23%, 100% {
      transform: rotate(var(--angle)) translate3d(var(--distance), 0, 0);
      opacity: 0;
    }
  }
  .nowen-meteor-streak {
    opacity: 0;
    animation: nowen-meteor-flight 15.6s linear infinite;
    will-change: transform, opacity;
  }
  @media (prefers-reduced-motion: reduce) {
    .nowen-meteor-streak { animation: none; }
  }
`

export function Meteors({ number = MAX_VISIBLE_METEORS, className }: MeteorsProps) {
  const meteorCount = Math.max(0, Math.min(number, MAX_VISIBLE_METEORS))
  const meteors = useMemo(() => METEOR_LAYOUT.slice(0, meteorCount), [meteorCount])
  const [isDocumentVisible, setIsDocumentVisible] = useState(() =>
    typeof document === 'undefined' || document.visibilityState !== 'hidden',
  )

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsDocumentVisible(document.visibilityState !== 'hidden')
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  return (
    <div
      aria-hidden="true"
      data-testid="meteor-layer"
      data-meteor-count={meteorCount}
      data-animation-profile="compositor"
      data-paused={isDocumentVisible ? 'false' : 'true'}
      className={cn('fixed inset-0 z-[3] overflow-hidden pointer-events-none', className)}
      style={{
        contain: 'layout paint style',
        maskImage: 'radial-gradient(ellipse 42% 62% at 50% 28%, transparent 15%, #000 82%)',
      }}
    >
      <style>{METEOR_STYLES}</style>
      {meteors.map((meteor, index) => {
        const style: MeteorStyle = {
          left: meteor.left,
          top: meteor.top,
          background: 'rgba(255,255,255,0.98)',
          boxShadow: '0 0 5px rgba(255,255,255,0.7)',
          animationDelay: `${meteor.delay}s`,
          animationPlayState: isDocumentVisible ? 'running' : 'paused',
          '--distance': `min(34vw, ${meteor.distance}px)`,
          '--angle': `${meteor.angle}deg`,
        }

        return (
          <span
            key={index}
            data-testid="meteor-streak"
            className="nowen-meteor-streak absolute block h-[2px] w-[2px] rounded-full"
            style={style}
          >
            <span
              className="absolute right-0 top-1/2 h-px -translate-y-1/2 rounded-full"
              style={{
                width: `min(18vw, ${meteor.tail}px)`,
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(175,210,255,0.23) 54%, rgba(255,255,255,0.74) 100%)',
              }}
            />
          </span>
        )
      })}
    </div>
  )
}

interface SparklesProps {
  children: React.ReactNode
  className?: string
  sparkleCount?: number
}

export function Sparkles({ children, className, sparkleCount = 10 }: SparklesProps) {
  const sparkles = useMemo(
    () => Array.from({ length: sparkleCount }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      delay: Math.random() * 2,
      duration: Math.random() * 1 + 1,
      size: Math.random() * 4 + 2,
    })),
    [sparkleCount],
  )

  return (
    <span className={cn('relative inline-block', className)}>
      {sparkles.map((sparkle) => (
        <motion.span
          key={sparkle.id}
          className="absolute inline-block"
          style={{
            left: sparkle.left,
            top: sparkle.top,
            width: sparkle.size,
            height: sparkle.size,
          }}
          animate={{
            scale: [0, 1, 0],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: sparkle.duration,
            repeat: Infinity,
            delay: sparkle.delay,
            ease: 'easeInOut',
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
            <path
              d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"
              fill="currentColor"
              className="text-nebula-cyan"
            />
          </svg>
        </motion.span>
      ))}
      {children}
    </span>
  )
}

interface GlowingBorderProps {
  children: React.ReactNode
  className?: string
  glowColor?: string
}

export function GlowingBorder({ children, className, glowColor = '#667eea' }: GlowingBorderProps) {
  return (
    <div className={cn('relative group', className)}>
      <div className="absolute -inset-[1px] rounded-2xl overflow-hidden">
        <motion.div
          className="absolute inset-0"
          style={{
            background: `conic-gradient(from 0deg, transparent, ${glowColor}, transparent, ${glowColor}, transparent)`,
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        />
      </div>

      <div className="relative rounded-2xl bg-[#0d0d14]">
        {children}
      </div>
    </div>
  )
}

interface TracingBeamProps {
  className?: string
  status?: 'online' | 'offline' | 'warning'
}

export function TracingBeam({ className, status = 'online' }: TracingBeamProps) {
  const colors = {
    online: '#22c55e',
    offline: '#ef4444',
    warning: '#f59e0b',
  }

  return (
    <div className={cn('relative w-1 h-full', className)}>
      <div className="absolute inset-0 rounded-full bg-white/5" />

      <motion.div
        className="absolute w-full rounded-full"
        style={{
          background: `linear-gradient(to bottom, transparent, ${colors[status]}, transparent)`,
          height: '40%',
        }}
        animate={{
          top: ['0%', '60%', '0%'],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      <motion.div
        className="absolute w-4 h-4 -left-1.5 rounded-full"
        style={{
          background: colors[status],
          filter: 'blur(8px)',
        }}
        animate={{
          top: ['0%', '60%', '0%'],
          opacity: [0.3, 0.8, 0.3],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
    </div>
  )
}
