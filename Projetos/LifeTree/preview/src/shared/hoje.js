// Tela "Hoje" (16/12/2026, pedido do usuário: app com "pegada de assistente pessoal").
// Junta, sem chamar a API, o que precisa de atenção hoje em todas as áreas: tarefas dos
// objetivos, avisos (Saúde + Finanças) e um número por área. Só leitura de localStorage.
import { feedbacksDaSaude, lerDadosSaude, dispensados } from "./feedback.js";
import { execucaoDoPlano } from "./planejamento.js";

const ler = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch { return f; } };
export const hojeISO = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const somaDias = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
export const dataCurta = (s) => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) : "");
export const reais = (n) => "R$ " + Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Tarefas pendentes dos objetivos: atrasadas + as que vencem até daqui a 3 dias.
export function tarefasDeHoje(hoje = hojeISO()) {
  const lim = somaDias(hoje, 3);
  return ler("lifetree_geb_objetivos", []).filter((o) => !o.done).flatMap((o) => (o.plano?.steps || []).flatMap((s, i) =>
    (s.tarefas || []).map((t) => ({ ...t, objetivoId: o.id, objetivo: o.title, fase: i + 1 }))))
    .filter((t) => !t.done && t.ate && t.ate <= lim)
    .sort((a, b) => a.ate.localeCompare(b.ate));
}

// Contas a pagar: recorrentes ativas de saída vencidas ou vencendo em até 3 dias.
function avisosDeFinancas(hoje) {
  const lim = somaDias(hoje, 3);
  const recs = ler("lifetree_fin_recurrings", []).filter((r) => r.active && r.type !== "in" && r.nextDate && r.nextDate <= lim);
  if (!recs.length) return [];
  const vencidas = recs.filter((r) => r.nextDate < hoje);
  const total = recs.reduce((s, r) => s + Number(r.amount || 0), 0);
  return [{
    id: "fin_contas:" + hoje, area: "yesod", nivel: vencidas.length ? "alerta" : "info",
    titulo: vencidas.length ? (vencidas.length === 1 ? "Conta vencida" : vencidas.length + " contas vencidas") : "Contas a pagar",
    texto: recs.slice(0, 3).map((r) => r.desc + " " + reais(r.amount) + " (" + (r.nextDate < hoje ? "venceu " : "vence ") + dataCurta(r.nextDate) + ")").join(" · ") +
      (recs.length > 3 ? " · …" : "") + ". Total: " + reais(total) + ".",
    pergunta: "Quais contas vencem nos próximos dias e de onde sai o dinheiro para pagar?",
    skill: "yesod",
  }];
}

// Feed único de avisos de todas as áreas, sem repetir e sem os dispensados hoje.
export function avisosDeHoje(hoje = hojeISO()) {
  const fora = dispensados();
  const saude = feedbacksDaSaude(lerDadosSaude(), hoje).map((f) => ({ ...f, area: "geburah", skill: "geburah" }));
  const ordem = { alerta: 0, info: 1, ok: 2 };
  return [...saude, ...avisosDeFinancas(hoje)]
    .filter((f) => !fora[f.id])
    // As tarefas já aparecem na lista "Para hoje": não repetir o aviso delas.
    .filter((f) => !/^tarefas_/.test(f.id))
    .sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
}

// Um número que importa por área (null = nada registrado ainda).
export function resumoDasAreas(hoje = hojeISO()) {
  const mes = hoje.slice(0, 7);
  const accs = ler("lifetree_fin_accs", []), cards = ler("lifetree_fin_cards", []);
  const txs = [...accs.flatMap((a) => a.txs || []), ...cards.flatMap((c) => c.txs || [])].filter((t) => String(t.date || "").slice(0, 7) === mes);
  const saidas = txs.filter((t) => t.type === "out").reduce((s, t) => s + Number(t.amount || 0), 0);
  const entradas = txs.filter((t) => t.type === "in").reduce((s, t) => s + Number(t.amount || 0), 0);
  const pes = ler("lifetree_geb_pesagens", []).filter((p) => p?.data && Number(p.peso)).sort((a, b) => a.data.localeCompare(b.data));
  const obj = ler("lifetree_geb_objetivos", []).find((o) => !o.done && o.plano);
  const ex = obj ? execucaoDoPlano(obj.plano) : null;
  const pend = tarefasDeHoje(hoje).length;
  return {
    yesod: txs.length ? { valor: reais(saidas), legenda: "gasto no mês" + (entradas ? " · entrou " + reais(entradas) : "") } : null,
    geburah: pes.length ? { valor: Number(pes[pes.length - 1].peso).toLocaleString("pt-BR") + " kg", legenda: (obj ? obj.title + " · " : "") + "pesagem de " + dataCurta(pes[pes.length - 1].data) }
      : obj ? { valor: ex?.pct != null ? ex.pct + "%" : "—", legenda: obj.title } : null,
    malkuth: pend ? { valor: String(pend), legenda: pend === 1 ? "tarefa para agora" : "tarefas para agora" } : null,
  };
}
