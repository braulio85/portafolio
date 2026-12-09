/**
 * @author Braulio Echeverría
 * @date 2025-05-10
 * @description Navigation between portfolio sections (one-at-a-time) plus home landing.
 */

import React, { createContext, useContext, useEffect, useState } from 'react'
import { useLocation } from '/src/providers/LocationProvider.jsx'
import { useLanguage } from '/src/providers/LanguageProvider.jsx'
import { useConstants } from '/src/hooks/constants.js'
import { useScheduler } from '/src/hooks/scheduler.js'
import { useFeedbacks } from '/src/providers/FeedbacksProvider.jsx'

function NavigationProvider({ children, sections, categories }) {
    const language = useLanguage()
    const location = useLocation()
    const feedbacks = useFeedbacks()
    const constants = useConstants()
    const scheduler = useScheduler()

    const [didMount, setDidMount] = useState(false)
    const [transitionStatus, setTransitionStatus] = useState(
        NavigationProvider.TransitionStatus.NONE
    )
    const [transitionEnabled, setTransitionEnabled] = useState(true)
    const [ignoreNextLocationEvent, setIgnoreNextLocationEvent] = useState(false)
    const [shouldForceScrollToTopCount, setShouldForceScrollToTopCount] = useState(0)

    const [viewMode, setViewMode] = useState('home') // 'home' | 'section'
    const [targetSection, setTargetSection] = useState(null)
    const [previousSection, setPreviousSection] = useState(null)
    const [nextSection, setNextSection] = useState(null)
    const [scheduledNextSection, setScheduledNextSection] = useState(null)

    const [sectionLinks, setSectionLinks] = useState([])
    const [categoryLinks, setCategoryLinks] = useState([])

    const canTransitionToNextSection =
        nextSection && transitionStatus === NavigationProvider.TransitionStatus.NONE

    useEffect(() => {
        setDidMount(true)
        _updateLinks(null, null, 'home')
        return () => setDidMount(false)
    }, [null])

    useEffect(() => {
        _updateLinks(targetSection, targetSection?.category, viewMode)
    }, [language.getSelectedLanguage()])

    useEffect(() => {
        if (!canTransitionToNextSection) return
        _startTransition()
    }, [canTransitionToNextSection])

    const _startTransition = () => {
        setPreviousSection(targetSection)
        setTargetSection(nextSection)
        setViewMode('section')
        _updateLinks(nextSection, nextSection.category, 'section')

        if (!transitionEnabled) {
            setTransitionStatus(NavigationProvider.TransitionStatus.FINISHING)
            return
        }

        setTransitionStatus(NavigationProvider.TransitionStatus.RUNNING)
        scheduler.clearAllWithTag('transition-to-next-section')
        scheduler.schedule(
            () => {
                setTransitionStatus(NavigationProvider.TransitionStatus.FINISHING)
            },
            constants.SECTION_TRANSITION_TOTAL_TIME,
            'transition-to-next-section'
        )
    }

    useEffect(() => {
        const isRunning = transitionStatus === NavigationProvider.TransitionStatus.RUNNING
        const isFinishing = transitionStatus === NavigationProvider.TransitionStatus.FINISHING

        feedbacks.setAnimatedCursorLocked?.(isRunning)

        if (isFinishing) _finishTransition()
    }, [transitionStatus])

    const _finishTransition = () => {
        if (!scheduledNextSection) {
            setNextSection(null)
            setScheduledNextSection(null)

            setIgnoreNextLocationEvent(true)
            location.goToSection(targetSection)

            scheduler.clearAllWithTag('set-ignore-next-location-event')
            scheduler.schedule(
                () => {
                    setIgnoreNextLocationEvent(false)
                },
                100,
                'set-ignore-next-location-event'
            )
            setTransitionStatus(NavigationProvider.TransitionStatus.NONE)
            return
        }

        setTransitionStatus(NavigationProvider.TransitionStatus.NONE)
        setNextSection(scheduledNextSection)
        setScheduledNextSection(null)
    }

    useEffect(() => {
        if (!scheduledNextSection) {
            scheduler.clearAllWithTag('scheduled-next-section-spinner')
            scheduler.schedule(
                () => {
                    feedbacks.setActivitySpinnerVisible?.(
                        false,
                        'scheduled-next-section',
                        language.getString('loading')
                    )
                },
                300,
                'scheduled-next-section-spinner'
            )
        } else {
            feedbacks.setActivitySpinnerVisible?.(
                true,
                'scheduled-next-section',
                language.getString('loading')
            )
        }
    }, [scheduledNextSection])

    useEffect(() => {
        if (
            !nextSection &&
            scheduledNextSection &&
            transitionStatus === NavigationProvider.TransitionStatus.NONE
        ) {
            setNextSection(scheduledNextSection)
            setScheduledNextSection(null)
        }
    }, [
        !nextSection &&
            scheduledNextSection &&
            transitionStatus === NavigationProvider.TransitionStatus.NONE,
    ])

    /** Sync from LocationProvider (hash) **/
    useEffect(() => {
        if (ignoreNextLocationEvent) {
            setIgnoreNextLocationEvent(false)
            return
        }

        if (location.homeActive) {
            if (viewMode !== 'home') navigateToHome({ syncHash: false })
            return
        }

        const locationSection = location.getActiveSection()
        if (!locationSection) return
        setTransitionEnabled(Boolean(targetSection) || viewMode === 'section')
        if (targetSection?.id !== locationSection.id) {
            navigateToSection(locationSection)
        }
    }, [location.homeActive, location.activeSectionId])

    const navigateToHome = ({ syncHash = true } = {}) => {
        scheduler.clearAllWithTag('transition-to-next-section')
        setNextSection(null)
        setScheduledNextSection(null)
        setPreviousSection(targetSection)
        setTargetSection(null)
        setViewMode('home')
        setTransitionStatus(NavigationProvider.TransitionStatus.NONE)
        _updateLinks(null, null, 'home')

        if (syncHash) {
            setIgnoreNextLocationEvent(true)
            location.goToHome?.()
            scheduler.clearAllWithTag('set-ignore-next-location-event')
            scheduler.schedule(
                () => setIgnoreNextLocationEvent(false),
                100,
                'set-ignore-next-location-event'
            )
        }
    }

    const navigateToSection = (section) => {
        if (!section) return

        if (viewMode === 'home') {
            setTransitionEnabled(true)
            setNextSection(section)
            return
        }

        if (!nextSection) {
            if (targetSection !== section) setNextSection(section)
            else forceScrollToTop()
        } else if (section !== nextSection) {
            setScheduledNextSection(section)
        }
    }

    const navigateToSectionWithId = (sectionId) => {
        if (sectionId === 'home') {
            navigateToHome({ syncHash: true })
            return
        }
        const section = sections.find(({ id }) => id === sectionId)
        navigateToSection(section)
    }

    const navigateToSectionWithLink = (href) => {
        setTransitionEnabled(true)

        if (href === '#home' || href === 'home') {
            navigateToHome({ syncHash: true })
            return
        }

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

    const isTransitioning = () => {
        return transitionStatus === NavigationProvider.TransitionStatus.RUNNING
    }

    const _updateLinks = (activeSection, targetCategory, mode = viewMode) => {
        const homeLink = {
            id: 'home',
            categoryId: null,
            href: '#home',
            label: language.getSelectedLanguage()?.id === 'es' ? 'Inicio' : 'Home',
            faIcon: 'fa-solid fa-house',
            active: mode === 'home',
        }

        const nextSectionLinks = [
            homeLink,
            ...sections.map(({ id, categoryId, faIcon, data }) => ({
                id,
                categoryId,
                href: `#${id}`,
                label: language.getTranslation(data?.title?.locales, 'title_short_nav'),
                faIcon,
                active: mode === 'section' && activeSection?.id === id,
            })),
        ]

        const nextCategoryLinks = categories.map(({ id, faIcon, locales }) => ({
            id,
            href: `#cat:${id}`,
            label: language.getTranslation(locales, 'title'),
            faIcon,
            active: mode === 'section' && targetCategory?.id === id,
        }))

        setSectionLinks(nextSectionLinks)
        setCategoryLinks(nextCategoryLinks)
    }

    const forceScrollToTop = () => {
        setShouldForceScrollToTopCount((prev) => prev + 1)
    }

    return (
        <NavigationContext.Provider
            value={{
                viewMode,
                targetSection,
                previousSection,
                nextSection,
                scheduledNextSection,
                sectionLinks,
                categoryLinks,
                transitionStatus,
                shouldForceScrollToTopCount,
                navigateToSectionWithLink,
                navigateToSection,
                navigateToSectionWithId,
                navigateToHome,
                isTransitioning,
                forceScrollToTop,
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

export const useNavigation = () => useContext(NavigationContext)

export default NavigationProvider
