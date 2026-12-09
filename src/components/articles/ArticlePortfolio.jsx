import './ArticlePortfolio.scss'
import React, { useState } from 'react'
import Article from '/src/components/articles/base/Article.jsx'
import Transitionable from '/src/components/capabilities/Transitionable.jsx'
import { useViewport } from '/src/providers/ViewportProvider.jsx'
import { useConstants } from '/src/hooks/constants.js'
import ArticleItemPreviewMenu from '/src/components/articles/partials/ArticleItemPreviewMenu.jsx'
import { useLanguage } from '/src/providers/LanguageProvider.jsx'
import { useSanitizer } from '/src/hooks/sanitizer.js'
import { useUtils } from '/src/hooks/utils.js'

function ArticlePortfolio({ dataWrapper, id }) {
    const [selectedItemCategoryId, setSelectedItemCategoryId] = useState(null)

    return (
        <Article
            id={dataWrapper.uniqueId}
            type={Article.Types.SPACING_DEFAULT}
            dataWrapper={dataWrapper}
            className={`article-portfolio`}
            selectedItemCategoryId={selectedItemCategoryId}
            setSelectedItemCategoryId={setSelectedItemCategoryId}
        >
            <ArticlePortfolioItems
                dataWrapper={dataWrapper}
                selectedItemCategoryId={selectedItemCategoryId}
            />
        </Article>
    )
}

function ArticlePortfolioItems({ dataWrapper, selectedItemCategoryId }) {
    const constants = useConstants()
    const language = useLanguage()
    const viewport = useViewport()

    const filteredItems = dataWrapper.getOrderedItemsFilteredBy(selectedItemCategoryId)
    const customBreakpoint = viewport.getCustomBreakpoint(
        constants.SWIPER_BREAKPOINTS_FOR_THREE_SLIDES
    )

    const itemsPerRow = Math.min(customBreakpoint?.slidesPerView || 1, 2)
    const itemsPerRowClass = `article-portfolio-items-${itemsPerRow}-per-row`

    const refreshFlag = dataWrapper.categories?.length
        ? selectedItemCategoryId + '-' + language.getSelectedLanguage()?.id
        : language.getSelectedLanguage()?.id

    if (dataWrapper.categories?.length) {
        return (
            <Transitionable
                id={dataWrapper.uniqueId}
                refreshFlag={refreshFlag}
                delayBetweenItems={80}
                animation={Transitionable.Animations.POP}
                className={`article-portfolio-items ${itemsPerRowClass}`}
            >
                {filteredItems.map((itemWrapper, key) => (
                    <ArticlePortfolioItem itemWrapper={itemWrapper} key={key} />
                ))}
            </Transitionable>
        )
    }

    return (
        <div className={`article-portfolio-items ${itemsPerRowClass} mb-3 mb-lg-2`}>
            {filteredItems.map((itemWrapper, key) => (
                <ArticlePortfolioItem itemWrapper={itemWrapper} key={key} />
            ))}
        </div>
    )
}

function ArticlePortfolioItem({ itemWrapper }) {
    const utils = useUtils()
    const cover = itemWrapper.img || itemWrapper.preview?.screenshots?.[0] || null
    const coverSrc = cover ? utils.file.resolvePath(cover) : null

    return (
        <article className={`article-portfolio-item`}>
            {coverSrc && (
                <div className="article-portfolio-item-cover">
                    <img src={coverSrc} alt="" loading="lazy" width="640" height="360" />
                </div>
            )}

            <div className="article-portfolio-item-content">
                <ArticlePortfolioItemTitle itemWrapper={itemWrapper} />
                <ArticlePortfolioItemBody itemWrapper={itemWrapper} />
                <ArticlePortfolioItemFooter itemWrapper={itemWrapper} />
            </div>
        </article>
    )
}

function ArticlePortfolioItemTitle({ itemWrapper }) {
    const sanitizer = useSanitizer()

    return (
        <div className={`article-portfolio-item-title`}>
            <p
                className={`article-portfolio-item-title-category text-2`}
                dangerouslySetInnerHTML={sanitizer.sanitizeForReact(itemWrapper.category?.label)}
            />
            <h3
                className={`article-portfolio-item-title-main`}
                dangerouslySetInnerHTML={sanitizer.sanitizeForReact(
                    itemWrapper.locales.title || itemWrapper.placeholder
                )}
            />
        </div>
    )
}

function ArticlePortfolioItemBody({ itemWrapper }) {
    const sanitizer = useSanitizer()

    return (
        <div className={`article-portfolio-item-body`}>
            <div
                className={`article-portfolio-item-body-description text-2`}
                dangerouslySetInnerHTML={sanitizer.sanitizeForReact(itemWrapper.locales.text)}
            />
        </div>
    )
}

function ArticlePortfolioItemFooter({ itemWrapper }) {
    const hasPreview = itemWrapper.preview
    const hasPreviewLinks = itemWrapper.preview?.hasLinks
    const hasScreenshotsOrVideo = itemWrapper.preview?.hasScreenshotsOrYoutubeVideo

    const previewMenuAvailable = hasPreview && (hasPreviewLinks || hasScreenshotsOrVideo)
    if (!previewMenuAvailable) return null

    return (
        <div className={`article-portfolio-item-footer`}>
            <ArticleItemPreviewMenu
                itemWrapper={itemWrapper}
                spaceBetween={true}
                className={`article-portfolio-item-footer-menu`}
            />
        </div>
    )
}

export default ArticlePortfolio
