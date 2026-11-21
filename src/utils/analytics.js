// Site + per-post analytics, Firestore only (no Google Analytics, no new deps).
// Everything here fails soft: if a Firestore write is denied, the site keeps
// working and the on-screen counts simply fall back to what was last read.
import { useEffect, useRef } from "react";
import { doc, getDoc, setDoc, updateDoc, increment } from "firebase/firestore";
import { db } from "../firebase";

const siteRef = () => doc(db, "stats", "site");

export function formatCount(n) {
    const v = Number(n) || 0;
    if (v >= 1000000) return (v / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (v >= 1000) return (v / 1000).toFixed(1).replace(/\.0$/, "") + "k";
    return String(v);
}

// --- live site stats (shared cache + subscribers, so TopBar and SiteStats agree) ---
let cache = { totalVisits: 0, totalPageViews: 0, totalClicks: 0 };
const listeners = new Set();
function emit() {
    const snap = { ...cache };
    listeners.forEach((fn) => { try { fn(snap); } catch (e) {} });
}
export function onSiteStats(fn) {
    listeners.add(fn);
    try { fn({ ...cache }); } catch (e) {}
    return () => listeners.delete(fn);
}

export async function fetchSiteStats() {
    try {
        const s = await getDoc(siteRef());
        if (s.exists()) {
            const d = s.data() || {};
            cache = {
                totalVisits: Number(d.totalVisits) || 0,
                totalPageViews: Number(d.totalPageViews) || 0,
                totalClicks: Number(d.totalClicks) || 0,
            };
            emit();
        }
    } catch (e) {}
    return { ...cache };
}

// One visit per browser session; a page view on every load.
export async function recordVisit() {
    try {
        if (typeof sessionStorage === "undefined") {
            await setDoc(siteRef(), { totalPageViews: increment(1) }, { merge: true });
            cache.totalPageViews += 1;
        } else if (!sessionStorage.getItem("gmk-visited")) {
            sessionStorage.setItem("gmk-visited", "1");
            await setDoc(siteRef(), { totalVisits: increment(1), totalPageViews: increment(1) }, { merge: true });
            cache.totalVisits += 1;
            cache.totalPageViews += 1;
        } else {
            await setDoc(siteRef(), { totalPageViews: increment(1) }, { merge: true });
            cache.totalPageViews += 1;
        }
        emit();
    } catch (e) {
        // Stats must never break the page; refresh from what is stored.
        fetchSiteStats();
    }
}

// A click anywhere that opens/engages a story (title, image, Share).
export async function recordSiteClick() {
    try {
        await setDoc(siteRef(), { totalClicks: increment(1) }, { merge: true });
        cache.totalClicks += 1;
        emit();
    } catch (e) {}
}

// --- per-post counts (fields on the articles doc) ---
export async function recordPostView(docId) {
    if (!docId) return;
    try {
        if (typeof sessionStorage !== "undefined") {
            const key = "gmk-viewed-" + docId;
            if (sessionStorage.getItem(key)) return;
            sessionStorage.setItem(key, "1");
        }
        await updateDoc(doc(db, "articles", docId), { views: increment(1) });
    } catch (e) {}
}

export async function recordPostClick(docId) {
    if (!docId) return;
    try { await updateDoc(doc(db, "articles", docId), { clicks: increment(1) }); } catch (e) {}
    recordSiteClick();
}

// Attach to a card element: counts one view when the card scrolls into view.
// onViewed fires once, so the card can bump its on-screen count immediately.
export function usePostView(docId, onViewed) {
    const ref = useRef(null);
    const onViewedRef = useRef(onViewed);
    onViewedRef.current = onViewed;
    useEffect(() => {
        const el = ref.current;
        if (!el || !docId || typeof IntersectionObserver === "undefined") return undefined;
        const obs = new IntersectionObserver((entries) => {
            if (entries.some((en) => en.isIntersecting)) {
                recordPostView(docId);
                if (onViewedRef.current) { try { onViewedRef.current(); } catch (e) {} }
                obs.disconnect();
            }
        }, { threshold: 0.3 });
        obs.observe(el);
        return () => obs.disconnect();
    }, [docId]);
    return ref;
}
