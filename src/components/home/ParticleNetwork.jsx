import React, { useEffect, useRef } from 'react'

/**
 * Canvas particle-network background (classic DevOps/portfolio hero pattern).
 * Adapted for jbrau.dev ink/cherry palette; respects prefers-reduced-motion.
 */
function ParticleNetwork({ className = '' }) {
    const canvasRef = useRef(null)
    const rafRef = useRef(0)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const primary =
            getComputedStyle(document.documentElement).getPropertyValue('--theme-primary').trim() ||
            '#ff5a6a'
        const muted = 'rgba(139, 150, 168, 0.55)'

        let width = 0
        let height = 0
        let particles = []
        let mouse = { x: null, y: null }

        const resize = () => {
            const parent = canvas.parentElement
            width = parent?.clientWidth || window.innerWidth
            height = parent?.clientHeight || window.innerHeight
            const dpr = Math.min(window.devicePixelRatio || 1, 2)
            canvas.width = Math.floor(width * dpr)
            canvas.height = Math.floor(height * dpr)
            canvas.style.width = `${width}px`
            canvas.style.height = `${height}px`
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

            const count = Math.max(28, Math.min(70, Math.floor((width * height) / 18000)))
            particles = Array.from({ length: count }, () => ({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.45,
                vy: (Math.random() - 0.5) * 0.45,
                r: Math.random() * 1.6 + 0.8,
            }))
        }

        const draw = () => {
            ctx.clearRect(0, 0, width, height)

            for (let i = 0; i < particles.length; i++) {
                const p = particles[i]
                if (!reduceMotion) {
                    p.x += p.vx
                    p.y += p.vy
                    if (p.x < 0 || p.x > width) p.vx *= -1
                    if (p.y < 0 || p.y > height) p.vy *= -1
                }

                ctx.beginPath()
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
                ctx.fillStyle = primary
                ctx.globalAlpha = 0.7
                ctx.fill()
                ctx.globalAlpha = 1

                for (let j = i + 1; j < particles.length; j++) {
                    const q = particles[j]
                    const dx = p.x - q.x
                    const dy = p.y - q.y
                    const dist = Math.hypot(dx, dy)
                    if (dist < 130) {
                        ctx.beginPath()
                        ctx.moveTo(p.x, p.y)
                        ctx.lineTo(q.x, q.y)
                        ctx.strokeStyle = muted
                        ctx.globalAlpha = 1 - dist / 130
                        ctx.lineWidth = 1
                        ctx.stroke()
                        ctx.globalAlpha = 1
                    }
                }

                if (mouse.x != null && mouse.y != null) {
                    const dx = p.x - mouse.x
                    const dy = p.y - mouse.y
                    const dist = Math.hypot(dx, dy)
                    if (dist < 160) {
                        ctx.beginPath()
                        ctx.moveTo(p.x, p.y)
                        ctx.lineTo(mouse.x, mouse.y)
                        ctx.strokeStyle = primary
                        ctx.globalAlpha = 0.35 * (1 - dist / 160)
                        ctx.stroke()
                        ctx.globalAlpha = 1
                    }
                }
            }

            if (!reduceMotion) rafRef.current = requestAnimationFrame(draw)
        }

        const onMove = (e) => {
            const rect = canvas.getBoundingClientRect()
            mouse.x = e.clientX - rect.left
            mouse.y = e.clientY - rect.top
        }
        const onLeave = () => {
            mouse.x = null
            mouse.y = null
        }

        resize()
        draw()
        window.addEventListener('resize', resize)
        canvas.addEventListener('pointermove', onMove)
        canvas.addEventListener('pointerleave', onLeave)

        return () => {
            cancelAnimationFrame(rafRef.current)
            window.removeEventListener('resize', resize)
            canvas.removeEventListener('pointermove', onMove)
            canvas.removeEventListener('pointerleave', onLeave)
        }
    }, [])

    return <canvas ref={canvasRef} className={`particle-network ${className}`} aria-hidden="true" />
}

export default ParticleNetwork
