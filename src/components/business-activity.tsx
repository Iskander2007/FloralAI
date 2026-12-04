"use client";

import { FormEvent, useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { fetchWithTimeout } from "@/lib/fetch-with-timeout";
import "./business-activity.css";

type Activity = {
    days: number; from: string; timezone: string; orders: number; completed: number; cancelled: number;
    conversations: number; customerMessages: number; knownCompletedValueKzt: number; completedWithoutTotal: number;
    daily: { date: string; orders: number }[];
};

const copy = {
    ru: { title: "Показатели магазина", lead: "По сохранённым Telegram-диалогам и заявкам вашего аккаунта.", period: "Период", week: "7 дней", month: "30 дней", refresh: "Обновить", loading: "Загружаем показатели…", error: "Не удалось загрузить показатели. Попробуйте ещё раз.", conversations: "Диалоги с клиентами", messages: "Сообщения клиентов", orders: "Заявки", completed: "Выполнено", cancelled: "Отменено", total: "Сумма выполненных заявок с известной ценой", disclaimer: "Это стоимость заявок, а не подтверждённые поступления денег. Заявки без итоговой цены в сумму не входят.", chart: "Заявки по дням", empty: "За этот период заявок нет. После подтверждения клиентом новые заявки появятся здесь.", dates: "Даты — по времени Казахстана (UTC+5).", table: "Показать данные по дням", date: "Дата", feedback: "Как вам FloralAI?", feedbackLead: "Расскажите, что удобно, а что мешает работать. Отзыв сохраняется для команды проекта и не публикуется на сайте.", rating: "Ваша оценка", comment: "Что стоит улучшить?", hint: "От 10 до 2000 символов. Не указывайте данные клиентов.", save: "Сохранить отзыв", saving: "Сохраняем…", saved: "Отзыв сохранён. Спасибо!", feedbackError: "Не удалось сохранить отзыв. Попробуйте ещё раз.", feedbackLoadError: "Не удалось загрузить ваш предыдущий отзыв.", retry: "Повторить" },
    en: { title: "Shop activity", lead: "Based on saved Telegram conversations and enquiries belonging to your account.", period: "Period", week: "7 days", month: "30 days", refresh: "Refresh", loading: "Loading activity…", error: "Could not load activity. Please try again.", conversations: "Customer conversations", messages: "Customer messages", orders: "Enquiries", completed: "Completed", cancelled: "Cancelled", total: "Value of completed enquiries with a known total", disclaimer: "This is order value, not verified money received. Enquiries without a final total are excluded.", chart: "Enquiries by day", empty: "No enquiries in this period. New enquiries appear here after customer confirmation.", dates: "Dates use Kazakhstan time (UTC+5).", table: "Show daily data", date: "Date", feedback: "How is FloralAI working for you?", feedbackLead: "Tell us what works and what gets in the way. Feedback is saved for the project team and is not published on the website.", rating: "Your rating", comment: "What could we improve?", hint: "10–2000 characters. Do not include customer details.", save: "Save feedback", saving: "Saving…", saved: "Feedback saved. Thank you!", feedbackError: "Could not save feedback. Please try again.", feedbackLoadError: "Could not load your previous feedback.", retry: "Retry" },
    kk: { title: "Дүкен көрсеткіштері", lead: "Аккаунтыңызда сақталған Telegram диалогтары мен өтінімдер бойынша.", period: "Мерзім", week: "7 күн", month: "30 күн", refresh: "Жаңарту", loading: "Көрсеткіштер жүктелуде…", error: "Көрсеткіштер жүктелмеді. Қайта көріңіз.", conversations: "Клиент диалогтары", messages: "Клиент хабарламалары", orders: "Өтінімдер", completed: "Орындалған", cancelled: "Бас тартылған", total: "Соңғы бағасы белгілі орындалған өтінімдер сомасы", disclaimer: "Бұл — өтінімдер құны, расталған ақша түсімі емес. Соңғы бағасы жоқ өтінімдер есепке кірмейді.", chart: "Күндер бойынша өтінімдер", empty: "Бұл мерзімде өтінім жоқ. Клиент растаған жаңа өтінімдер осында пайда болады.", dates: "Күндер Қазақстан уақытымен (UTC+5).", table: "Күндік деректерді көрсету", date: "Күні", feedback: "FloralAI туралы пікіріңіз", feedbackLead: "Не ыңғайлы, не кедергі екенін айтыңыз. Пікір жоба тобына сақталады, сайтта жарияланбайды.", rating: "Бағаңыз", comment: "Нені жақсарту қажет?", hint: "10–2000 таңба. Клиент мәліметтерін жазбаңыз.", save: "Пікірді сақтау", saving: "Сақталуда…", saved: "Пікір сақталды. Рақмет!", feedbackError: "Пікір сақталмады. Қайта көріңіз.", feedbackLoadError: "Алдыңғы пікіріңіз жүктелмеді.", retry: "Қайталау" },
};

function FeedbackForm() {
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

    return <section className="activity-feedback dashboard-panel"><h2>{c.feedback}</h2><p>{c.feedbackLead}</p>
        <form onSubmit={submit} aria-busy={loading || busy}>
            <fieldset disabled={loading || busy}><legend>{c.rating}</legend><div className="activity-ratings">{[1,2,3,4,5].map((value) => <label key={value} className={rating === String(value) ? "selected" : ""}><input type="radio" name="feedback-rating" value={value} checked={rating === String(value)} onChange={(event) => { setRating(event.target.value); setSaved(false); }} required /><span>{value}</span></label>)}</div></fieldset>
            <label htmlFor="product-feedback">{c.comment}</label><textarea id="product-feedback" value={comment} onChange={(event) => { setComment(event.target.value); setSaved(false); }} minLength={10} maxLength={2000} rows={4} required disabled={loading || busy} aria-describedby="feedback-hint" /><small id="feedback-hint">{c.hint}</small>
            {error && <p className="activity-error" role="alert">{error} <button type="button" onClick={() => setAttempt((value) => value + 1)}>{c.retry}</button></p>}
            {saved && <p className="activity-success" role="status">{c.saved}</p>}
            <button className="activity-primary" type="submit" disabled={loading || busy || !rating || comment.trim().length < 10}>{busy ? c.saving : c.save}</button>
        </form>
    </section>;
}

export function BusinessActivity({ compact = false }: { compact?: boolean }) {
    const { locale } = useLanguage();
    const c = copy[locale];
    const [days, setDays] = useState("30");
    const [activity, setActivity] = useState<Activity | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [attempt, setAttempt] = useState(0);
    const numberLocale = locale === "en" ? "en-US" : locale === "kk" ? "kk-KZ" : "ru-RU";
    const formatDate = (value: string) => new Intl.DateTimeFormat(numberLocale, { day: "numeric", month: "short", timeZone: "Asia/Almaty" }).format(new Date(`${value}T12:00:00+05:00`));

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            setLoading(true); setError(""); setActivity(null);
            try {
                const response = await fetchWithTimeout(`/api/analytics?days=${days}`, { signal: controller.signal, cache: "no-store" });
                const data = await response.json();
                if (!response.ok) throw new Error();
                if (!controller.signal.aborted) setActivity(data);
            } catch { if (!controller.signal.aborted) setError(c.error); }
            finally { if (!controller.signal.aborted) setLoading(false); }
        }
        void load();
        return () => controller.abort();
    }, [days, attempt, c.error]);

    const maxOrders = Math.max(1, ...(activity?.daily.map((day) => day.orders) ?? []));
    return <div className="business-activity"><div className="dashboard-page-heading"><div><h1>{c.title}</h1><p>{c.lead}</p></div><div className="activity-controls"><label>{c.period}<select value={days} onChange={(event) => setDays(event.target.value)}><option value="7">{c.week}</option><option value="30">{c.month}</option></select></label><button type="button" onClick={() => setAttempt((value) => value + 1)} disabled={loading}>{c.refresh}</button></div></div>
        {loading && <p role="status">{c.loading}</p>}
        {error && <p role="alert" className="activity-error">{error}</p>}
        {activity && <><div className="metrics-grid">{[[c.conversations, activity.conversations], [c.messages, activity.customerMessages], [c.orders, activity.orders], [c.completed, activity.completed]].map(([label, value]) => <article key={label} className="metric-card"><div>{label}</div><strong>{Number(value).toLocaleString(numberLocale)}</strong></article>)}</div>
            <section className="dashboard-panel activity-chart"><h2>{c.chart}</h2><p className="activity-small">{c.dates}</p>{activity.orders === 0 ? <p className="activity-empty">{c.empty}</p> : <><div className="activity-bars" aria-hidden="true">{activity.daily.map((day) => <div key={day.date} title={`${formatDate(day.date)}: ${day.orders}`}><span style={{ height: `${day.orders / maxOrders * 100}%` }} /></div>)}</div><div className="activity-axis"><span>{formatDate(activity.daily[0].date)}</span><span>{formatDate(activity.daily.at(-1)!.date)}</span></div></>}
                <details><summary>{c.table}</summary><table><thead><tr><th scope="col">{c.date}</th><th scope="col">{c.orders}</th></tr></thead><tbody>{activity.daily.map((day) => <tr key={day.date}><td>{formatDate(day.date)}</td><td>{day.orders}</td></tr>)}</tbody></table></details>
            </section><section className="dashboard-panel activity-value"><h2>{c.total}</h2><strong>{activity.knownCompletedValueKzt.toLocaleString(numberLocale)} ₸</strong><p>{c.disclaimer}</p><p>{c.cancelled}: {activity.cancelled.toLocaleString(numberLocale)}</p></section></>}
        {!compact && <FeedbackForm />}
    </div>;
}
