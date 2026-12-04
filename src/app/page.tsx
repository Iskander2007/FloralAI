"use client";

import Link from "next/link";
import { Check, Menu, Minus, Plus, Send, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { AppearanceControls } from "@/components/appearance-controls";
import { useLanguage } from "@/components/language-provider";
import { FloralMark } from "@/components/floral-mark";
import { answerFlowerQuestion } from "@/lib/flower-assistant";
import { landingCopy } from "@/lib/landing-copy";
import { plans, trialDays } from "@/lib/plans";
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
        <div className="studio-demo-heading"><FloralMark /><div><strong>{c.demoTitle}</strong><span>{c.demoSubtitle}</span></div><span className="studio-demo-tag">{c.example}</span></div>
        <div className="studio-transcript" ref={transcript} role="log" aria-label={c.demoTitle} aria-live="polite">
            <p className="studio-bubble">{c.demoWelcome}</p>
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
    const [openFaq, setOpenFaq] = useState<number | null>(0);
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
                {[["product", c.product], ["how", c.how], ["pricing", c.pricing], ["faq", c.faq]].map(([id, label]) => <a href={`#${id}`} onClick={() => setMenuOpen(false)} key={id}>{label}</a>)}
                <Link href="/login" className="studio-mobile-login" onClick={() => setMenuOpen(false)}>{c.login}</Link>
            </nav>
            <div className="studio-header-tools"><AppearanceControls /><Link href="/login" className="studio-header-login">{c.login}</Link><button ref={menuButton} type="button" className="studio-menu" aria-label={menuOpen ? c.close : c.menu} aria-expanded={menuOpen} aria-controls="studio-navigation" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button></div>
        </div></header>
        <section className="studio-wrap studio-hero" id="main-content">
            <div className="studio-hero-copy"><p className="studio-kicker">{c.kicker}</p><h1>{c.title}<span>{c.titleAccent}</span></h1><p className="studio-lead">{c.lead}</p><div className="studio-actions"><Link href="/signup" className="studio-button">{c.start}</Link><a href="#demo" className="studio-secondary">{c.tryDemo}</a></div><p className="studio-small studio-trial-note">{c.trialNote}</p><div className="studio-hero-note"><span className="studio-petal" aria-hidden="true"><FloralMark /></span><p>{c.heroNote}</p></div></div>
            <div className="studio-hero-preview" id="demo"><ChatDemo /><Link href="/flower-shop" className="studio-preview-link">{c.fullDemo}</Link></div>
        </section>
        <section className="studio-wrap studio-workflow" id="how" aria-labelledby="how-heading"><div className="studio-section-intro"><p className="studio-kicker">{c.howKicker}</p><h2 id="how-heading">{c.howTitle}</h2></div><ol>{c.steps.map(([title, description]) => <li key={title}><h3>{title}</h3><p>{description}</p></li>)}</ol></section>
        <section className="studio-product-band" id="product"><div className="studio-wrap studio-product-grid">
            <div className="studio-product-copy"><p className="studio-kicker">{c.productKicker}</p><h2>{c.productTitle}</h2><p>{c.productLead}</p><ul className="studio-feature-list">{c.features.map(([title, description]) => <li key={title}><Check size={18} aria-hidden="true" /><div><h3>{title}</h3><p>{description}</p></div></li>)}</ul><Link className="studio-text-link" href="/signup">{c.createShop}</Link></div>
            <div className="studio-order-example"><p className="studio-order-caption">{c.orderExample}</p><div className="studio-order-slip"><div className="studio-slip-top"><FloralMark /><span>{c.orderHeading}</span></div><h3>{c.orderProduct}</h3><p className="studio-slip-subtitle">{c.orderOccasion}</p><dl>{c.orderDetails.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="studio-slip-total"><span>{c.bouquetPrice}</span><strong>12 000 ₸</strong></div><p className="studio-small">{c.deliveryNote}</p><div className="studio-slip-status"><Check size={16} />{c.orderStatus}</div></div><p className="studio-small studio-order-footnote">{c.orderFootnote}</p></div>
        </div></section>
        <section className="studio-wrap studio-pricing" id="pricing"><div className="studio-pricing-intro"><div><p className="studio-kicker">{c.pricingKicker}</p><h2>{c.pricingTitle}</h2></div><p>{c.pricingLead}</p></div><div className="studio-price-layout"><div className="studio-trial"><span className="studio-trial-number">{trialDays}<span>{c.days}</span></span><h3>{c.trialTitle}</h3><p>{c.trialDescription}</p><Link href="/signup" className="studio-button">{c.start}</Link><span className="studio-small">{c.noCard}</span></div><div className="studio-paid-plans">{(["starter", "business"] as const).map((key) => <article className="studio-plan" key={key}><div className="studio-plan-title"><h3>{plans[key].name}</h3><p>{c[key]}</p></div><p className="studio-plan-price"><strong>{plans[key].monthlyPriceKzt.toLocaleString(numberLocale)} ₸</strong><span>{c.perMonth}</span></p><Link href={`/signup?plan=${key}`} className="studio-plan-link">{c.choose} {plans[key].name}</Link></article>)}<p className="studio-plan-note">{c.planNote}</p><div className="studio-payment-note"><strong>{c.paymentTitle}</strong><p>{c.paymentDescription}</p></div></div></div></section>
        <section className="studio-wrap studio-faq" id="faq"><div><p className="studio-kicker">{c.faqKicker}</p><h2>{c.faqTitle}</h2><p>{c.faqLead}</p></div><div>{c.questions.map(([question, answer], index) => <article className="studio-faq-item" key={question}><h3><button type="button" aria-expanded={openFaq === index} aria-controls={`studio-answer-${index}`} onClick={() => setOpenFaq(openFaq === index ? null : index)}>{question}{openFaq === index ? <Minus size={19} /> : <Plus size={19} />}</button></h3><div id={`studio-answer-${index}`} hidden={openFaq !== index}><p>{answer}</p></div></article>)}</div></section>
        <section className="studio-final"><div className="studio-wrap studio-final-inner"><div><p className="studio-kicker">FloralAI</p><h2>{c.finalTitle}</h2><p>{c.finalLead}</p></div><Link href="/signup" className="studio-button">{c.start}</Link></div></section>
        <footer className="studio-wrap studio-footer"><Brand /><p>{c.footer}</p><div><Link href="/login">{c.login}</Link><Link href="/flower-shop">{c.tryDemo}</Link><a href="#pricing">{c.pricing}</a></div><small>© {new Date().getFullYear()} FloralAI</small></footer>
    </main>;
}
