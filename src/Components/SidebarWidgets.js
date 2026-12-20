// Compact sidebar widgets — small lists only, nothing full-width in the sidebar.
import React, { useState, useEffect } from "react";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { formatCount } from "../utils/analytics";
import { parsePostDate, createdMillis } from "../utils/useArticles";

// Most Read: top 5 by views, falling back to likes when views are not set yet.
// The feed is paginated now, so the sidebar cannot rank the whole collection
// from the feed's loaded pages alone: it fetches the 5 most-liked docs
// itself (a tiny query — only 3 posts have likes so far) and merges them
// with the feed's newest page, then ranks with the same rule as before.
// That keeps the exact top 5 the full-collection sort used to produce.
export function MostRead({ articles }) {
    const [liked, setLiked] = useState([]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const snap = await getDocs(query(
                    collection(db, "articles"),
                    orderBy("likes", "desc"),
                    limit(5)
                ));
                const docs = [];
                snap.forEach((d) => docs.push({ id: d.id, ...d.data() }));
                if (!cancelled) setLiked(docs);
            } catch (e) {
                // Sidebar must never break the page; fall back to the feed's posts.
            }
        })();
        return () => { cancelled = true; };
    }, []);

    const merged = new Map();
    [...liked, ...(articles || [])].forEach((a) => {
        if (!merged.has(a.id)) merged.set(a.id, a);
    });
    const top = [...merged.values()]
        .sort((a, b) =>
            ((b.views || 0) - (a.views || 0)) ||
            ((b.likes || 0) - (a.likes || 0)) ||
            (parsePostDate(b.dateStr) - parsePostDate(a.dateStr)) ||
            (createdMillis(b) - createdMillis(a)))
        .slice(0, 5);
    if (top.length === 0) return null;
    return (
        <section className="gmk-side-box" aria-label="Most read stories">
            <h3 className="gmk-side-title">🔥 Most Read</h3>
            <ol className="gmk-mostread">
                {top.map((a, i) => (
                    <li key={a.id}>
                        <span className="gmk-mostread-rank">{i + 1}</span>
                        <a href="#updates" className="gmk-mostread-link">{a.title}</a>
                        <span className="gmk-mostread-views">👁 {formatCount(a.views || 0)}</span>
                    </li>
                ))}
            </ol>
        </section>
    );
}

export default MostRead;
