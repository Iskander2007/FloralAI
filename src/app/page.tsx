"use client";

import Link from "next/link";
import { IconMenu2 as Menu, IconMinus as Minus, IconPlus as Plus, IconSend2 as Send, IconX as X } from "@tabler/icons-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { AppearanceControls } from "@/components/appearance-controls";
import { useLanguage } from "@/components/language-provider";
import { FloralMark } from "@/components/floral-mark";
import { answerFlowerQuestion } from "@/lib/flower-assistant";
import { landingCopy } from "@/lib/landing-copy";
import { plans } from "@/lib/plans";
import "./landing.css";

function Brand() {
    return <Link href="/" className="studio-brand" aria-label="FloralAI"><FloralMark /><span>Floral<span>AI</span></span></Link>;
}

function ChatDemo() {
    const { locale = "ru" } = useLanguage();
    const c = landingCopy[locale];
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState<{ role: "customer" | "assistant"; content: string }[]>([]);
    const transcript = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
    }, [messages]);

    function send(value: string) {
        const clean = value.trim().slice(0, 500);
        if (!clean) return;
        const reply = answerFlowerQuestion(clean, locale) ?? c.demoFallback;
        setMessages((current) => [...current.slice(-18), { role: "customer", content: clean }, { role: "assistant", content: reply }]);
        setInput("");
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        send(input);
    }

    return <div className="studio-demo">
        <div className="studio-demo-heading">
            <strong>{c.demoTitle}</strong>
            <Link href="/flower-shop">{c.fullDemo}</Link>
        </div>
        <div className="studio-transcript" ref={transcript} role="log" aria-label={c.demoTitle} aria-live="polite">
            {messages.length === 0 && <><p className="studio-bubble studio-customer">{c.sampleQuestion}</p><p className="studio-bubble">{c.sampleAnswer}<strong className="studio-chat-price">12 000 ₸</strong></p></>}
            {messages.map((message, index) => <p className={`studio-bubble ${message.role === "customer" ? "studio-customer" : ""}`} key={index}>{message.content}</p>)}
        </div>
        <div className="studio-prompts" aria-label={c.demoPrompts}>{c.prompts.map((prompt) => <button type="button" key={prompt} onClick={() => send(prompt)}>{prompt}</button>)}</div>
        <form className="studio-composer" onSubmit={submit}><label className="visually-hidden" htmlFor="landing-message">{c.message}</label><input id="landing-message" value={input} maxLength={500} onChange={(event) => setInput(event.target.value)} placeholder={c.message} autoComplete="off" /><button type="submit" aria-label={c.send} disabled={!input.trim()}><Send size={18} /></button></form>
        <p className="studio-demo-disclosure">{c.demoDisclosure}</p>
    </div>;
}

