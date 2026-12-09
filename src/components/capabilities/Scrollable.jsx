import './Scrollable.scss'
import React, { useEffect, useRef } from 'react'

/**
 * Native scroll container (replaces smooth-scrollbar for the new document-scroll shell).
 */
function Scrollable({
    id,
    children,
    className = '',
    pluginEnabled = true,
    shouldResetScroll = false,
    setShouldResetScroll = null,
}) {
    const ref = useRef(null)

    useEffect(() => {
        if (!shouldResetScroll || !ref.current) return
        ref.current.scrollTop = 0
        if (typeof setShouldResetScroll === 'function') setShouldResetScroll(false)
    }, [shouldResetScroll, setShouldResetScroll])

    return (
        <div
            id={id}
            ref={ref}
            className={`scrollable ${className} ${pluginEnabled ? 'scrollable-enabled' : ''}`}
        >
            {children}
        </div>
    )
}

export default Scrollable
