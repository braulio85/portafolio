import './LayoutScroll.scss'
import React, { useEffect } from 'react'
import SectionBody from '/src/components/sections/SectionBody.jsx'
import { useLanguage } from '/src/providers/LanguageProvider.jsx'
import { useNavigation } from '/src/providers/NavigationProvider.jsx'
import { useLocation } from '/src/providers/LocationProvider.jsx'
import { useUtils } from '/src/hooks/utils.js'

function LayoutScroll({ sections = [], profile }) {
    const language = useLanguage()
    const navigation = useNavigation()
    const location = useLocation()
    const utils = useUtils()
    const profilePictureUrl = utils.file.resolvePath(
        language.parseJsonText(profile?.profilePictureUrl) || 'images/pictures/profile-picture.webp'
    )

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((e) => e.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
                if (!visible) return
                const sectionId = visible.target.getAttribute('data-section-id')
                if (!sectionId) return
                const section = sections.find((s) => s.id === sectionId)
                if (section && location.getActiveSection()?.id !== section.id) {
                    navigation.syncActiveSection?.(section)
                }
            },
            { rootMargin: '-20% 0px -55% 0px', threshold: [0.15, 0.35, 0.55] }
        )

        sections.forEach((section) => {
            const el = document.getElementById(`section-${section.id}`)
            if (el) observer.observe(el)
        })

        return () => observer.disconnect()
    }, [sections, language.getSelectedLanguage()?.id])

    return (
        <main className="layout-scroll" role="main">
            {sections.map((section, index) => {
                const titlePrefix = language.getTranslation(
                    section.data?.title?.locales,
                    'title_long_prefix',
                    ''
                )
                const titleLong = language.getTranslation(
                    section.data?.title?.locales,
                    'title_long',
                    ''
                )
                const isHero = section.id === 'about'

                return (
                    <section
                        key={section.id}
                        id={`section-${section.id}`}
                        data-section-id={section.id}
                        className={`layout-scroll__section ${isHero ? 'layout-scroll__section--hero' : ''} reveal-on-scroll`}
                        style={{ '--reveal-delay': `${Math.min(index * 40, 200)}ms` }}
                    >
                        <div className="layout-scroll__inner">
                            {!isHero && (
                                <header className="layout-scroll__header">
                                    {titlePrefix && (
                                        <p className="layout-scroll__prefix">{titlePrefix}</p>
                                    )}
                                    <h2
                                        className="layout-scroll__title"
                                        dangerouslySetInnerHTML={{
                                            __html: (titleLong || '').replace(
                                                /\{\{([^}]+)\}\}/g,
                                                '<span>$1</span>'
                                            ),
                                        }}
                                    />
                                </header>
                            )}

                            {isHero && (
                                <header className="layout-scroll__hero">
                                    <div className="layout-scroll__hero-copy">
                                        <p className="layout-scroll__eyebrow">jbrau.dev</p>
                                        <h1
                                            className="layout-scroll__brand"
                                            dangerouslySetInnerHTML={{
                                                __html: (titleLong || profile?.name || '').replace(
                                                    /\{\{([^}]+)\}\}/g,
                                                    '<span>$1</span>'
                                                ),
                                            }}
                                        />
                                        <p className="layout-scroll__tagline">
                                            {language.getTranslation(
                                                profile?.locales,
                                                'roles',
                                                []
                                            )?.[0] || 'Full Stack Developer'}
                                            {' · '}
                                            {language.getTranslation(
                                                profile?.locales,
                                                'roles',
                                                []
                                            )?.[1] || 'EdTech / AI Builder'}
                                            {' · '}
                                            {language.getTranslation(
                                                profile?.locales,
                                                'roles',
                                                []
                                            )?.[2] || 'Educator'}
                                        </p>
                                        <div className="layout-scroll__hero-actions">
                                            <button
                                                type="button"
                                                className="layout-scroll__cta layout-scroll__cta--primary"
                                                onClick={() =>
                                                    navigation.navigateToSectionWithId('portfolio')
                                                }
                                            >
                                                {language.getSelectedLanguage()?.id === 'es'
                                                    ? 'Ver trabajo'
                                                    : 'See work'}
                                            </button>
                                            <button
                                                type="button"
                                                className="layout-scroll__cta"
                                                onClick={() =>
                                                    navigation.navigateToSectionWithId('contact')
                                                }
                                            >
                                                {language.getSelectedLanguage()?.id === 'es'
                                                    ? 'Contactar'
                                                    : 'Contact'}
                                            </button>
                                        </div>
                                    </div>
                                    <div className="layout-scroll__hero-photo">
                                        <img
                                            src={profilePictureUrl}
                                            alt={profile?.name || 'Profile'}
                                            width="320"
                                            height="320"
                                            loading="eager"
                                            decoding="async"
                                        />
                                    </div>
                                </header>
                            )}

                            <div className="layout-scroll__body">
                                <SectionBody section={section} />
                            </div>
                        </div>
                    </section>
                )
            })}
        </main>
    )
}

export default LayoutScroll
