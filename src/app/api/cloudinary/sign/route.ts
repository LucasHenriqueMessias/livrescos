import { NextResponse } from "next/server";
import {
  createCoverPublicId,
  getCloudinaryConfig,
  isCoverFolder,
  signCloudinaryParams,
} from "@/lib/cloudinary";
import { verifyAdminRequest } from "@/lib/server-auth";

export const runtime = "nodejs";

interface SignPayload {
  folder?: unknown;
}

/**
 * Gera os parâmetros assinados para o upload direto de capas do painel
 * para o Cloudinary. O segredo da API nunca sai do servidor.
 */
export async function POST(request: Request) {
  if (!(await verifyAdminRequest(request))) {
    return NextResponse.json(
      { error: "Sua sessão expirou. Entre novamente no painel." },
      { status: 401 },
    );
  }

  let payload: SignPayload;

  try {
    payload = (await request.json()) as SignPayload;
  } catch {
    return NextResponse.json(
      { error: "Requisição inválida." },
      { status: 400 },
    );
  }

  const folder =
    typeof payload.folder === "string"
      ? payload.folder.trim().replace(/^\/+|\/+$/g, "")
      : "";

  if (!isCoverFolder(folder)) {
    return NextResponse.json(
      { error: "Pasta de destino inválida." },
      { status: 400 },
    );
  }

  const config = getCloudinaryConfig();

  if (!config) {
    console.error(
      "[livrescos] Cloudinary não configurado. Defina CLOUDINARY_URL ou CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET e NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME.",
    );
    return NextResponse.json(
      { error: "O envio de imagens ainda não está configurado no servidor." },
      { status: 500 },
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = createCoverPublicId(folder);
  const signature = signCloudinaryParams(
    { public_id: publicId, timestamp },
    config.apiSecret,
  );

  return NextResponse.json({
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    timestamp,
    signature,
    publicId,
  });
}
