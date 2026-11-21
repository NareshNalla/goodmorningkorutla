// Reader comments for one article — no login required.
// Stored in Firestore: articles/{docId}/comments, newest first.
// Any read/write failure degrades gracefully; the feed never crashes.
import { useState, useEffect, useCallback } from "react";
import { collection, query, orderBy, limit, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";

const MAX_LEN = 500;

function commentDate(c) {
    try {
        if (c && typeof c.toDate === "function") return c.toDate().toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
    } catch (e) {}
    return "";
}

function Comments({ docId, onCountChange }) {
    const [comments, setComments] = useState([]);
    const [unavailable, setUnavailable] = useState(false);
    const [name, setName] = useState("");
    const [text, setText] = useState("");
    const [posting, setPosting] = useState(false);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        if (!docId) return;
        try {
            const q = query(
                collection(db, "articles", docId, "comments"),
                orderBy("created", "desc"),
                limit(50)
            );
            const snap = await getDocs(q);
            const list = [];
            snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
            setComments(list);
            setUnavailable(false);
            if (onCountChange) onCountChange(list.length);
        } catch (e) {
            setUnavailable(true);
        }
    }, [docId, onCountChange]);

    useEffect(() => { load(); }, [load]);

    const submit = async (e) => {
        e.preventDefault();
        const t = text.trim();
        if (!t) return;
        if (t.length > MAX_LEN) {
            setError("Please keep your comment under " + MAX_LEN + " characters.");
            return;
        }
        setPosting(true);
        setError("");
        try {
            await addDoc(collection(db, "articles", docId, "comments"), {
                name: name.trim() || "Guest",
                text: t.slice(0, MAX_LEN),
                created: serverTimestamp(),
            });
            setText("");
            await load();
        } catch (err) {
            setError("Could not post your comment. Please try again.");
        } finally {
            setPosting(false);
        }
    };

    return (
        <div className="gmk-comments">
            <h4 className="gmk-comments-title">Comments ({comments.length})</h4>
            {unavailable && (
                <p className="gmk-comments-note">Comments are unavailable right now — please try again later.</p>
            )}
            {!unavailable && comments.length === 0 && (
                <p className="gmk-comments-note">Be the first to comment on this story.</p>
            )}
            {comments.length > 0 && (
                <ul className="gmk-comment-list">
                    {comments.map((c) => (
                        <li key={c.id} className="gmk-comment">
                            <p className="gmk-comment-head">
                                <strong>{c.name || "Guest"}</strong>
                                {commentDate(c.created) && <span> · {commentDate(c.created)}</span>}
                            </p>
                            <p className="gmk-comment-text">{c.text}</p>
                        </li>
                    ))}
                </ul>
            )}
            <form className="gmk-comment-form" onSubmit={submit}>
                <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name (optional)"
                    maxLength={60}
                    aria-label="Your name"
                />
                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Write a comment…"
                    rows={2}
                    maxLength={MAX_LEN}
                    required
                    aria-label="Write a comment"
                />
                <div className="gmk-comment-foot">
                    <span className="gmk-comment-count">{text.length}/{MAX_LEN}</span>
                    <button type="submit" className="gmk-comment-btn" disabled={posting || !text.trim()}>
                        {posting ? "Posting…" : "Post Comment"}
                    </button>
                </div>
                {error && <p className="gmk-comment-error">{error}</p>}
            </form>
        </div>
    );
}

export default Comments;
