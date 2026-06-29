import "server-only";

const WISE_BASE = "https://api.wise.com";

export interface WiseBalance {
  currency: string;
  amount: number;
}

// NOTE: Wise removed SCA (RSA signing) for personal accounts in 2024 (PSD2).
// Statement/transaction endpoints return 403 and cannot be unblocked.
// Balances remain accessible with a plain Bearer token.
export async function getWiseData(): Promise<{ balances: WiseBalance[] }> {
  const token = process.env.WISE_API_TOKEN;
  if (!token) return { balances: [] };

  try {
    const profilesRes = await fetch(`${WISE_BASE}/v1/profiles`, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate: 300 },
    });
    if (!profilesRes.ok) return { balances: [] };

    const profiles: Array<{ id: number; type: string }> = await profilesRes.json();
    const personal = profiles.find((p) => p.type?.toLowerCase() === "personal");
    if (!personal) return { balances: [] };

    const balRes = await fetch(
      `${WISE_BASE}/v3/profiles/${personal.id}/balances?types=STANDARD`,
      {
        headers: { Authorization: `Bearer ${token}` },
        next: { revalidate: 300 },
      }
    );
    if (!balRes.ok) return { balances: [] };

    const raw: Array<{ currency: string; amount: { value: number } }> = await balRes.json();
    const balances: WiseBalance[] = raw
      .filter((b) => b.amount.value > 0)
      .map((b) => ({ currency: b.currency, amount: b.amount.value }));

    return { balances };
  } catch {
    return { balances: [] };
  }
}
