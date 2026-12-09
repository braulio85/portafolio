import './SectionRail.scss'
import React from 'react'
import { useNavigation } from '/src/providers/NavigationProvider.jsx'

function SectionRail({ sectionLinks = [] }) {
    const navigation = useNavigation()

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
                className="section-rail__top is-visible"
                aria-label="Inicio"
                title="Inicio"
                onClick={() => navigation.navigateToHome()}
            >
                ↑
            </button>
        </aside>
    )
}

export default SectionRail
