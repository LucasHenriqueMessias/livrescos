import { auth } from "@/lib/firebase";

export const MAX_COVER_SIZE_BYTES = 5 * 1024 * 1024;

const MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

export const ACCEPTED_COVER_TYPES = MIME_TYPES;

export const COVER_ACCEPT_ATTRIBUTE = ACCEPTED_COVER_TYPES.join(",");

/** Valida tipo e tamanho antes de iniciar o upload. */
export function validateCoverFile(file: File): string | null {
  if (!ACCEPTED_COVER_TYPES.includes(file.type)) {
    return "Formato não suportado. Envie uma imagem JPG, PNG, WebP, GIF ou AVIF.";
  }

  if (file.size > MAX_COVER_SIZE_BYTES) {
    return "A imagem deve ter no máximo 5 MB.";
  }

  if (file.size === 0) {
    return "O arquivo selecionado está vazio.";
  }

  return null;
}

export interface UploadedCover {
  url: string;
  path: string;
}

interface SignedUploadResponse {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  publicId: string;
}

interface CloudinaryUploadResult {
  secure_url?: string;
  public_id?: string;
  error?: { message?: string };
}

function getCloudName(): string {
  return process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() ?? "";
}

/** Verifica se a URL pertence ao Cloudinary configurado para o projeto. */
export function isAppStorageUrl(url: string | undefined | null): boolean {
  if (!url) {
    return false;
  }

  const cloudName = getCloudName();

  if (!cloudName) {
    return false;
  }

  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "res.cloudinary.com" &&
      parsed.pathname.startsWith(`/${cloudName}/image/upload/`)
    );
  } catch {
    return false;
  }
}

async function getAdminToken(): Promise<string> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error(
      "Sua sessão expirou. Entre novamente no painel para enviar imagens.",
    );
  }

  return user.getIdToken();
}

async function requestUploadSignature(
  folder: string,
  token: string,
): Promise<SignedUploadResponse> {
  const response = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ folder }),
  });

  const data = (await response.json().catch(() => null)) as
    | (Partial<SignedUploadResponse> & { error?: string })
    | null;

  if (
    !response.ok ||
    !data ||
    typeof data.cloudName !== "string" ||
    typeof data.apiKey !== "string" ||
    typeof data.timestamp !== "number" ||
    typeof data.signature !== "string" ||
    typeof data.publicId !== "string"
  ) {
    throw new Error(
      data?.error ??
        "Não foi possível preparar o envio da imagem. Tente novamente.",
    );
  }

  return data as SignedUploadResponse;
}

function sendToCloudinary(
  file: File,
  signed: SignedUploadResponse,
  onProgress?: (percent: number) => void,
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", signed.apiKey);
    formData.append("timestamp", String(signed.timestamp));
    formData.append("signature", signed.signature);
    formData.append("public_id", signed.publicId);

    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(
        signed.cloudName,
      )}/image/upload`,
    );

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let parsed: CloudinaryUploadResult | null = null;

      try {
        parsed = JSON.parse(xhr.responseText) as CloudinaryUploadResult;
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed) {
        onProgress?.(100);
        resolve(parsed);
        return;
      }

      console.error(
        "[livrescos] Cloudinary recusou o upload da imagem.",
        xhr.status,
        parsed?.error?.message,
      );
      reject(
        new Error(
          "Não foi possível enviar a imagem para o Cloudinary. Tente novamente.",
        ),
      );
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Falha de conexão ao enviar a imagem. Verifique sua internet e tente novamente.",
        ),
      );
    };

    xhr.onabort = () => {
      reject(new Error("O envio da imagem foi cancelado."));
    };

    onProgress?.(0);
    xhr.send(formData);
  });
}

/**
 * Envia uma imagem para o Cloudinary e devolve a URL pública.
 * `folder` define o diretório (ex.: "covers/posts").
 */
export async function uploadCoverImage(
  file: File,
  folder: string,
  onProgress?: (percent: number) => void,
): Promise<UploadedCover> {
  const validationError = validateCoverFile(file);

  if (validationError) {
    throw new Error(validationError);
  }

  const token = await getAdminToken();
  const signed = await requestUploadSignature(folder, token);
  const result = await sendToCloudinary(file, signed, onProgress);

  if (!result.secure_url || !result.public_id) {
    throw new Error(
      "O Cloudinary não retornou a URL da imagem. Tente novamente.",
    );
  }

  return { url: result.secure_url, path: result.public_id };
}

/**
 * Remove uma imagem antiga do Cloudinary (best-effort).
 * Só apaga arquivos do nosso cloud e nunca lança erros para a UI.
 */
export async function deleteCoverByUrl(
  url: string | undefined | null,
): Promise<void> {
  if (!url || !isAppStorageUrl(url)) {
    return;
  }

  const user = auth.currentUser;

  if (!user) {
    return;
  }

  try {
    const token = await user.getIdToken();
    const response = await fetch("/api/cloudinary/delete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ url }),
    });

    if (!response.ok) {
      console.warn(
        "[livrescos] Não foi possível remover a capa antiga do Cloudinary.",
        response.status,
      );
    }
  } catch (error) {
    console.warn(
      "[livrescos] Não foi possível remover a capa antiga do Cloudinary.",
      error,
    );
  }
}
