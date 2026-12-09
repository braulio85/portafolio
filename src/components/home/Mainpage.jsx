import './Mainpage.scss'
import React from 'react'
import ParticleNetwork from '/src/components/home/ParticleNetwork.jsx'
import DevOpsTerminal from '/src/components/home/DevOpsTerminal.jsx'
import { useLanguage } from '/src/providers/LanguageProvider.jsx'
import { useNavigation } from '/src/providers/NavigationProvider.jsx'
import { useUtils } from '/src/hooks/utils.js'

function Mainpage({ profile }) {
    const language = useLanguage()
    const navigation = useNavigation()
    const utils = useUtils()

    const isEs = language.getSelectedLanguage()?.id === 'es'
    const name =
        language.getTranslation(profile?.locales, 'localized_name_stylized', null) ||
        language.getTranslation(profile?.locales, 'localized_name', null) ||
        profile?.name ||
        'Braulio Echeverría'
    const roles = language.getTranslation(profile?.locales, 'roles', []) || []
    const photo = utils.file.resolvePath(
        language.parseJsonText(profile?.profilePictureUrl) || 'images/pictures/profile-picture.jpg'
    )

    return (
        <section className="mainpage" aria-label="Home">
            <ParticleNetwork className="mainpage__particles" />

            <div className="mainpage__inner">
                <div className="mainpage__copy">
                    <p className="mainpage__eyebrow">jbrau.dev</p>
                    <h1
                        className="mainpage__title"
                        dangerouslySetInnerHTML={{
                            __html: String(name).replace(/\{\{([^}]+)\}\}/g, '<span>$1</span>'),
                        }}
                    />
                    <p className="mainpage__tagline">
                        {roles.filter(Boolean).join(' · ') || 'Full Stack · EdTech / AI · Educator'}
                    </p>
                    <p className="mainpage__lede">
                        {isEs
                            ? 'Plataformas EdTech, edge endurecido y entrega DevOps — una sección a la vez.'
                            : 'EdTech platforms, hardened edge, and DevOps delivery — one section at a time.'}
                    </p>

                    <div className="mainpage__actions">
                        <button
                            type="button"
                            className="mainpage__cta mainpage__cta--primary"
                            onClick={() => navigation.navigateToSectionWithId('about')}
                        >
                            {isEs ? 'Entrar al portafolio' : 'Enter portfolio'}
                        </button>
                        <button
                            type="button"
                            className="mainpage__cta"
                            onClick={() => navigation.navigateToSectionWithId('portfolio')}
                        >
                            {isEs ? 'Ver trabajo' : 'See work'}
                        </button>
                        <button
                            type="button"
                            className="mainpage__cta"
                            onClick={() => navigation.navigateToSectionWithId('contact')}
                        >
                            {isEs ? 'Contactar' : 'Contact'}
                        </button>
                    </div>
                </div>

                <div className="mainpage__stage">
                    <div className="mainpage__photo">
                        <img
                            src={photo}
                            alt={profile?.name || 'Profile'}
                            width="320"
                            height="320"
                            loading="eager"
                            decoding="async"
                        />
                    </div>
                    <DevOpsTerminal className="mainpage__terminal" />
                </div>
            </div>
        </section>
    )
}

export default Mainpage
