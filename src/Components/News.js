// News feed: breaking ticker, hero top stories, proper 2-col news grid,
// tabs (All Updates / Events / Official Posts) and pagination.
// Newest first; same-day ties broken by publish time (see useArticles).
import { React, useState, useEffect, useCallback } from "react";
import FeedCard from "./FeedCard";
import { isEvent, categoryOf } from "../utils/useArticles";
import { usePostView, recordPostClick, formatCount } from "../utils/analytics";
import { firstImageSrc } from "../utils/imageUrl";

// Posts per page — newest first, page 1 is the latest
const PAGE_SIZE = 6;
const HERO_COUNT = 3;

function Ticker({ articles }) {
    const top = articles.slice(0, 3);
    if (top.length === 0) return null;
    const items = [...top, ...top];
    return (
        <div className="gmk-ticker" aria-label="Breaking news">
            <span className="gmk-ticker-label">🔴 Breaking</span>
            <div className="gmk-ticker-viewport">
                <div className="gmk-ticker-track">
                    {items.map((a, i) => (
                        <span key={a.id + "-" + i} className="gmk-ticker-item" aria-hidden={i >= top.length}>
                            {a.title}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
}

function HeroSecondary({ article }) {
    const [imgOk, setImgOk] = useState(true);
    const bumpViews = useCallback(() => {}, []);
    const viewRef = usePostView(article.id, bumpViews);
    const img = firstImageSrc(article.urlToImage);
    const openStory = () => recordPostClick(article.id);
    return (
        <article className="gmk-hero-sec" ref={viewRef} onClick={openStory}>
            <div className="gmk-hero-sec-img">
                {img && imgOk ? (
                    <img src={img} alt={article.title} loading="lazy" onError={() => setImgOk(false)} />
                ) : (
                    <div className="gmk-news-img-fallback" aria-hidden="true">K</div>
                )}
            </div>
            <div className="gmk-hero-sec-body">
                <span className="gmk-cat">{categoryOf(article)}</span>
                <h3>{article.title}</h3>
                <p className="gmk-news-meta">
                    <span>{article.dateStr}</span>
                    <span className="gmk-meta-dot">•</span>
                    <span>👁 {formatCount(article.views || 0)} views</span>
                </p>
            </div>
        </article>
    );
}

function Hero({ articles }) {
    const [top, ...rest] = articles;
    const [imgOk, setImgOk] = useState(true);
    const bumpViews = useCallback(() => {}, []);
    const viewRef = usePostView(top.id, bumpViews);
    const img = firstImageSrc(top.urlToImage);
    const openStory = () => recordPostClick(top.id);
    const excerpt = (top.description || "").slice(0, 220);
    return (
        <section className="gmk-hero-news" aria-label="Top story">
            <article className="gmk-hero-main" ref={viewRef} onClick={openStory}>
                <div className="gmk-hero-img">
                    {img && imgOk ? (
                        <img src={img} alt={top.title} onError={() => setImgOk(false)} />
                    ) : (
                        <div className="gmk-news-img-fallback" aria-hidden="true">K</div>
                    )}
                    <span className="gmk-cat gmk-cat-hero">{categoryOf(top)}</span>
                </div>
                <div className="gmk-hero-body">
                    <h2>{top.title}</h2>
                    {excerpt && <p>{excerpt}{top.description && top.description.length > 220 ? "…" : ""}</p>}
                    <p className="gmk-news-meta">
                        <span>{top.dateStr}</span>
                        {top.source && top.source.name && <><span className="gmk-meta-dot">•</span><span>{top.source.name}</span></>}
                        <span className="gmk-meta-dot">•</span><span>👁 {formatCount(top.views || 0)} views</span>
                        <span className="gmk-meta-dot">•</span><span>❤️ {top.likes || 0} likes</span>
                    </p>
                </div>
            </article>
            <div className="gmk-hero-secondary">
                {rest.slice(0, 2).map((a) => (
                    <HeroSecondary key={a.id} article={a} />
                ))}
            </div>
        </section>
    );
}

function News({ articles, loading, loadError }) {
    let [tab, setTab] = useState("all");
    let [page, setPage] = useState(1);

    // Header/footer deep links: #events opens the Events tab, #updates opens All Updates
    useEffect(() => {
        const onHash = () => {
            if (window.location.hash === "#events") setTab("events");
            else if (window.location.hash === "#official") setTab("official");
            else if (window.location.hash === "#updates") setTab("all");
        };
        onHash();
        window.addEventListener("hashchange", onHash);
        return () => window.removeEventListener("hashchange", onHash);
    }, []);

    // Back to the first (newest) page whenever the tab changes
    useEffect(() => {
        setPage(1);
    }, [tab]);

    const goToPage = (p) => {
        setPage(p);
        const el = document.getElementById("updates");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    // "Official" = posts published from the MLA's official accounts (X embeds etc.)
    const events = articles.filter(isEvent);
    const official = articles.filter((a) => a.tweetUrl);
    const shown = tab === "events" ? events : tab === "official" ? official : articles;
    // All Updates leads with the hero (top 3) — those 3 never reappear in the grid,
    // on any page, so pagination never repeats a story.
    const useHeroLayout = tab === "all" && shown.length > HERO_COUNT;
    const showHero = useHeroLayout && page === 1;
    const gridAll = useHeroLayout ? shown.slice(HERO_COUNT) : shown;
    const pageCount = Math.max(1, Math.ceil(gridAll.length / PAGE_SIZE));
    const safePage = Math.min(page, pageCount);
    const pageItems = gridAll.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
    const emptyText = tab === "events"
        ? "No event posts yet — see All Updates."
        : tab === "official"
            ? "No official posts yet — see All Updates."
            : "No posts yet.";

    const from = gridAll.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
    const to = Math.min(gridAll.length, safePage * PAGE_SIZE);

    return (
        <section className="gmk-feed" id="updates">
            <Ticker articles={articles} />
            {showHero && <Hero articles={shown.slice(0, HERO_COUNT)} />}
            <div className="gmk-feed-tabs" id="events" role="tablist">
                <button type="button" role="tab" aria-selected={tab === "all"} className={"gmk-tab" + (tab === "all" ? " active" : "")} onClick={() => setTab("all")}>
                    📰 All Updates
                </button>
                <button type="button" role="tab" aria-selected={tab === "events"} className={"gmk-tab" + (tab === "events" ? " active" : "")} onClick={() => setTab("events")}>
                    📍 Events
                </button>
                <button type="button" role="tab" aria-selected={tab === "official"} className={"gmk-tab" + (tab === "official" ? " active" : "")} onClick={() => setTab("official")}>
                    𝕏 Official Posts
                </button>
            </div>
            <p className="gmk-feed-count">
                {loading ? "Loading stories…" : `${shown.length} ${shown.length === 1 ? "story" : "stories"}` +
                    (gridAll.length > 0 ? ` · Showing ${from}–${to}` : "")}
            </p>
            <div className="gmk-news-grid">
                {pageItems.map((element) => (
                    <FeedCard key={"feed-" + element.id} article={element} />
                ))}
                {loading && (
                    <p className="text-center">Loading posts…</p>
                )}
                {!loading && loadError && (
                    <p className="text-center">Could not load posts. Please refresh.</p>
                )}
                {!loading && !loadError && shown.length === 0 && (
                    <p className="text-center">{emptyText}</p>
                )}
            </div>
            {!loading && !loadError && pageCount > 1 && (
                <nav className="gmk-pagination" aria-label="Posts pages">
                    <button type="button" className="gmk-page-btn" disabled={safePage <= 1} onClick={() => goToPage(safePage - 1)}>
                        ‹ Prev
                    </button>
                    {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                        <button
                            key={n}
                            type="button"
                            className={"gmk-page-btn" + (n === safePage ? " active" : "")}
                            aria-current={n === safePage ? "page" : undefined}
                            onClick={() => goToPage(n)}
                        >
                            {n}
                        </button>
                    ))}
                    <button type="button" className="gmk-page-btn" disabled={safePage >= pageCount} onClick={() => goToPage(safePage + 1)}>
                        Next ›
                    </button>
                </nav>
            )}
        </section>
    );
}

export default News;
