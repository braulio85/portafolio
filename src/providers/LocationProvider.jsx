/**
 * @author Braulio Echeverría
 * @date 2025-05-10
 * @description Router for hash-based sections plus #home landing.
 */

import React, { createContext, useContext, useEffect, useState } from 'react'

const HOME_HASH = 'home'

function LocationProvider({ children, sections, categories }) {
    const [didMount, setDidMount] = useState(false)
    const [activeSectionId, setActiveSectionId] = useState(null)
    const [isHome, setIsHome] = useState(true)
    const [nextSectionId, setNextSectionId] = useState(null)
    const [visitHistoryByCategory, setVisitHistoryByCategory] = useState({})
    const [visitedSectionsCount, setVisitedSectionsCount] = useState(0)

    useEffect(() => {
        setDidMount(true)
        window.addEventListener('popstate', _onHashEvent)
        window.addEventListener('hashchange', _onHashEvent)
        _onHashEvent()

        return () => {
            window.removeEventListener('popstate', _onHashEvent)
            window.removeEventListener('hashchange', _onHashEvent)
            setDidMount(false)
        }
    }, [])

    useEffect(() => {
        if (!nextSectionId) return
        _toNextSection()
    }, [nextSectionId])

    const getActiveSection = () => {
        if (isHome) return null
        return sections.find((section) => section.id === activeSectionId) || null
    }

    const getActiveCategory = () => {
        const activeSection = getActiveSection()
        if (!activeSection) return null
        return activeSection.category
    }

    const isSectionActive = (section) => {
        return !isHome && activeSectionId === section.id
    }

    const isCategoryActive = (category) => {
        const activeSection = getActiveSection()
        if (!activeSection) return false
        return activeSection.category.id === category.id
    }

    const isHomeView = () => isHome

    const goToHome = () => {
        if (window.location.hash.replace('#', '') === HOME_HASH) {
            setIsHome(true)
            setActiveSectionId(null)
            return
        }
        window.location.hash = HOME_HASH
    }

    const goToSection = (section) => {
        if (!section) return
        if (!isHome && activeSectionId === section.id) return
        window.location.hash = section.id
    }

    const goToSectionWithId = (sectionId) => {
        if (sectionId === HOME_HASH) {
            goToHome()
            return
        }
        const section = sections.find((section) => section.id === sectionId)
        if (section) goToSection(section)
    }

    const goToCategory = (category) => {
        if (!category) return
        const targetSectionId = visitHistoryByCategory[category.id]
        const targetSection = sections.find((section) => section.id === targetSectionId)
        goToSection(targetSection || category.sections[0])
    }

    const goToCategoryWithId = (categoryId) => {
        const category = categories.find((category) => category.id === categoryId)
        if (category) goToCategory(category)
    }

    const _onHashEvent = () => {
        const hash = window.location.hash.replace('#', '')

        if (!hash || hash === HOME_HASH) {
            setIsHome(true)
            setActiveSectionId(null)
            setNextSectionId(null)
            if (!hash) {
                history.replaceState(null, '', `#${HOME_HASH}`)
            }
            return
        }

        const targetSection = sections.find((section) => section.id === hash)
        if (targetSection) {
            setIsHome(false)
            setNextSectionId(targetSection.id)
        } else {
            goToHome()
        }
    }

    const _toNextSection = () => {
        setActiveSectionId(nextSectionId)
        setIsHome(false)

        const section = sections.find((section) => section.id === nextSectionId)
        const category = section?.category
        setVisitedSectionsCount((prevState) => prevState + 1)

        if (section && category) {
            setVisitHistoryByCategory((prevState) => ({
                ...prevState,
                [category.id]: section.id,
            }))
        }
    }

    return (
        <LocationContext.Provider
            value={{
                homeActive: isHome,
                activeSectionId,
                getActiveSection,
                getActiveCategory,
                isSectionActive,
                isCategoryActive,
                isHomeView,
                goToHome,
                goToSection,
                goToSectionWithId,
                goToCategory,
                goToCategoryWithId,
                visitedSectionsCount,
                visitHistoryByCategory,
            }}
        >
            {didMount && children}
        </LocationContext.Provider>
    )
}

const LocationContext = createContext(null)

export const useLocation = () => useContext(LocationContext)

export default LocationProvider
