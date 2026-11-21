// Compact "Korutla Constituency" — mandal chips + 2 facts only, for the sidebar.
// No grid of stat cards and no vote/election figures.
import React from "react";

const MANDALS = ["Korutla", "Metpalli", "Ibrahimpatnam", "Mallapur", "Kathlapur", "Medipalli"];

function Constituency() {
    return (
        <section className="gmk-side-box" id="constituency" aria-label="Korutla constituency">
            <h3 className="gmk-side-title">Korutla Constituency</h3>
            <p className="gmk-side-note">
                Assembly constituency in Jagtial district, Telangana — our MLA meets people
                every morning through the Good Morning Korutla program.
            </p>
            <div className="gmk-chips-compact">
                {MANDALS.map((m) => (
                    <span className="gmk-chip-compact" key={m}>{m}</span>
                ))}
            </div>
            <ul className="gmk-side-facts">
                <li><strong>Jagtial</strong> · District</li>
                <li><strong>Daily</strong> · Good Morning Korutla outreach</li>
            </ul>
        </section>
    );
}

export default Constituency;
