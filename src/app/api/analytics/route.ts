import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
    const days = new URL(request.url).searchParams.get("days") ?? "30";
    if (days !== "7" && days !== "30") return NextResponse.json({ error: "Выберите период 7 или 30 дней." }, { status: 400 });
    const client = await createSupabaseServerClient();
    if (!client) return NextResponse.json({ error: "Хранилище недоступно." }, { status: 503 });
    const { data: auth, error: authError } = await client.auth.getUser();
    if (authError || !auth.user) return NextResponse.json({ error: "Войдите, чтобы посмотреть показатели." }, { status: 401 });
    // The invoker function derives ownership from auth.uid(), never request input.
    const { data, error } = await client.rpc("business_activity", { requested_days: Number(days) });
    if (error) return NextResponse.json({ error: "Не удалось загрузить показатели. Попробуйте ещё раз." }, { status: 503 });
    return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
}
