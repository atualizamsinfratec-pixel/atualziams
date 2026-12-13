/**
 * Autoriza o envio de uma imagem para o Cloudinary.
 * O segredo (CLOUDINARY_API_SECRET) fica só aqui no servidor; o navegador recebe apenas a assinatura.
 * Só atende quem está logado no painel: o comprovante do Firebase é conferido antes.
 */
import { createHash } from "node:crypto";

async function logado(token) {
  const chave = process.env.VITE_FIREBASE_API_KEY;
  if (!chave || !token) return false;
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${chave}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: token }),
  });
  if (!r.ok) return false;
  const j = await r.json();
  return Array.isArray(j.users) && j.users.length === 1;
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  const nuvem = process.env.VITE_CLOUDINARY_CLOUD_NAME;
  const chave = process.env.VITE_CLOUDINARY_API_KEY;
  const segredo = process.env.CLOUDINARY_API_SECRET;
  const responder = (status, corpo) => {
    res.statusCode = status;
    res.end(JSON.stringify(corpo));
  };
  if (req.method !== "POST") return responder(405, { erro: "metodo" });
  if (!nuvem || !chave || !segredo) return responder(503, { erro: "nao-configurado" });
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  let ok = false;
  try {
    ok = await logado(token);
  } catch { /* trata como não logado */ }
  if (!ok) return responder(401, { erro: "nao-autorizado" });

  const timestamp = Math.floor(Date.now() / 1000);
  const pasta = "atualizams";
  const assinatura = createHash("sha1").update(`folder=${pasta}&timestamp=${timestamp}${segredo}`).digest("hex");
  responder(200, { nuvem, chave, timestamp, assinatura, pasta });
}
