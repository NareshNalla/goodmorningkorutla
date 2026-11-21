// Live site stats, read from Firestore (stats/site) — no Google Analytics.
// Counts: visitors (once per session), total page views, story clicks.
import { useState, useEffect } from "react";
import { onSiteStats, fetchSiteStats, formatCount } from "../utils/analytics";

function SiteStats() {
    const [stats, setStats] = useState({ totalVisits: 0, totalPageViews: 0, totalClicks: 0 });

    useEffect(() => {
        const off = onSiteStats(setStats);
        fetchSiteStats();
        const timer = setInterval(fetchSiteStats, 60000);
        return () => { off(); clearInterval(timer); };
    }, []);

    const rows = [
        { label: "Visitors", value: stats.totalVisits, icon: "👥" },
        { label: "Total views", value: stats.totalPageViews, icon: "👁" },
        { label: "Story clicks", value: stats.totalClicks, icon: "👆" },
    ];

    return (
        <section className="gmk-side-box" aria-label="Site statistics">
            <h3 className="gmk-side-title">📊 Site Stats</h3>
            <ul className="gmk-side-stats">
                {rows.map((r) => (
                    <li key={r.label}>
                        <span>{r.icon} {r.label}</span>
                        <strong>{formatCount(r.value)}</strong>
                    </li>
                ))}
            </ul>
            <p className="gmk-side-note">Live counts from our readers.</p>
        </section>
    );
}

export default SiteStats;
