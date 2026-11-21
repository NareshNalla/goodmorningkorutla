// Compact "Stay Connected" — a small stacked link list for the 340px sidebar.
import React from "react";

const LINKS = [
    { label: "𝕏 Follow on X", url: "https://x.com/drsanjayBRS" },
    { label: "f Follow on Facebook", url: "https://www.facebook.com/people/Dr-Sanjay-Korutla/100092349500146/" },
    { label: "◎ Follow on Instagram", url: "https://www.instagram.com/drsanjaykalvakuntla_brs/" },
    { label: "▶ Subscribe on YouTube", url: "https://www.youtube.com/@vikasreddyvicky01" },
];

function FollowUs() {
    return (
        <section className="gmk-side-box" aria-label="Stay connected">
            <h3 className="gmk-side-title">Stay Connected</h3>
            <p className="gmk-side-note">Follow Dr. Sanjay Kalvakuntla and Good Morning Korutla for daily updates.</p>
            <ul className="gmk-side-links">
                {LINKS.map((l) => (
                    <li key={l.url}>
                        <a href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default FollowUs;
