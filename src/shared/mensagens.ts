/** Mensagens prontas. Nenhum texto técnico do servidor é mostrado para a pessoa. */
const MAPA: Record<string, string> = {
  "auth/invalid-credential": "E-mail ou senha incorretos. Confira os dados e tente de novo.",
  "auth/wrong-password": "E-mail ou senha incorretos. Confira os dados e tente de novo.",
  "auth/user-not-found": "Não encontramos uma conta com este e-mail.",
  "auth/email-already-in-use": "Já existe uma conta com este e-mail. Tente entrar.",
  "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
  "auth/invalid-email": "O e-mail informado não parece válido.",
  "auth/popup-closed-by-user": "A janela do Google foi fechada antes de concluir.",
  "auth/cancelled-popup-request": "A janela do Google foi fechada antes de concluir.",
  "auth/popup-blocked": "O navegador bloqueou a janela do Google. Libere pop-ups e tente de novo.",
  "auth/too-many-requests": "Muitas tentativas seguidas. Aguarde alguns minutos.",
  "auth/network-request-failed": "Sem conexão com a internet. Verifique e tente de novo.",
  "auth/operation-not-allowed": "Esta forma de entrada ainda não foi ativada.",
  "auth/unauthorized-domain": "Este endereço ainda não foi liberado para entrar com o Google.",
  "permission-denied": "Você não tem permissão para fazer isso.",
  unavailable: "Não foi possível conectar agora. Tente novamente em instantes.",
  "resource-exhausted": "O limite de uso de hoje foi atingido. Tente novamente amanhã.",
};

export function mensagemAmigavel(erro: unknown, padrao = "Não foi possível concluir. Tente novamente em instantes."): string {
  const codigo = (erro as { code?: string })?.code ?? "";
  return MAPA[codigo] ?? MAPA[codigo.replace(/^firestore\//, "")] ?? padrao;
}
