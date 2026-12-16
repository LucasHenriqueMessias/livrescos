/**
 * Valida o ID token do Firebase Auth enviado no cabeçalho Authorization
 * das rotas internas do painel (upload/exclusão de capas).
 *
 * Usa o endpoint público accounts:lookup com a API key do projeto, sem
 * precisar de service account. Como o Livrescos não tem cadastro público,
 * qualquer usuário autenticado no projeto é administrador — a mesma regra
 * adotada nas Firestore Rules.
 */
export async function verifyAdminRequest(request: Request): Promise<boolean> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const idToken = match?.[1]?.trim();
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();

  if (!idToken || !apiKey) {
    return false;
  }

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        apiKey,
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return false;
    }

    const data = (await response.json()) as {
      users?: Array<{ localId?: string }>;
    };

    return Boolean(
      data.users?.some(
        (user) => typeof user.localId === "string" && user.localId.length > 0,
      ),
    );
  } catch (error) {
    console.error("[livrescos] Falha ao validar a sessão administrativa.", error);
    return false;
  }
}
