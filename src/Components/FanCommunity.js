// Compact "Fan Community" — a small link list for the 340px sidebar.
import React from "react";

const GROUPS = [
    {
        title: "Team",
        items: [
            { name: "@dr_sanjaykumar_mla", url: "https://www.instagram.com/dr_sanjaykumar_mla/", label: "Team" },
            { name: "@sanjay_brs", url: "https://www.instagram.com/sanjay_brs/", label: "Team" },
            { name: "@brs_korutla", url: "https://www.instagram.com/brs_korutla/", label: "BRS Korutla unit" },
        ],
    },
    {
        title: "Fan Pages",
        items: [
            { name: "@brs_of_ktl", url: "https://www.instagram.com/brs_of_ktl/", label: "BRS of Korutla" },
            { name: "@sanjay_anna_yuva_sena", url: "https://www.instagram.com/sanjay_anna_yuva_sena/", label: "Yuva Sena fan page" },
            { name: "@dr_sanjay_kalvakuntla_team", url: "https://www.instagram.com/dr_sanjay_kalvakuntla_team/", label: "Fan page" },
        ],
    },
    {
        title: "Facebook",
        items: [
            { name: "BRS Party Korutla", url: "https://www.facebook.com/BRSPartyKorutla", label: "Party page" },
            { name: "Korutla Constituency", url: "https://www.facebook.com/groups/koratlaconstituency", label: "Public group" },
        ],
    },
];

function FanCommunity() {
    return (
        <section className="gmk-side-box" id="fan-community" aria-label="Fan community">
            <h3 className="gmk-side-title">Fan Community</h3>
            <p className="gmk-side-note">Team and supporter pages sharing Dr. Sanjay Kalvakuntla's work across Korutla.</p>
            {GROUPS.map((g) => (
                <div key={g.title}>
                    <h4 className="gmk-side-sub">{g.title}</h4>
                    <ul className="gmk-side-links">
                        {g.items.map((a) => (
                            <li key={a.url}>
                                <a href={a.url} target="_blank" rel="noreferrer">
                                    {a.name} <span>· {a.label}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </section>
    );
}

export default FanCommunity;
