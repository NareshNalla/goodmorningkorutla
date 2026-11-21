// Shared article fetching + newest-first ordering for the GMK feed.
import { useState, useEffect, useCallback } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";

// Parse "M-D-YYYY" date strings for newest-first ordering.
export function parsePostDate(s) {
    const m = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec((s || "").trim());
    if (!m) return 0;
    const d = new Date(+m[3], +m[1] - 1, +m[2]);
    if (isNaN(d.getTime()) || d.getFullYear() > new Date().getFullYear()) return 0;
    return d.getTime();
}

// Publish time breaks same-day ties, so the newest story lands on top.
export function createdMillis(p) {
    const c = p.created;
    try { return (c && typeof c.toMillis === "function") ? c.toMillis() : 0; }
    catch (e) { return 0; }
}

export function sortArticles(all) {
    return [...all].sort(
        (a, b) => (parsePostDate(b.dateStr) - parsePostDate(a.dateStr)) || (createdMillis(b) - createdMillis(a))
    );
}

const EVENT_WORDS = [
    "పర్యట", "హాజర", "సమావేశ", "కార్యక్రమ", "ప్రారంభ", "పాల్గొన",
    "సందర్శ", "భేటీ", "చేరారు", "సభ", "వేడుక", "ఉత్సవ",
    "meeting", "attend", "inaugurat", "visit", "event", "program", "joined", "tour",
];

// An "Event" = a post where the MLA attends an event / meeting / visit.
export function isEvent(a) {
    const text = ((a.title || "") + " " + (a.description || "")).toLowerCase();
    return EVENT_WORDS.some((w) => text.includes(w));
}

export function categoryOf(a) {
    if (a.tweetUrl) return "Official Post";
    if (isEvent(a)) return "Event";
    return "Korutla News";
}

export function useArticles() {
    const [articles, setArticles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);

    const refresh = useCallback(async () => {
        try {
            const querySnapshot = await getDocs(collection(db, "articles"));
            const all = [];
            querySnapshot.forEach((element) => {
                all.push({ id: element.id, ...element.data() });
            });
            setArticles(sortArticles(all));
        } catch (e) {
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { refresh(); }, [refresh]);

    return { articles, loading, loadError, refresh };
}
