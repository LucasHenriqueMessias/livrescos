import { createHash, randomUUID } from "node:crypto";

export const COVER_FOLDERS = [
  "covers/posts",
  "covers/currently-reading",
] as const;

export type CoverFolder = (typeof COVER_FOLDERS)[number];

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export function isCoverFolder(value: string): value is CoverFolder {
  return (COVER_FOLDERS as readonly string[]).includes(value);
}

/**
 * Lê as credenciais do Cloudinary a partir de CLOUDINARY_URL ou das
 * variáveis separadas (CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET e
 * NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME). Executado somente no servidor.
 */
export function getCloudinaryConfig(): CloudinaryConfig | null {
  const urlValue = process.env.CLOUDINARY_URL?.trim();

  if (urlValue) {
    const match = /^cloudinary:\/\/([^:]+):([^@]+)@([^/?#]+)/.exec(urlValue);

    if (match) {
      const apiKey = decodeURIComponent(match[1]);
      const apiSecret = decodeURIComponent(match[2]);
      const cloudName = decodeURIComponent(match[3]);

      if (apiKey && apiSecret && cloudName) {
        return { cloudName, apiKey, apiSecret };
      }
    }
  }

  const cloudName =
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ??
    process.env.CLOUDINARY_CLOUD_NAME?.trim() ??
    "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() ?? "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() ?? "";

  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }

  return null;
}

/**
 * Assinatura oficial do Cloudinary: parâmetros ordenados por nome,
 * serializados como chave=valor unidos por "&", seguidos do api_secret,
 * e então SHA-1 em hexadecimal.
 */
export function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  const serialized = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return createHash("sha1").update(`${serialized}${apiSecret}`).digest("hex");
}

export function createCoverPublicId(folder: CoverFolder): string {
  return `${folder}/${randomUUID()}`;
}

/**
 * Extrai o public_id de uma URL de entrega do Cloudinary pertencente ao
 * cloud configurado. Retorna null se a URL não for do nosso Cloudinary.
 */
export function extractCloudinaryPublicId(
  rawUrl: string,
  cloudName: string,
): string | null {
  try {
    const url = new URL(rawUrl);

    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return null;
    }

    if (url.hostname !== "res.cloudinary.com") {
      return null;
    }

    const prefix = `/${cloudName}/image/upload/`;

    if (!url.pathname.startsWith(prefix)) {
      return null;
    }

    let rest = url.pathname.slice(prefix.length);

    // Ignora transformações eventuais (segmentos com vírgula) antes da versão.
    const versionIndex = rest.search(/(?:^|\/)v\d+\//);
    if (versionIndex >= 0) {
      rest = rest.slice(versionIndex).replace(/^\/?v\d+\//, "");
    }

    const segments = rest
      .split("/")
      .filter(Boolean)
      .map((segment) => decodeURIComponent(segment));

    if (segments.length === 0) {
      return null;
    }

    let lastSegment = segments.pop() as string;
    const dotIndex = lastSegment.lastIndexOf(".");

    if (dotIndex > 0) {
      lastSegment = lastSegment.slice(0, dotIndex);
    }

    if (!lastSegment) {
      return null;
    }

    segments.push(lastSegment);
    return segments.join("/");
  } catch {
    return null;
  }
}

/**
 * Remove uma imagem do Cloudinary via API assinada (best-effort).
 * Retorna true quando a imagem foi removida ou já não existia.
 */
export async function destroyCloudinaryImageByUrl(
  url: string,
  config: CloudinaryConfig,
): Promise<boolean> {
  const publicId = extractCloudinaryPublicId(url, config.cloudName);

  if (!publicId) {
    return false;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    { public_id: publicId, timestamp },
    config.apiSecret,
  );
  const body = new URLSearchParams({
    public_id: publicId,
    api_key: config.apiKey,
    timestamp: String(timestamp),
    signature,
  });

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/destroy`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    console.warn(
      "[livrescos] Cloudinary recusou a exclusão da imagem.",
      response.status,
      publicId,
    );
    return false;
  }

  const data = (await response.json().catch(() => null)) as {
    result?: string;
  } | null;

  return data?.result === "ok" || data?.result === "not found";
}
