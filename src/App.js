import React, { useState, useEffect } from "react";
import './App.css';
import Header from "./Components/Header";
import ProfileBar from "./Components/ProfileBar";
import News from "./Components/News";
import Constituency from "./Components/Constituency";
import Journey from "./Components/Journey";
import About from "./Components/About";
import FollowUs from "./Components/FollowUs";
import FanCommunity from "./Components/FanCommunity";
import Footer from "./Components/Footer";
import MobileBar from "./Components/MobileBar";
import ContactForm from "./Components/ContactForm";
import SiteStats from "./Components/SiteStats";
import { MostRead } from "./Components/SidebarWidgets";
import { useArticles } from "./utils/useArticles";
import { onSiteStats, fetchSiteStats, recordVisit, formatCount } from "./utils/analytics";

import 'bootstrap/dist/css/bootstrap.css';

import { BrowserRouter, Route, Routes } from "react-router-dom";

// Utility bar: today's date, story count, live visitor/view/click counts.
function TopBar({ storyCount }) {
    const [stats, setStats] = useState({ totalVisits: 0, totalPageViews: 0, totalClicks: 0 });
    useEffect(() => {
        const off = onSiteStats(setStats);
        fetchSiteStats();
        return off;
    }, []);

    const today = new Date().toLocaleDateString("en-IN", {
        weekday: "long", day: "numeric", month: "long", year: "numeric",
    });

    return (
        <div className="gmk-topbar">
            <div className="gmk-topbar-inner">
                <span className="gmk-topbar-date">📅 {today}</span>
                <span className="gmk-topbar-stories">📰 {storyCount} {storyCount === 1 ? "story" : "stories"}</span>
                <span className="gmk-topbar-stats">
                    <span title="Visitors">👥 {formatCount(stats.totalVisits)} visitors</span>
                    <span title="Total views">👁 {formatCount(stats.totalPageViews)} views</span>
                    <span title="Story clicks">👆 {formatCount(stats.totalClicks)} clicks</span>
                </span>
            </div>
        </div>
    );
}

function HomePage() {
    const { articles, loading, loadError } = useArticles();

    // One visit per session, one page view per load (Firestore, stats/site).
    useEffect(() => { recordVisit(); }, []);

    return (
        <>
            <ProfileBar />
            <TopBar storyCount={articles.length} />
            <div className="gmk-layout">
                <main className="gmk-main">
                    <News articles={articles} loading={loading} loadError={loadError} />
                </main>
                <aside className="gmk-sidebar">
                    <SiteStats />
                    <MostRead articles={articles} />
                    <FollowUs />
                    <FanCommunity />
                    <Constituency />
                </aside>
            </div>
            <Journey />
            <About />
        </>
    );
}

function App() {
    return (
        <div className="App">
            <BrowserRouter>
                <Header />
                <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/goodmorningkorutla" element={<HomePage />} />
                    <Route path="/contact" element={<ContactForm />} />
                </Routes>
                <Footer />
                <MobileBar />
            </BrowserRouter>
        </div>
    );
}

export default App;
