// Proper news card: fixed 16:10 cropped image, 2-line title + excerpt,
// meta row (date • source • views • comments • likes) and comments.
import { React, useState, useEffect, useCallback } from "react";
import { firstImageSrc } from "../utils/imageUrl";
import { usePostView, recordPostClick, formatCount } from "../utils/analytics";
import PostActions from "./PostActions";
import Comments from "./Comments";

// Official X embed (platform.x.com/widgets.js) for a post link.
function TweetEmbed({ url }) {
    useEffect(() => {
        const load = () => {
            if (window.twttr && window.twttr.widgets) window.twttr.widgets.load();
        };
        if (!document.querySelector('script[src="https://platform.x.com/widgets.js"]')) {
            const s = document.createElement("script");
            s.src = "https://platform.x.com/widgets.js";
            s.async = true;
            s.charset = "utf-8";
            s.onload = load;
            document.body.appendChild(s);
        } else {
            load();
        }
    }, [url]);
    return (
        <blockquote className="twitter-tweet gmk-tweet">
            <a href={url}>View post on X</a>
        </blockquote>
    );
}

function FeedCard({ article }) {
    const { id, title, description, urlToImage, dateStr, source, likes, tweetUrl } = article;
    const sourceName = source ? source.name : "";
    const [imgOk, setImgOk] = useState(true);
    const [expanded, setExpanded] = useState(false);
    const [views, setViews] = useState(article.views || 0);
    const [commentCount, setCommentCount] = useState(0);
    const [showComments, setShowComments] = useState(false);
    const bumpViews = useCallback(() => setViews((v) => v + 1), []);
    const viewRef = usePostView(id, bumpViews);
    const img = firstImageSrc(urlToImage);

    const handleCountChange = useCallback((n) => setCommentCount(n), []);

    const openStory = () => {
        recordPostClick(id);
        setExpanded((v) => !v);
    };

    return (
        <article className="gmk-news-card" ref={viewRef}>
            <div className="gmk-news-img" onClick={openStory} role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter") openStory(); }}>
                {img && imgOk ? (
                    <img src={img} alt={title} loading="lazy" onError={() => setImgOk(false)} />
                ) : (
                    <div className="gmk-news-img-fallback" aria-hidden="true"><img src="/logo192.png" alt="" /></div>
                )}
            </div>
            <div className="gmk-news-body">
                <div className="gmk-feed-head">
                    <img className="gmk-feed-avatar" src="/mla.jpg" alt="Dr. Sanjay Kalvakuntla" />
                    <div>
                        <p className="gmk-feed-name">Good Morning Korutla <span className="gmk-verified">✔</span></p>
                        <p className="gmk-feed-handle">@goodmorningkorutla · {dateStr}</p>
                    </div>
                </div>
                <h3 className="gmk-news-title" onClick={openStory}>{title}</h3>
                {description && (
                    <p className={"gmk-news-excerpt" + (expanded ? " expanded" : "")}>{description}</p>
                )}
                {tweetUrl && <TweetEmbed url={tweetUrl} />}
                <p className="gmk-news-meta">
                    <span>{dateStr}</span>
                    {sourceName && <><span className="gmk-meta-dot">•</span><span>{sourceName}</span></>}
                    <span className="gmk-meta-dot">•</span><span>👁 {formatCount(views)} views</span>
                    <span className="gmk-meta-dot">•</span><span>💬 {commentCount} comments</span>
                    <span className="gmk-meta-dot">•</span><span>❤️ {likes || 0} likes</span>
                </p>
                <div className="gmk-news-foot">
                    <PostActions docId={id} title={title} likes={likes || 0} />
                    <button
                        type="button"
                        className="gmk-comments-toggle"
                        onClick={() => setShowComments((v) => !v)}
                        aria-expanded={showComments}
                    >
                        💬 Comments ({commentCount})
                    </button>
                </div>
                {showComments && <Comments docId={id} onCountChange={handleCountChange} />}
            </div>
        </article>
    );
}

export default FeedCard;
