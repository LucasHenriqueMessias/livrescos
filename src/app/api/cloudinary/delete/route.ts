import { NextResponse } from "next/server";
import {
  destroyCloudinaryImageByUrl,
  getCloudinaryConfig,
} from "@/lib/cloudinary";
import { verifyAdminRequest } from "@/lib/server-auth";

export const runtime = "nodejs";

interface DeletePayload {
  url?: unknown;
}

/**
 * Remove do Cloudinary uma capa antiga substituída/excluída no painel.
 * A exclusão é best-effort: falhas não bloqueiam o fluxo da interface.
 */
export async function POST(request: Request) {
  if (!(await verifyAdminRequest(request))) {
    return NextResponse.json(
      { error: "Sua sessão expirou. Entre novamente no painel." },
      { status: 401 },
    );
  }

  let payload: DeletePayload;

  try {
    payload = (await request.json()) as DeletePayload;
  } catch {
    return NextResponse.json(
      { error: "Requisição inválida." },
      { status: 400 },
    );
  }

  const url = typeof payload.url === "string" ? payload.url : "";
  const config = getCloudinaryConfig();

  if (!config) {
    console.warn(
      "[livrescos] Cloudinary não configurado; a capa antiga não foi removida.",
    );
    return NextResponse.json({ ok: false });
  }

  try {
    const deleted = await destroyCloudinaryImageByUrl(url, config);
    return NextResponse.json({ ok: deleted });
  } catch (error) {
    console.warn(
      "[livrescos] Não foi possível remover a capa antiga do Cloudinary.",
      error,
    );
    return NextResponse.json({ ok: false });
  }
}
