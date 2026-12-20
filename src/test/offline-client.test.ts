import { beforeEach, describe, expect, it } from "vitest";
import { resetOfflineDatabase, createOfflineClient } from "@/integrations/supabase/localClient";
import { installOfflineNetworkGuard, isRemoteUrl } from "@/offline/networkGuard";

const db = createOfflineClient();

describe("banco local", () => {
  beforeEach(async () => {
    await resetOfflineDatabase();
  });

  it("cria conta, grava lançamento e lê de novo sem rede", async () => {
    const signUp = await db.auth.signUp({
      email: "ana@aparelho.local",
      password: "segredo",
      options: { data: { display_name: "Ana" } },
    });
    expect(signUp.error).toBeNull();
    const userId = signUp.data.user!.id;

    const category = await db.from("categories").insert({ user_id: userId, name: "Mercado" }).select().single();
    expect(category.error).toBeNull();

    const inserted = await db
      .from("transactions")
      .insert({
        user_id: userId,
        description: "Feira",
        amount: 42.5,
        type: "expense",
        category_id: category.data.id,
        date: "2026-12-17",
      })
      .select("*, categories(*)")
      .single();
    expect(inserted.error).toBeNull();
    expect(inserted.data.categories.name).toBe("Mercado");

    await db.auth.signOut();
    const denied = await db.auth.signInWithPassword({ email: "ana@aparelho.local", password: "errada1" });
    expect(denied.error).toBeTruthy();

    const back = await db.auth.signInWithPassword({ email: "ana@aparelho.local", password: "segredo" });
    expect(back.error).toBeNull();

    const listed = await db.from("transactions").select("*").eq("user_id", userId);
    expect(listed.data).toHaveLength(1);
    expect(listed.data[0].amount).toBe(42.5);
  });

  it("recusa função de servidor com o motivo visível", async () => {
    const { data, error } = await db.functions.invoke("youtube-search", { body: { q: "btc" } });
    expect(data).toBeNull();
    expect(error?.message).toMatch(/YouTube/);
  });

  it("gera número de processo só com os dados locais", async () => {
    const first = await db.rpc("wonc_next_process_number");
    const year = new Date().getFullYear();
    expect(first.data).toBe(`WONC-${year}-000001`);
    await db.from("wonc_processes").insert({ process_number: first.data, subject: "Teste" });
    const second = await db.rpc("wonc_next_process_number");
    expect(second.data).toBe(`WONC-${year}-000002`);
  });
});

describe("barreira de rede", () => {
  it("reconhece endereço externo", () => {
    expect(isRemoteUrl("https://api.coingecko.com/api/v3/simple/price")).toBe(true);
    expect(isRemoteUrl("/version.json")).toBe(false);
    expect(isRemoteUrl("blob:http://localhost/abc")).toBe(false);
    expect(isRemoteUrl("undefined/functions/v1/health-assistant")).toBe(true);
  });

  it("não deixa o fetch sair do aparelho", async () => {
    installOfflineNetworkGuard();
    const response = await fetch("https://viacep.com.br/ws/01001000/json/");
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.error).toBe("offline_only");
  });
});
