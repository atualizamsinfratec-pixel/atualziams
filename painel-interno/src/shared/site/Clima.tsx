import { useEffect, useState } from "react";
import { Cloud, CloudFog, CloudLightning, CloudRain, Droplets, Moon, Sun, Wind } from "lucide-react";
import type { Clima } from "../types";
import { useModal } from "../ui/Modal";

const ICONES = { sol: Sun, nuvens: Cloud, chuva: CloudRain, tempestade: CloudLightning, neblina: CloudFog, noite: Moon };
const guardado = new Map<string, Promise<Clima | null>>();

export function useClima(cidade: string): Clima | null | undefined {
  const [clima, setClima] = useState<Clima | null | undefined>(undefined);
  useEffect(() => {
    if (!cidade) return setClima(null);
    let vivo = true;
    if (!guardado.has(cidade)) {
      guardado.set(
        cidade,
        fetch(`/api/clima?cidade=${encodeURIComponent(cidade)}`)
          .then((r) => (r.ok ? (r.json() as Promise<Clima>) : null))
          .catch(() => null),
      );
    }
    void guardado.get(cidade)!.then((c) => vivo && setClima(c && typeof c.temperatura === "number" ? c : null));
    return () => {
      vivo = false;
    };
  }, [cidade]);
  return clima;
}

export function IconeClima({ condicao, className }: { condicao: Clima["condicao"]; className?: string }) {
  const I = ICONES[condicao] ?? Cloud;
  return <I className={className} />;
}

/** Selo pequeno do cabeçalho. Ao clicar, abre a previsão em um modal. */
export function SeloClima({ cidade }: { cidade: string }) {
  const clima = useClima(cidade);
  const modal = useModal();
  if (!clima) return null;
  return (
    <button
      onClick={() => modal.abrir({ titulo: "Previsão do tempo", largura: "pequena", conteudo: <PainelClima clima={clima} /> })}
      className="flex items-center gap-2 rounded-full border border-linha bg-cartao px-3 py-1.5 text-sm font-semibold transition hover:border-marca/40 hover:bg-marca-clara"
      aria-label={`Tempo em ${clima.cidade}: ${clima.temperatura} graus. Ver previsão`}
    >
      <IconeClima condicao={clima.condicao} className="size-4 text-marca" />
      <span>{clima.temperatura}°</span>
      <span className="hidden font-normal text-suave sm:inline">{clima.cidade}</span>
    </button>
  );
}

export function PainelClima({ clima }: { clima: Clima }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-marca-clara text-marca">
          <IconeClima condicao={clima.condicao} className="size-8" />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-suave">{clima.cidade}</p>
          <p className="font-titulo text-4xl font-extrabold leading-none">{clima.temperatura}°C</p>
          <p className="mt-1 text-sm text-suave first-letter:uppercase">{clima.descricao}</p>
        </div>
      </div>
      {(clima.umidade != null || clima.vento) && (
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-suave">
          {clima.umidade != null && (
            <span className="flex items-center gap-1.5">
              <Droplets className="size-4" /> Umidade {clima.umidade}%
            </span>
          )}
          {clima.vento && (
            <span className="flex items-center gap-1.5">
              <Wind className="size-4" /> Vento {clima.vento}
            </span>
          )}
        </div>
      )}
      {clima.previsao.length > 0 && (
        <ul className="grid grid-cols-4 gap-2">
          {clima.previsao.slice(0, 4).map((d) => (
            <li key={d.dia} className="flex flex-col items-center gap-1 rounded-2xl bg-fundo px-2 py-3 text-center">
              <span className="text-xs font-semibold uppercase text-suave">{d.dia}</span>
              <IconeClima condicao={d.condicao} className="size-5 text-marca" />
              <span className="text-sm font-bold">{d.max}°</span>
              <span className="text-xs text-suave">{d.min}°</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
