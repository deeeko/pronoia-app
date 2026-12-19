import { createClient } from "@/lib/supabase/server";

export type CardViewEntry = {
  id: string;
  cardId: string;
  viewedAt: string;
  detail: string | null;
  cardCreatedAt: string | null;
  cardRevokedAt: string | null;
};

export type ConsentEntry = {
  id: string;
  kind: string;
  wordingVersion: string;
  region: string | null;
  agreedAt: string;
  withdrawnAt: string | null;
};

export type ResponderAccessEntry = {
  id: string;
  openedAt: string;
  detail: string | null;
};

export type RecentAccess = {
  at: string;
  source: "card" | "responder";
};

type CardViewRow = { id: string; card_id: string; viewed_at: string; detail: string | null };
type CardRow = { id: string; created_at: string; revoked_at: string | null };
type ConsentRow = {
  id: string;
  kind: string;
  wording_version: string;
  region: string | null;
  agreed_at: string;
  withdrawn_at: string | null;
};

type ResponderAccessRow = {
  id: string;
  opened_at: string;
  detail: string | null;
};

export async function getMyCardViews(limit = 50): Promise<CardViewEntry[]> {
  const supabase = await createClient();
  const { data: views } = await supabase
    .from("card_views")
    .select("id, card_id, viewed_at, detail")
    .order("viewed_at", { ascending: false })
    .limit(limit);
  const rows = (views as CardViewRow[] | null) ?? [];
  if (rows.length === 0) return [];

  const cardIds = [...new Set(rows.map((row) => row.card_id))];
  const { data: cards } = await supabase
    .from("emergency_cards")
    .select("id, created_at, revoked_at")
    .in("id", cardIds);
  const byId = new Map(((cards as CardRow[] | null) ?? []).map((card) => [card.id, card]));

  return rows.map((row) => {
    const card = byId.get(row.card_id);
    return {
      id: row.id,
      cardId: row.card_id,
      viewedAt: row.viewed_at,
      detail: row.detail ?? null,
      cardCreatedAt: card?.created_at ?? null,
      cardRevokedAt: card?.revoked_at ?? null,
    };
  });
}

export async function getMyConsents(): Promise<ConsentEntry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("consents")
    .select("id, kind, wording_version, region, agreed_at, withdrawn_at")
    .order("agreed_at", { ascending: false });
  return ((data as ConsentRow[] | null) ?? []).map((row) => ({
    id: row.id,
    kind: row.kind,
    wordingVersion: row.wording_version,
    region: row.region,
    agreedAt: row.agreed_at,
    withdrawnAt: row.withdrawn_at,
  }));
}

export async function getMyResponderAccess(limit = 50): Promise<ResponderAccessEntry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("responder_access_log")
    .select("id, opened_at, detail")
    .order("opened_at", { ascending: false })
    .limit(limit);
  return ((data as ResponderAccessRow[] | null) ?? []).map((row) => ({
    id: row.id,
    openedAt: row.opened_at,
    detail: row.detail,
  }));
}

export async function getMyRecentAccess(): Promise<RecentAccess | null> {
  const supabase = await createClient();
  const [cardResult, responderResult] = await Promise.all([
    supabase
      .from("card_views")
      .select("viewed_at")
      .is("seen_at", null)
      .order("viewed_at", { ascending: false })
      .limit(1),
    supabase
      .from("responder_access_log")
      .select("opened_at")
      .is("seen_at", null)
      .order("opened_at", { ascending: false })
      .limit(1),
  ]);

  const cardRows = (cardResult.data as { viewed_at: string }[] | null) ?? [];
  const responderRows =
    (responderResult.data as { opened_at: string }[] | null) ?? [];
  const cardAt = cardRows[0]?.viewed_at ?? null;
  const responderAt = responderRows[0]?.opened_at ?? null;

  if (!cardAt && !responderAt) return null;
  if (cardAt && (!responderAt || new Date(cardAt).getTime() >= new Date(responderAt).getTime())) {
    return { at: cardAt, source: "card" };
  }
  return { at: responderAt as string, source: "responder" };
}
