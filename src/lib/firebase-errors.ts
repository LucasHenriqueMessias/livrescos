const ERROR_MESSAGES: Record<string, string> = {
  "auth/invalid-credential":
    "E-mail ou senha incorretos. Confira os dados e tente novamente.",
  "auth/invalid-email": "Informe um endereço de e-mail válido.",
  "auth/user-not-found": "Não encontramos uma conta com este e-mail.",
  "auth/wrong-password": "Senha incorreta. Confira e tente novamente.",
  "auth/user-disabled": "Esta conta foi desativada. Fale com a administração.",
  "auth/too-many-requests":
    "Muitas tentativas sem sucesso. Aguarde alguns minutos antes de tentar novamente.",
  "auth/network-request-failed":
    "Falha de conexão com o Firebase. Verifique sua internet e tente novamente.",
  "auth/configuration-not-found":
    "O login por e-mail e senha ainda não foi ativado no projeto Firebase.",
  "auth/operation-not-allowed":
    "O login por e-mail e senha ainda não foi ativado no projeto Firebase.",
  "auth/missing-email": "Informe seu e-mail para continuar.",
  "auth/expired-action-code":
    "Este link de redefinição expirou. Solicite um novo e-mail.",
  "auth/invalid-action-code":
    "Este link de redefinição não é mais válido. Solicite um novo e-mail.",
  "permission-denied":
    "Você não tem permissão para realizar esta ação. Verifique se está autenticada e se as regras do Firestore foram publicadas.",
  unauthenticated: "Sua sessão expirou. Entre novamente no painel.",
  "failed-precondition":
    "A consulta precisa de um índice no Firestore. Publique os índices do arquivo firestore.indexes.json.",
  unavailable:
    "O Firestore está indisponível no momento. Verifique sua conexão e tente novamente.",
  "not-found": "O registro não foi encontrado. Ele pode ter sido removido.",
};

function getErrorCode(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
  ) {
    return (error as { code: string }).code;
  }

  return "";
}

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }

  return "";
}

/**
 * Traduz códigos do Firebase Auth e do Firestore para mensagens amigáveis
 * em português. Quando o erro não é conhecido, devolve o fallback.
 */
export function getFirebaseErrorMessage(
  error: unknown,
  fallback: string,
): string {
  const code = getErrorCode(error);

  if (code && ERROR_MESSAGES[code]) {
    return ERROR_MESSAGES[code];
  }

  const rawMessage = getErrorMessage(error);

  // Erros de validação/upload com mensagem própria em português.
  if (rawMessage && !code) {
    return rawMessage;
  }

  return fallback;
}
