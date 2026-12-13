import { describe, expect, it } from "vitest";
import type { Bloco, Materia } from "../shared/types";
import { blocoVisivel, criarBloco, deslocar, inserir, mover, remover, trocar } from "../shared/arvore";
import { emDestaque, linkWhatsApp } from "../shared/util";
import { mensagemAmigavel } from "../shared/mensagens";

const b = (id: string, extra: Partial<Bloco> = {}): Bloco => ({ ...criarBloco("texto"), id, ...extra });
const ids = (bs: Bloco[]) => bs.map((x) => x.id);

describe("blocos da página", () => {
  it("bloco desligado ou fora das datas não aparece no site", () => {
    expect(blocoVisivel(b("a"), "2027-01-10")).toBe(true);
    expect(blocoVisivel(b("a", { ativo: false }), "2027-01-10")).toBe(false);
    expect(blocoVisivel(b("a", { inicio: "2027-01-11" }), "2027-01-10")).toBe(false);
    expect(blocoVisivel(b("a", { fim: "2027-01-09" }), "2027-01-10")).toBe(false);
    expect(blocoVisivel(b("a", { inicio: "2027-01-01", fim: "2027-01-10" }), "2027-01-10")).toBe(true);
  });

  it("insere um campo acima, abaixo e dentro de um bloco geral", () => {
    const secao: Bloco = { ...criarBloco("secao"), id: "s", filhos: [b("x")] };
    expect(ids(inserir([b("a"), b("c")], b("n"), "c", "antes"))).toEqual(["a", "n", "c"]);
    expect(ids(inserir([b("a"), b("c")], b("n"), "a", "depois"))).toEqual(["a", "n", "c"]);
    expect(ids(inserir([secao], b("n"), "s", "dentro")[0]!.filhos!)).toEqual(["x", "n"]);
  });

  it("soltar em cima de outro bloco troca os dois de lugar", () => {
    expect(ids(trocar([b("a"), b("m"), b("c")], "a", "c"))).toEqual(["c", "m", "a"]);
  });

  it("arrastar muda a posição e nunca coloca um bloco dentro dele mesmo", () => {
    const secao: Bloco = { ...criarBloco("secao"), id: "s", filhos: [b("x")] };
    expect(ids(mover([b("a"), b("m"), b("c")], "c", "a", "antes"))).toEqual(["c", "a", "m"]);
    const dentro = mover([secao, b("a")], "a", "s", "dentro");
    expect(ids(dentro)).toEqual(["s"]);
    expect(ids(dentro[0]!.filhos!)).toEqual(["x", "a"]);
    const igual = [secao, b("a")];
    expect(mover(igual, "s", "x", "depois")).toBe(igual);
  });

  it("sobe, desce e apaga blocos, inclusive os de dentro", () => {
    expect(ids(deslocar([b("a"), b("m"), b("c")], "c", -1))).toEqual(["a", "c", "m"]);
    const secao: Bloco = { ...criarBloco("secao"), id: "s", filhos: [b("x"), b("y")] };
    expect(ids(remover([secao], "x")[0]!.filhos!)).toEqual(["y"]);
  });
});

describe("regras gerais", () => {
  it("monta o link do WhatsApp com o 55 e o texto pronto", () => {
    expect(linkWhatsApp("(67) 99999-0000", "Olá, Vitor!")).toBe("https://wa.me/5567999990000?text=Ol%C3%A1%2C%20Vitor!");
    expect(linkWhatsApp("5567999990000", "oi")).toBe("https://wa.me/5567999990000?text=oi");
  });

  it("o destaque vale só até a data escolhida", () => {
    const m = { destaque: true, destaqueAte: "2027-01-10" } as Materia;
    expect(emDestaque(m, "2027-01-10")).toBe(true);
    expect(emDestaque(m, "2027-01-11")).toBe(false);
    expect(emDestaque({ destaque: true } as Materia, "2030-01-01")).toBe(true);
    expect(emDestaque({ destaque: false } as Materia, "2027-01-01")).toBe(false);
  });

  it("nunca mostra o texto técnico do servidor", () => {
    expect(mensagemAmigavel({ code: "auth/invalid-credential", message: "Firebase: Error (auth/invalid-credential)." })).toBe("E-mail ou senha incorretos. Confira os dados e tente de novo.");
    expect(mensagemAmigavel(new Error("FirebaseError: Missing or insufficient permissions"))).toBe("Não foi possível concluir. Tente novamente em instantes.");
  });
});
