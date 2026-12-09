import './SectionRail.scss'
import React, { useEffect, useState } from 'react'
import { useNavigation } from '/src/providers/NavigationProvider.jsx'

function SectionRail({ sectionLinks = [] }) {
    const navigation = useNavigation()
    const [showTop, setShowTop] = useState(false)

    useEffect(() => {
        const onScroll = () => setShowTop(window.scrollY > 480)
        onScroll()
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => window.removeEventListener('scroll', onScroll)
    }, [])

    if (!sectionLinks.length) return null

    return (
        <aside className="section-rail" aria-label="Secciones">
            <div className="section-rail__dots">
                {sectionLinks.map((link) => (
                    <button
                        key={link.id}
                        type="button"
                        className={`section-rail__dot ${link.active ? 'is-active' : ''}`}
                        aria-label={link.label}
                        title={link.label}
                        onClick={() => navigation.navigateToSectionWithLink(link.href)}
                    />
                ))}
            </div>

            <button
                type="button"
                className={`section-rail__top ${showTop ? 'is-visible' : ''}`}
                aria-label="Volver arriba"
                title="Volver arriba"
                onClick={() => navigation.navigateToSectionWithId('about')}
            >
                ↑
            </button>
        </aside>
    )
}

export default SectionRail
