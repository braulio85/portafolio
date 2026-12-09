/**
 * @author Braulio Echeverría
 * @date 2025-05-10
 * @description This provider manages the navigation between sections and categories in the application.
 */

import React, { createContext, useContext, useEffect, useState } from 'react'
import { useLocation } from '/src/providers/LocationProvider.jsx'
import { useLanguage } from '/src/providers/LanguageProvider.jsx'
import { useScheduler } from '/src/hooks/scheduler.js'

function NavigationProvider({ children, sections, categories }) {
    const language = useLanguage()
    const location = useLocation()
    const scheduler = useScheduler()

    const [didMount, setDidMount] = useState(false)
    const [ignoreNextLocationEvent, setIgnoreNextLocationEvent] = useState(false)
    const [shouldForceScrollToTopCount, setShouldForceScrollToTopCount] = useState(0)
    const [targetSection, setTargetSection] = useState(null)
    const [previousSection, setPreviousSection] = useState(null)
    const [sectionLinks, setSectionLinks] = useState([])
    const [categoryLinks, setCategoryLinks] = useState([])

    /** @constructs **/
    useEffect(() => {
        setDidMount(true)
        _updateLinks(null, null)
        return () => setDidMount(false)
    }, [null])

    useEffect(() => {
        _updateLinks(targetSection, targetSection?.category)
    }, [language.getSelectedLanguage()])

    /** Hash / popstate **/
    useEffect(() => {
        if (ignoreNextLocationEvent) {
            setIgnoreNextLocationEvent(false)
            return
        }

        const locationSection = location.getActiveSection()
        if (!locationSection) return
        activateSection(locationSection, { scroll: Boolean(targetSection) })
    }, [location.getActiveSection()])

    const _scrollToSection = (section) => {
        if (!section) return
        const el = document.getElementById(`section-${section.id}`)
        if (!el) return
        const offset = 76
        const top = el.getBoundingClientRect().top + window.scrollY - offset
        window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' })
    }

    const activateSection = (section, { scroll = false, syncHash = false } = {}) => {
        if (!section) return
        setPreviousSection(targetSection)
        setTargetSection(section)
        _updateLinks(section, section.category)

        if (scroll) _scrollToSection(section)

        if (syncHash) {
            setIgnoreNextLocationEvent(true)
            location.goToSection(section)
            scheduler.clearAllWithTag('set-ignore-next-location-event')
            scheduler.schedule(
                () => setIgnoreNextLocationEvent(false),
                120,
                'set-ignore-next-location-event'
            )
        }
    }

    const syncActiveSection = (section) => {
        if (!section || targetSection?.id === section.id) return
        setPreviousSection(targetSection)
        setTargetSection(section)
        _updateLinks(section, section.category)
        setIgnoreNextLocationEvent(true)
        if (window.location.hash.replace('#', '') !== section.id) {
            history.replaceState(null, '', `#${section.id}`)
            window.dispatchEvent(new HashChangeEvent('hashchange'))
        }
        scheduler.clearAllWithTag('set-ignore-next-location-event')
        scheduler.schedule(
            () => setIgnoreNextLocationEvent(false),
            120,
            'set-ignore-next-location-event'
        )
    }

    const navigateToSection = (section) => {
        if (!section) return
        if (targetSection?.id === section.id) {
            _scrollToSection(section)
            return
        }
        activateSection(section, { scroll: true, syncHash: true })
    }

    const navigateToSectionWithId = (sectionId) => {
        const section = sections.find(({ id }) => id === sectionId)
        navigateToSection(section)
    }

    const navigateToSectionWithLink = (href) => {
        if (href.startsWith('#cat:')) {
            const categoryId = href.replaceAll('#cat:', '')
            const category = categories.find(({ id }) => id === categoryId)
            if (!category) return
            const sectionId =
                location.visitHistoryByCategory[category.id] || category.sections[0].id
            navigateToSectionWithId(sectionId)
            return
        }

        const sectionId = href.replaceAll('#', '')
        const section = sections.find(({ id }) => id === sectionId)
        navigateToSection(section)
    }

    const isTransitioning = () => false

    const _updateLinks = (activeSection, targetCategory) => {
        const nextSectionLinks = sections.map(({ id, categoryId, faIcon, data }) => ({
            id,
            categoryId,
            href: `#${id}`,
            label: language.getTranslation(data?.title?.locales, 'title_short_nav'),
            faIcon,
            active: activeSection?.id === id,
        }))

        const nextCategoryLinks = categories.map(({ id, faIcon, locales }) => ({
            id,
            href: `#cat:${id}`,
            label: language.getTranslation(locales, 'title'),
            faIcon,
            active: targetCategory?.id === id,
        }))

        setSectionLinks(nextSectionLinks)
        setCategoryLinks(nextCategoryLinks)
    }

    const forceScrollToTop = () => {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        setShouldForceScrollToTopCount((prev) => prev + 1)
    }

    return (
        <NavigationContext.Provider
            value={{
                targetSection,
                previousSection,
                nextSection: null,
                scheduledNextSection: null,
                sectionLinks,
                categoryLinks,
                transitionStatus: NavigationProvider.TransitionStatus.NONE,
                shouldForceScrollToTopCount,
                navigateToSectionWithLink,
                navigateToSection,
                navigateToSectionWithId,
                isTransitioning,
                forceScrollToTop,
                syncActiveSection,
            }}
        >
            {didMount && children}
        </NavigationContext.Provider>
    )
}

NavigationProvider.TransitionStatus = {
    NONE: 'transition_status_none',
    RUNNING: 'transition_status_running',
    FINISHING: 'transition_status_finishing',
}

const NavigationContext = createContext(null)
/**
 * @return {{
 *    targetSection: Object,
 *    previousSection: Object,
 *    nextSection: Object,
 *    scheduledNextSection: Object,
 *    sectionLinks: Array,
 *    categoryLinks: Array,
 *    transitionStatus: String,
 *    shouldForceScrollToTopCount: Number,
 *    navigateToSectionWithLink: Function,
 *    navigateToSection: Function,
 *    navigateToSectionWithId: Function,
 *    isTransitioning: Function,
 *    forceScrollToTop: Function,
 * }}
 */
export const useNavigation = () => useContext(NavigationContext)

export default NavigationProvider
