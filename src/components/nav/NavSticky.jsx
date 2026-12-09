import './NavSticky.scss'
import React, { useEffect, useState } from 'react'
import { useNavigation } from '/src/providers/NavigationProvider.jsx'
import { useLanguage } from '/src/providers/LanguageProvider.jsx'
import { useData } from '/src/providers/DataProvider.jsx'
import { useUtils } from '/src/hooks/utils.js'
import NavToolLanguagePicker from '/src/components/nav/tools/NavToolLanguagePicker.jsx'
import NavToolResumeDownloader from '/src/components/nav/tools/NavToolResumeDownloader.jsx'

function NavSticky({ profile, sectionLinks = [] }) {
    const navigation = useNavigation()
    const language = useLanguage()
    const data = useData()
    const utils = useUtils()
    const [scrolled, setScrolled] = useState(false)
    const [menuOpen, setMenuOpen] = useState(false)

    const brand =
        language.getTranslation(profile?.locales, 'localized_name', null) ||
        profile?.name ||
        'Braulio'
    const profilePictureUrl = utils.file.resolvePath(
        language.parseJsonText(profile?.profilePictureUrl) || 'images/pictures/profile-picture.webp'
    )

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24)
        onScroll()
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => window.removeEventListener('scroll', onScroll)
    }, [])

    const onNavigate = (href) => {
        setMenuOpen(false)
        navigation.navigateToSectionWithLink(href)
    }

    return (
        <header
            className={`nav-sticky ${scrolled ? 'nav-sticky--scrolled' : ''} ${menuOpen ? 'nav-sticky--open' : ''}`}
        >
            <div className="nav-sticky__inner">
                <a
                    className="nav-sticky__brand"
                    href="#about"
                    onClick={(e) => {
                        e.preventDefault()
                        onNavigate('#about')
                    }}
                >
                    <img
                        className="nav-sticky__avatar"
                        src={profilePictureUrl}
                        alt=""
                        width="36"
                        height="36"
                        loading="eager"
                        decoding="async"
                    />
                    <span>{brand}</span>
                </a>

                <button
                    type="button"
                    className="nav-sticky__toggle"
                    aria-expanded={menuOpen}
                    aria-label="Menu"
                    onClick={() => setMenuOpen((v) => !v)}
                >
                    <span />
                    <span />
                </button>

                <nav className="nav-sticky__links" aria-label="Primary">
                    {sectionLinks.map((link) => (
                        <a
                            key={link.id}
                            href={link.href}
                            className={`nav-sticky__link ${link.active ? 'is-active' : ''}`}
                            onClick={(e) => {
                                e.preventDefault()
                                onNavigate(link.href)
                            }}
                        >
                            {link.label}
                        </a>
                    ))}
                </nav>

                <div className="nav-sticky__tools">
                    <NavToolLanguagePicker />
                    {data?.getProfile?.() && <NavToolResumeDownloader />}
                </div>
            </div>
        </header>
    )
}

export default NavSticky
