/**
 * Previsão do tempo. Roda no servidor (função da Vercel) para a chave não aparecer no navegador.
 * Com HG_WEATHER_KEY usa a HG Brasil; sem chave (ou se ela falhar) usa a Open-Meteo, que é gratuita.
 */
const HG = { storm: "tempestade", snow: "chuva", hail: "chuva", rain: "chuva", fog: "neblina", clear_day: "sol", clear_night: "noite", cloud: "nuvens", cloudly_day: "nuvens", cloudly_night: "nuvens", none_day: "sol", none_night: "noite" };
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function condicaoWmo(codigo, dia = true) {
  if (codigo === 0 || codigo === 1) return dia ? "sol" : "noite";
  if (codigo <= 3) return "nuvens";
  if (codigo === 45 || codigo === 48) return "neblina";
  if (codigo >= 95) return "tempestade";
  return "chuva";
}
const TEXTO = { sol: "céu limpo", noite: "céu limpo", nuvens: "parcialmente nublado", neblina: "neblina", chuva: "chuva", tempestade: "tempestade" };

async function hgBrasil(cidade, chave) {
  const r = await fetch(`https://api.hgbrasil.com/weather?key=${encodeURIComponent(chave)}&city_name=${encodeURIComponent(cidade)}`);
  if (!r.ok) return null;
  const j = await r.json();
  const d = j && j.results;
  if (!d || typeof d.temp !== "number" || j.valid_key === false) return null;
  return {
    cidade: String(d.city || cidade).replace(/,\s*/, "/"),
    temperatura: Math.round(d.temp),
    descricao: String(d.description || "").toLowerCase(),
    condicao: HG[d.condition_slug] || "nuvens",
    umidade: d.humidity,
    vento: d.wind_speedy,
    previsao: (d.forecast || []).slice(1, 5).map((f) => ({ dia: String(f.weekday || "").toLowerCase(), max: f.max, min: f.min, condicao: HG[f.condition] || "nuvens" })),
  };
}

async function openMeteo(cidade) {
  const [nome, uf] = cidade.split(",").map((s) => s.trim());
  const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nome)}&count=5&language=pt&countryCode=BR`)).json();
  const local = (g.results || [])[0];
  if (!local) return null;
  const p = await (
    await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${local.latitude}&longitude=${local.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`)
  ).json();
  if (!p.current) return null;
  const condicao = condicaoWmo(p.current.weather_code, p.current.is_day === 1);
  return {
    cidade: uf ? `${local.name}/${uf}` : local.name,
    temperatura: Math.round(p.current.temperature_2m),
    descricao: TEXTO[condicao],
    condicao,
    umidade: p.current.relative_humidity_2m,
    vento: `${Math.round(p.current.wind_speed_10m)} km/h`,
    previsao: (p.daily.time || []).slice(1, 5).map((data, i) => ({
      dia: DIAS[new Date(data + "T12:00:00").getDay()],
      max: Math.round(p.daily.temperature_2m_max[i + 1]),
      min: Math.round(p.daily.temperature_2m_min[i + 1]),
      condicao: condicaoWmo(p.daily.weather_code[i + 1]),
    })),
  };
}

export default async function handler(req, res) {
  const cidade = (new URL(req.url, "http://local").searchParams.get("cidade") || "Três Lagoas,MS").slice(0, 80);
  let clima = null;
  try {
    if (process.env.HG_WEATHER_KEY) clima = await hgBrasil(cidade, process.env.HG_WEATHER_KEY);
  } catch { /* cai para a alternativa */ }
  try {
    if (!clima) clima = await openMeteo(cidade);
  } catch { /* sem previsão */ }
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (!clima) {
    res.statusCode = 503;
    return res.end(JSON.stringify({ indisponivel: true }));
  }
  res.setHeader("Cache-Control", "public, s-maxage=1800, stale-while-revalidate=3600");
  res.statusCode = 200;
  res.end(JSON.stringify(clima));
}
