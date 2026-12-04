import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const responseHeaders = { "Cache-Control": "private, no-store" };

export async function GET() {
    const client = await createSupabaseServerClient();
    if (!client) return NextResponse.json({ error: "Хранилище недоступно." }, { status: 503 });
    const { data: auth, error: authError } = await client.auth.getUser();
    if (authError || !auth.user) return NextResponse.json({ error: "Войдите, чтобы оставить отзыв." }, { status: 401 });
    const { data, error } = await client.from("product_feedback").select("rating,comment,created_at").eq("owner_id", auth.user.id).maybeSingle();
    if (error) return NextResponse.json({ error: "Не удалось загрузить отзыв." }, { status: 503 });
    return NextResponse.json({ feedback: data }, { headers: responseHeaders });
}

export async function POST(request: Request) {
    if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Запрос отправлен с другого сайта." }, { status: 403 });
    const client = await createSupabaseServerClient();
    if (!client) return NextResponse.json({ error: "Хранилище недоступно." }, { status: 503 });
    const { data: auth, error: authError } = await client.auth.getUser();
    if (authError || !auth.user) return NextResponse.json({ error: "Войдите, чтобы оставить отзыв." }, { status: 401 });
    let body: unknown;
    try {
        const text = await request.text();
        if (text.length > 12000) return NextResponse.json({ error: "Запрос слишком большой." }, { status: 413 });
        body = JSON.parse(text);
    } catch { return NextResponse.json({ error: "Неверный формат запроса." }, { status: 400 }); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Укажите оценку и комментарий." }, { status: 400 });
    const { rating, comment } = body as Record<string, unknown>;
    if (!Number.isInteger(rating) || (rating as number) < 1 || (rating as number) > 5 || typeof comment !== "string" || comment.trim().length < 10 || comment.trim().length > 2000) {
        return NextResponse.json({ error: "Выберите оценку от 1 до 5 и напишите от 10 до 2000 символов." }, { status: 400 });
    }
    const { error } = await client.from("product_feedback").upsert({ owner_id: auth.user.id, rating, comment: comment.trim() }, { onConflict: "owner_id" });
    if (error) return NextResponse.json({ error: "Не удалось сохранить отзыв. Попробуйте ещё раз." }, { status: 503 });
    return NextResponse.json({ saved: true }, { headers: responseHeaders });
}