export default function Home() {
    const { locale } = useLanguage();
    const c = landingCopy[locale];
    const [menuOpen, setMenuOpen] = useState(false);
    const [openFaq, setOpenFaq] = useState<number | null>(null);
    const menuButton = useRef<HTMLButtonElement>(null);
    const numberLocale = locale === "en" ? "en-US" : locale === "kk" ? "kk-KZ" : "ru-RU";

    useEffect(() => {
        if (!menuOpen) return;
        function escape(event: KeyboardEvent) {
            if (event.key === "Escape") { setMenuOpen(false); menuButton.current?.focus(); }
        }
        document.addEventListener("keydown", escape);
        return () => document.removeEventListener("keydown", escape);
    }, [menuOpen]);

    return <main className="studio-site">
        <a className="studio-skip" href="#main-content">{c.skip}</a>
        <header className="studio-header"><div className="studio-wrap studio-header-inner">
            <Brand />
            <nav id="studio-navigation" className={menuOpen ? "is-open" : ""} aria-label={c.navigation}>
                {[["demo", c.demoNav], ["how", c.how], ["pricing", c.pricing], ["faq", c.faq]].map(([id, label]) => <a href={`#${id}`} onClick={() => setMenuOpen(false)} key={id}>{label}</a>)}
                <Link href="/login" className="studio-mobile-login" onClick={() => setMenuOpen(false)}>{c.login}</Link>
            </nav>
            <div className="studio-header-tools"><AppearanceControls /><Link href="/login" className="studio-header-login">{c.login}</Link><button ref={menuButton} type="button" className="studio-menu" aria-label={menuOpen ? c.close : c.menu} aria-expanded={menuOpen} aria-controls="studio-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button></div>
        </div></header>
        <section className="studio-wrap studio-hero" id="main-content">
            <div className="studio-hero-copy">
                <p className="studio-kicker">{c.kicker}</p>
                <h1>{c.title}</h1>
                <p className="studio-lead">{c.lead}</p>
                <div className="studio-actions">
                    <Link href="/signup" className="studio-button">{c.start}</Link>
                    <a href="#demo" className="studio-secondary">{c.tryDemo}</a>
                </div>
                <p className="studio-small studio-trial-note">{c.trialNote}</p>
            </div>
            <div className="studio-hero-preview" id="demo"><ChatDemo /></div>
        </section>
        <section className="studio-wrap studio-section studio-workflow" id="how" aria-labelledby="how-heading">
            <h2 id="how-heading">{c.how}</h2>
            <ol>{c.steps.map(([title, description]) => (
                <li key={title}><h3>{title}</h3><p>{description}</p></li>
            ))}</ol>
        </section>
        <section className="studio-wrap studio-section studio-pricing" id="pricing" aria-labelledby="pricing-heading">
            <div className="studio-section-heading"><h2 id="pricing-heading">{c.pricing}</h2><p>{c.pricingLead}</p></div>
            <div className="studio-pricing-content">
                <table className="studio-plans" aria-labelledby="pricing-heading">
                    <colgroup><col className="studio-plan-name" /><col className="studio-plan-amount" /><col className="studio-plan-action" /></colgroup>
                    <thead><tr><th scope="col">{c.planLabel}</th><th scope="col">{c.priceLabel}</th><th scope="col"><span className="visually-hidden">{c.choose}</span></th></tr></thead>
                    <tbody>{(["starter", "business"] as const).map((key) => (
                        <tr key={key}>
                            <th scope="row">{plans[key].name}</th>
                            <td className="studio-plan-price">{plans[key].monthlyPriceKzt.toLocaleString(numberLocale)} ₸</td>
                            <td><Link href={`/signup?plan=${key}`} className="studio-plan-link" aria-label={`${c.choose} ${plans[key].name}`}>{c.choose}</Link></td>
                        </tr>
                    ))}</tbody>
                </table>
                <p className="studio-plan-note">{c.planNote}</p>
                <div className="studio-payment-note"><h3>{c.paymentTitle}</h3><p>{c.paymentDescription}</p></div>
            </div>
        </section>
        <section className="studio-wrap studio-section studio-faq" id="faq" aria-labelledby="faq-heading">
            <h2 id="faq-heading">{c.faq}</h2>
            <div>{c.questions.map(([question, answer], index) => (
                <article className="studio-faq-item" key={question}>
                    <h3><button type="button" aria-expanded={openFaq === index} aria-controls={`studio-answer-${index}`} onClick={() => setOpenFaq(openFaq === index ? null : index)}>{question}{openFaq === index ? <Minus size={18} /> : <Plus size={18} />}</button></h3>
                    <div id={`studio-answer-${index}`} hidden={openFaq !== index}><p>{answer}</p></div>
                </article>
            ))}</div>
        </section>
        <footer className="studio-wrap studio-footer">
            <Brand />
            <nav aria-label={c.footerNavigation}><Link href="/signup">{c.start}</Link><Link href="/login">{c.login}</Link><Link href="/flower-shop">{c.demoNav}</Link></nav>
            <small>© {new Date().getFullYear()} FloralAI</small>
        </footer>
    </main>;
}
