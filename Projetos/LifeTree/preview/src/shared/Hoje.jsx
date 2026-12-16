// Tela inicial "Hoje" (16/12/2026). Responde "o que preciso fazer agora?" para o app inteiro:
// registrar rápido → avisos (todas as áreas, sem repetir) → tarefas → um número por área.
// A árvore virou aba própria; daqui se entra nas áreas pela lista "Suas áreas".
import { useEffect, useState } from "react";
import { avisosDeHoje, tarefasDeHoje, resumoDasAreas, hojeISO, dataCurta } from "./hoje.js";
import { dispensar } from "./feedback.js";
import { destinoDaTarefa } from "./planejamento.js";
import { GEBURAH_ACTION_HANDLERS } from "./geburahActions.js";
import { TIPOS_REGISTRO } from "./RegistroRapido.jsx";

const COR_NIVEL = { alerta: "#f59e0b", info: "#3b82f6", ok: "#10b981" };
const saudacao = () => { const h = new Date().getHours(); return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"; };
const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

const Titulo = ({ C, children, acao }) => (
  <div style={{ display: "flex", alignItems: "baseline", margin: "22px 0 10px" }}>
    <div style={{ flex: 1, fontSize: 11, fontWeight: 800, letterSpacing: 1.2, color: C.muted }}>{children}</div>
    {acao}
  </div>
);

export function Hoje({ C, sefirot, abrirModulo, abrirTela, abrirObjetivo, abrirRegistro, perguntar }) {
  const [, bump] = useState(0);
  const [todosAvisos, setTodosAvisos] = useState(false);
  const refresh = () => bump((n) => n + 1);
  useEffect(() => {
    const on = () => refresh();
    window.addEventListener("lifetree:coach-data-updated", on);
    document.addEventListener("visibilitychange", on);
    return () => { window.removeEventListener("lifetree:coach-data-updated", on); document.removeEventListener("visibilitychange", on); };
  }, []);

  const hoje = hojeISO();
  const avisos = avisosDeHoje(hoje);
  const tarefas = tarefasDeHoje(hoje);
  const areas = resumoDasAreas(hoje);
  const d = new Date();

  const irPara = (t) => {
    const dest = destinoDaTarefa(t);
    if (dest.agenda) { window.open(dest.url, "_blank", "noopener"); return; }
    if (dest.objetivo) { abrirObjetivo("geburah", t.objetivoId); return; }
    abrirTela(dest);
  };
  const marcar = (t) => { GEBURAH_ACTION_HANDLERS.toggle_tarefa_objetivo({ objetivoId: t.objetivoId, tarefaId: t.id }); refresh(); };
  const card = { background: C.card, border: "1px solid " + C.b1, borderRadius: 16 };

  return (
    <div style={{ animation: "slideUp .25s ease" }}>
      <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>{DIAS[d.getDay()]}, {dataCurta(hoje)}</div>
      <div style={{ fontSize: 24, fontWeight: 800, color: C.text, letterSpacing: -0.3 }}>{saudacao()}</div>

      {/* Registro rápido: um toque abre o formulário já no tipo certo. */}
      <div style={{ display: "flex", gap: 8, overflowX: "auto", margin: "16px -16px 0", padding: "0 16px 2px" }}>
        {TIPOS_REGISTRO.map((t) => (
          <button key={t.id} onClick={() => abrirRegistro(t.id)}
            style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", borderRadius: 99, cursor: "pointer",
              border: "1px solid " + t.cor + "44", background: t.cor + "14", color: t.cor, fontWeight: 800, fontSize: 13 }}>
            <span style={{ fontSize: 15, lineHeight: 1 }}>+</span>{t.rotulo}
          </button>
        ))}
      </div>

      {avisos.length > 0 && <>
        <Titulo C={C}>AVISOS</Titulo>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {(todosAvisos ? avisos : avisos.slice(0, 2)).map((a) => {
            const s = sefirot.find((x) => x.id === a.area);
            return (
              <div key={a.id} style={{ ...card, padding: "12px 14px", borderLeft: "3px solid " + COR_NIVEL[a.nivel] }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ flex: 1, fontSize: 13, fontWeight: 800, color: C.text }}>{a.titulo}</div>
                  {s && <span style={{ fontSize: 10, fontWeight: 700, color: s.color }}>{s.meaning}</span>}
                  <button onClick={() => { dispensar(a.id); refresh(); }} aria-label="Dispensar aviso"
                    style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 14, padding: 2 }}>✕</button>
                </div>
                <div style={{ fontSize: 13, color: C.dim, lineHeight: 1.5, marginTop: 4 }}>{a.texto}</div>
                {a.pergunta && <button onClick={() => perguntar(a.pergunta, a.skill)}
                  style={{ marginTop: 8, background: "none", border: "none", padding: 0, color: s?.color || "#818cf8", fontWeight: 800, fontSize: 12, cursor: "pointer" }}>Perguntar ao Assistente →</button>}
              </div>
            );
          })}
          {/* Só 2 avisos de cara, para "Para hoje" aparecer sem rolar. */}
          {avisos.length > 2 && <button onClick={() => setTodosAvisos((v) => !v)}
            style={{ background: "none", border: "none", color: C.muted, fontSize: 12, fontWeight: 700, cursor: "pointer", padding: "2px 0", textAlign: "left" }}>
            {todosAvisos ? "Mostrar menos" : "+ " + (avisos.length - 2) + (avisos.length - 2 === 1 ? " aviso" : " avisos")}</button>}
        </div>
      </>}

      <Titulo C={C} acao={<button onClick={() => abrirModulo("malkuth")} style={{ background: "none", border: "none", color: C.muted, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Ver todas</button>}>PARA HOJE</Titulo>
      {tarefas.length === 0 ? (
        <div style={{ ...card, padding: "14px", fontSize: 13, color: C.muted }}>Nada vencendo nos próximos dias.</div>
      ) : (
        <div style={{ ...card, overflow: "hidden" }}>
          {tarefas.slice(0, 6).map((t, i) => {
            const atrasada = t.ate < hoje;
            const dest = destinoDaTarefa(t);
            return (
              <div key={t.objetivoId + t.id} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "12px 14px", borderTop: i ? "1px solid " + C.b1 : "none" }}>
                <button onClick={() => marcar(t)} aria-label="Marcar como feita"
                  style={{ width: 22, height: 22, borderRadius: 7, border: "2px solid " + (atrasada ? "#f59e0b" : C.b2), background: "transparent", cursor: "pointer", flexShrink: 0, marginTop: 1 }} />
                <div style={{ flex: 1, minWidth: 0, cursor: "pointer" }} onClick={() => irPara(t)}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: C.text, lineHeight: 1.35 }}>{t.texto}</div>
                  <div style={{ fontSize: 11, color: atrasada ? "#f59e0b" : C.muted, marginTop: 3, fontWeight: atrasada ? 700 : 500 }}>
                    {atrasada ? "atrasada · era até " : "até "}{dataCurta(t.ate)} · {t.objetivo} · <span style={{ color: "#ef4444" }}>{dest.rotulo} →</span>
                  </div>
                </div>
              </div>
            );
          })}
          {tarefas.length > 6 && <div onClick={() => abrirModulo("malkuth")} style={{ padding: "10px 14px", borderTop: "1px solid " + C.b1, fontSize: 12, color: C.muted, cursor: "pointer" }}>+ {tarefas.length - 6} no Controle</div>}
        </div>
      )}

      <Titulo C={C}>SUAS ÁREAS</Titulo>
      <div style={{ ...card, overflow: "hidden" }}>
        {sefirot.map((s, i) => {
          const r = areas[s.id];
          return (
            <button key={s.id} onClick={() => abrirModulo(s.id)}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", background: "none", border: "none", borderTop: i ? "1px solid " + C.b1 : "none", cursor: "pointer", textAlign: "left" }}>
              <div style={{ width: 10, height: 10, borderRadius: 99, background: s.color, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{s.meaning}</div>
                <div style={{ fontSize: 11, color: C.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r ? r.legenda : s.name}</div>
              </div>
              {r && <div style={{ fontSize: 15, fontWeight: 800, color: s.color, flexShrink: 0 }}>{r.valor}</div>}
              <span style={{ color: C.muted, fontSize: 16 }}>›</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
