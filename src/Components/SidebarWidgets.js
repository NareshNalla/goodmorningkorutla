// Compact sidebar widgets — small lists only, nothing full-width in the sidebar.
import React from "react";
import { formatCount } from "../utils/analytics";

// Most Read: top 5 by views, falling back to likes when views are not set yet.
export function MostRead({ articles }) {
    if (!articles || articles.length === 0) return null;
    const top = [...articles]
        .sort((a, b) => ((b.views || 0) - (a.views || 0)) || ((b.likes || 0) - (a.likes || 0)))
        .slice(0, 5);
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
