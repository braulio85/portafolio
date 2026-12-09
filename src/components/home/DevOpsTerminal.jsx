import React, { useEffect, useRef, useState } from 'react'

const SCRIPT = [
    { type: 'cmd', text: 'whoami' },
    { type: 'out', text: 'braulio · fullstack · edtech/ai · educator' },
    { type: 'cmd', text: 'git status -sb' },
    { type: 'out', text: '## main...origin/main [ahead 1]' },
    { type: 'cmd', text: 'docker compose --profile prod ps' },
    {
        type: 'out',
        text: 'NAME                STATUS          PORTS\napi                 Up (healthy)    3000/tcp\nworker              Up              8787/tcp\npostgres            Up (healthy)    5432/tcp',
    },
    { type: 'cmd', text: 'wrangler deploy workers/contact-ack' },
    {
        type: 'out',
        text: 'Uploaded portfolio-contact-ack\nPublished https://portfolio-contact-ack.*.workers.dev',
    },
    { type: 'cmd', text: 'pnpm test:contract && nest start' },
    { type: 'out', text: 'PASS  contract suites\n[Nest] Application successfully started' },
    { type: 'cmd', text: 'kubectl get pods -l app=echovate' },
    {
        type: 'out',
        text: 'NAME                         READY   STATUS\nechovate-eval-7f9d4c         1/1     Running\nechovate-api-6c8b2a          1/1     Running',
    },
]

/**
 * Auto-typing DevOps terminal hero (pattern from open-source DevOps portfolios).
 * Commands reflect this project's real stack; reduced-motion dumps full script.
 */
function DevOpsTerminal({ className = '' }) {
    const [lines, setLines] = useState([])
    const [typing, setTyping] = useState('')
    const bodyRef = useRef(null)
    const indexRef = useRef(0)

    useEffect(() => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (reduceMotion) {
            setLines(
                SCRIPT.flatMap((step) =>
                    step.type === 'cmd'
                        ? [{ kind: 'cmd', text: step.text }]
                        : step.text.split('\n').map((t) => ({ kind: 'out', text: t }))
                )
            )
            return
        }

        let cancelled = false
        let timer

        const run = async () => {
            while (!cancelled) {
                const step = SCRIPT[indexRef.current % SCRIPT.length]
                indexRef.current += 1

                if (step.type === 'cmd') {
                    setTyping('')
                    for (let i = 0; i <= step.text.length; i++) {
                        if (cancelled) return
                        setTyping(step.text.slice(0, i))
                        await wait(28 + Math.random() * 24)
                    }
                    setLines((prev) => [...prev.slice(-18), { kind: 'cmd', text: step.text }])
                    setTyping('')
                    await wait(220)
                } else {
                    const chunks = step.text.split('\n')
                    for (const chunk of chunks) {
                        if (cancelled) return
                        setLines((prev) => [...prev.slice(-18), { kind: 'out', text: chunk }])
                        await wait(90)
                    }
                    await wait(420)
                }
            }
        }

        run()
        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [])

    useEffect(() => {
        const el = bodyRef.current
        if (el) el.scrollTop = el.scrollHeight
    }, [lines, typing])

    return (
        <div className={`devops-terminal ${className}`} aria-hidden="true">
            <div className="devops-terminal__chrome">
                <span />
                <span />
                <span />
                <p>jbrau@edge:~</p>
            </div>
            <div className="devops-terminal__body" ref={bodyRef}>
                {lines.map((line, i) => (
                    <p
                        key={`${i}-${line.text}`}
                        className={`devops-terminal__line devops-terminal__line--${line.kind}`}
                    >
                        {line.kind === 'cmd' && <span className="devops-terminal__prompt">$</span>}
                        {line.text}
                    </p>
                ))}
                {typing !== '' && (
                    <p className="devops-terminal__line devops-terminal__line--cmd">
                        <span className="devops-terminal__prompt">$</span>
                        {typing}
                        <span className="devops-terminal__caret" />
                    </p>
                )}
                {typing === '' && (
                    <p className="devops-terminal__line devops-terminal__line--cmd">
                        <span className="devops-terminal__prompt">$</span>
                        <span className="devops-terminal__caret" />
                    </p>
                )}
            </div>
        </div>
    )
}

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

export default DevOpsTerminal
