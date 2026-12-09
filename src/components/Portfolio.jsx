import { useEffect } from 'react'
import Layout from '/src/components/layout/Layout.jsx'
import { useData } from '/src/providers/DataProvider.jsx'
import { useLanguage } from '/src/providers/LanguageProvider.jsx'
import { useLocation } from '/src/providers/LocationProvider.jsx'
import { useNavigation } from '/src/providers/NavigationProvider.jsx'
import LayoutImageCache from '/src/components/layout/LayoutImageCache.jsx'
import LayoutSlideshow from '/src/components/layout/LayoutSlideshow.jsx'
import NavSticky from '/src/components/nav/NavSticky.jsx'
import SectionRail from '/src/components/nav/SectionRail.jsx'
import Mainpage from '/src/components/home/Mainpage.jsx'

function Portfolio() {
    const data = useData()
    const language = useLanguage()
    const location = useLocation()
    const navigation = useNavigation()

    useEffect(() => {
        if (navigation?.viewMode === 'home') {
            document.title = 'Braulio Echeverría | Full Stack · EdTech / AI Builder · Docente'
            return
        }

        if (navigation?.targetSection) {
            const sectionTitle = language?.getTranslation(
                navigation.targetSection.data?.title?.locales,
                'title_short_nav'
            )
            document.title = `Braulio Echeverría | ${sectionTitle}`
        } else {
            document.title = 'Braulio Echeverría | Full Stack · EdTech / AI Builder · Docente'
        }
    }, [navigation?.targetSection, navigation?.viewMode, language])

    if (!data || !language || !location || !navigation) {
        window.location.reload()
        return
    }

    const profile = data.getProfile()
    const settings = data.getSettings()
    const sections = data.getSections()
    const backgroundStyle = settings.templateSettings.backgroundStyle
    const sectionLinks = navigation.sectionLinks
    const isHome = navigation.viewMode === 'home'

    return (
        <Layout id={'react-portfolio'} backgroundStyle={backgroundStyle}>
            <LayoutImageCache profile={profile} settings={settings} sections={sections} />
            <NavSticky profile={profile} sectionLinks={sectionLinks} />
            <SectionRail sectionLinks={sectionLinks} />

            <div className={`portfolio-shell ${isHome ? 'portfolio-shell--home' : ''}`}>
                {isHome ? (
                    <Mainpage profile={profile} />
                ) : (
                    <LayoutSlideshow
                        sections={sections}
                        currentSection={navigation.targetSection}
                        previousSection={navigation.previousSection}
                    />
                )}
            </div>
        </Layout>
    )
}

export default Portfolio
