"use client";

import { FormEvent, useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import "./product-feedback.css";

const copy = {
    ru: { feedback: "Как вам FloralAI?", feedbackLead: "Расскажите, что удобно, а что мешает работать. Отзыв сохраняется для команды проекта и не публикуется на сайте.", rating: "Ваша оценка", comment: "Что стоит улучшить?", hint: "От 10 до 2000 символов. Не указывайте данные клиентов.", save: "Сохранить отзыв", saving: "Сохраняем…", saved: "Отзыв сохранён. Спасибо!", feedbackError: "Не удалось сохранить отзыв. Попробуйте ещё раз.", feedbackLoadError: "Не удалось загрузить ваш предыдущий отзыв.", retry: "Повторить" },
    en: { feedback: "How is FloralAI working for you?", feedbackLead: "Tell us what works and what gets in the way. Feedback is saved for the project team and is not published on the website.", rating: "Your rating", comment: "What could we improve?", hint: "10–2000 characters. Do not include customer details.", save: "Save feedback", saving: "Saving…", saved: "Feedback saved. Thank you!", feedbackError: "Could not save feedback. Please try again.", feedbackLoadError: "Could not load your previous feedback.", retry: "Retry" },
    kk: { feedback: "FloralAI туралы пікіріңіз", feedbackLead: "Не ыңғайлы, не кедергі екенін айтыңыз. Пікір жоба тобына сақталады, сайтта жарияланбайды.", rating: "Бағаңыз", comment: "Нені жақсарту қажет?", hint: "10–2000 таңба. Клиент мәліметтерін жазбаңыз.", save: "Пікірді сақтау", saving: "Сақталуда…", saved: "Пікір сақталды. Рақмет!", feedbackError: "Пікір сақталмады. Қайта көріңіз.", feedbackLoadError: "Алдыңғы пікіріңіз жүктелмеді.", retry: "Қайталау" },
};

export function ProductFeedback() {
    const { locale } = useLanguage();
    const c = copy[locale];
    const [rating, setRating] = useState("");
    const [comment, setComment] = useState("");
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            setLoading(true); setError("");
            try {
                const response = await fetchWithTimeout("/api/feedback", { signal: controller.signal, cache: "no-store" });
                const result = await response.json();
                if (!response.ok) throw new Error();
                if (controller.signal.aborted) return;
                if (result.feedback) { setRating(String(result.feedback.rating)); setComment(result.feedback.comment); }
            } catch { if (!controller.signal.aborted) setError(c.feedbackLoadError); }
            finally { if (!controller.signal.aborted) setLoading(false); }
        }
        void load();
        return () => controller.abort();
    }, [attempt, c.feedbackLoadError]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy || loading || !rating || comment.trim().length < 10) return;
        setBusy(true); setError(""); setSaved(false);
        try {
            const response = await fetchWithTimeout("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating: Number(rating), comment: comment.trim() }) });
            if (!response.ok) throw new Error();
            setSaved(true);
        } catch { setError(c.feedbackError); }
        finally { setBusy(false); }
    }

    return <section className="product-feedback dashboard-panel"><h2>{c.feedback}</h2><p>{c.feedbackLead}</p>
        <form onSubmit={submit} aria-busy={loading || busy}>
            <fieldset disabled={loading || busy}><legend>{c.rating}</legend><div className="feedback-ratings">{[1,2,3,4,5].map((value) => <label key={value} className={rating === String(value) ? "selected" : ""}><input type="radio" name="feedback-rating" value={value} checked={rating === String(value)} onChange={(event) => { setRating(event.target.value); setSaved(false); }} required /><span>{value}</span></label>)}</div></fieldset>
            <label htmlFor="product-feedback">{c.comment}</label><textarea id="product-feedback" value={comment} onChange={(event) => { setComment(event.target.value); setSaved(false); }} minLength={10} maxLength={2000} rows={4} required disabled={loading || busy} aria-describedby="feedback-hint" /><small id="feedback-hint">{c.hint}</small>
            {error && <p className="feedback-error" role="alert">{error} <button type="button" onClick={() => setAttempt((value) => value + 1)}>{c.retry}</button></p>}
            {saved && <p className="feedback-success" role="status">{c.saved}</p>}
            <button className="feedback-primary" type="submit" disabled={loading || busy || !rating || comment.trim().length < 10}>{busy ? c.saving : c.save}</button>
        </form>
    </section>;
}
