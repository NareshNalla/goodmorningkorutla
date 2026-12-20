// Shared article fetching + newest-first ordering for the GMK feed.
//
// Server-side pagination (fixed 2026-12-05): the feed used to download the
// whole `articles` collection on every visit (71 docs and growing) and sort
// it in the browser — that was the loading latency. Now it reads 9 docs for
// page 1 (hero 3 + grid 6) and 6 per later page, ordered by publish time
// (`created` desc) with a `startAfter` cursor, and only fetches a page when
// the reader turns to it. The 6-per-page buttons were always just slicing
// an already-downloaded array; now they drive real queries.
import { useState, useEffect, useCallback, useRef } from "react";
import { collection, query, orderBy, limit, startAfter, getDocs, getCountFromServer, where } from "firebase/firestore";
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

// Category is stored on the doc at publish time (backfilled 2026-12-05 for
// all existing posts). Fall back to computing it so a doc written without
// the field still classifies. Tabs query on this field — Firestore cannot
// query on the keyword test itself.
export function categoryOf(a) {
    if (a.category) return a.category;
    if (a.tweetUrl) return "Official Post";
    if (isEvent(a)) return "Event";
    return "Korutla News";
}

const PAGE1_SIZE = 9; // hero (3) + first grid page (6)
const PAGE_SIZE = 6;

function pageCountFor(total) {
    if (total <= PAGE1_SIZE) return 1;
    return 1 + Math.ceil((total - PAGE1_SIZE) / PAGE_SIZE);
}

export function useArticles() {
    const [pages, setPages] = useState([]); // pages[i] = docs of page i+1, in order
    const [page, setPage] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const cursorsRef = useRef([]); // cursorsRef[i] = last doc snapshot of page i+1
    const loadingRef = useRef(false);

    const articles = pages.flat();

    const fetchPage = useCallback(async (n) => {
        // n is 1-based; every page before n must already be fetched, because
        // the cursor for page n is the last doc of page n-1.
        const size = n === 1 ? PAGE1_SIZE : PAGE_SIZE;
        let q = query(collection(db, "articles"), orderBy("created", "desc"), limit(size));
        if (n > 1) {
            const cursor = cursorsRef.current[n - 2];
            if (!cursor) throw new Error("missing cursor for page " + n);
            q = query(collection(db, "articles"), orderBy("created", "desc"), startAfter(cursor), limit(size));
        }
        const snap = await getDocs(q);
        const docs = [];
        snap.forEach((d) => docs.push({ id: d.id, ...d.data() }));
        cursorsRef.current[n - 1] = snap.docs[snap.docs.length - 1] || null;
        return sortArticles(docs);
    }, []);

    const loadInitial = useCallback(async () => {
        if (loadingRef.current) return;
        loadingRef.current = true;
        cursorsRef.current = [];
        setPages([]);
        setPage(1);
        setLoading(true);
        setLoadError(false);
        try {
            const [first, countSnap] = await Promise.all([
                fetchPage(1),
                getCountFromServer(collection(db, "articles")),
            ]);
            setPages([first]);
            setTotalCount(countSnap.data().count);
        } catch (e) {
            setLoadError(true);
        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, [fetchPage]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            if (cancelled) return;
            await loadInitial();
        })();
        return () => { cancelled = true; };
    }, [loadInitial]);

    const goToPage = useCallback(async (n) => {
        if (n < 1 || loadingRef.current) return;
        if (n <= pages.length) { setPage(n); return; }
        loadingRef.current = true;
        setPage(n);
        setLoading(true);
        try {
            const fresh = [];
            for (let p = pages.length + 1; p <= n; p++) {
                fresh.push(await fetchPage(p));
            }
            setPages((prev) => [...prev, ...fresh]);
        } catch (e) {
            setLoadError(true);
        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, [pages.length, fetchPage]);

    const refresh = useCallback(async () => { await loadInitial(); }, [loadInitial]);

    return {
        articles,
        loading,
        loadError,
        refresh,
        page,
        pageCount: pageCountFor(totalCount),
        totalCount,
        goToPage,
    };
}

// One tab's posts, fetched lazily when the tab opens. The tab is a stored
// `category` field, so this is a plain where-query with no orderBy — no
// composite index needed. Docs are sorted client-side; the tab sets are
// small (Events ~40), so no cursor pagination here.
const CATEGORY_LIMIT = 50;

export function useCategoryArticles(category) {
    const [articles, setArticles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        if (!category) return undefined;
        let cancelled = false;
        setLoading(true);
        setLoadError(false);
        (async () => {
            try {
                const snap = await getDocs(query(
                    collection(db, "articles"),
                    where("category", "==", category),
                    limit(CATEGORY_LIMIT)
                ));
                const docs = [];
                snap.forEach((d) => docs.push({ id: d.id, ...d.data() }));
                if (!cancelled) setArticles(sortArticles(docs));
            } catch (e) {
                if (!cancelled) setLoadError(true);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [category]);

    return { articles, loading, loadError };
}
