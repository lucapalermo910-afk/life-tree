// Registro rápido (16/12/2026, pedido do usuário: "input clicando num botão flutuante").
// Rotina (gasto, peso, cardio) = um toque + número, gravado direto pelas mesmas ações do
// Coach, sem chamar a API. O que é ambíguo (refeição, "outra coisa") vai para o Assistente,
// por texto ou voz. Aberto pelo botão "+" flutuante, pela tela Hoje e pelos atalhos do ícone.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { YESOD_ACTION_HANDLERS } from "./yesodActions.js";
import { GEBURAH_ACTION_HANDLERS } from "./geburahActions.js";
import { TIPOS_CARDIO } from "./cardapio.js";

const ler = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch { return f; } };
const CATS_PADRAO = ["Alimentação", "Mercado", "Transporte", "Casa", "Saúde", "Lazer", "Outros"];

export const TIPOS_REGISTRO = [
  { id: "gasto", rotulo: "Gasto", cor: "#10b981" },
  { id: "peso", rotulo: "Peso", cor: "#ef4444" },
  { id: "cardio", rotulo: "Cardio", cor: "#f97316" },
  { id: "refeicao", rotulo: "Refeição", cor: "#f59e0b" },
  { id: "livre", rotulo: "Outra coisa", cor: "#818cf8" },
];

// Ditado pelo microfone (Web Speech API; Chrome no Android tem). Sem suporte, o botão some.
export function useVoz(onTexto) {
  const [ouvindo, setOuvindo] = useState(false);
  const rec = useRef(null);
  const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
  const cb = useRef(onTexto);
  useEffect(() => { cb.current = onTexto; });
  useEffect(() => () => { try { rec.current?.abort(); } catch { /* nada */ } }, []);
  const alternar = () => {
    if (!SR) return;
    if (ouvindo) { try { rec.current?.stop(); } catch { /* nada */ } return; }
    const r = new SR();
    r.lang = "pt-BR"; r.interimResults = false; r.maxAlternatives = 1;
    r.onresult = (e) => cb.current(Array.from(e.results).map((x) => x[0].transcript).join(" "));
    r.onend = () => setOuvindo(false);
    r.onerror = () => setOuvindo(false);
    rec.current = r; setOuvindo(true);
    try { r.start(); } catch { setOuvindo(false); }
  };
  return { suportado: !!SR, ouvindo, alternar };
}

export function BotaoMic({ voz, cor, tamanho = 44 }) {
  if (!voz.suportado) return null;
  return (
    <button type="button" onClick={voz.alternar} aria-label={voz.ouvindo ? "Parar de ouvir" : "Falar"}
      style={{ width: tamanho, height: tamanho, borderRadius: 99, flexShrink: 0, border: "none", cursor: "pointer",
        background: voz.ouvindo ? "#ef4444" : cor + "22", color: voz.ouvindo ? "#fff" : cor, display: "flex", alignItems: "center", justifyContent: "center",
        animation: voz.ouvindo ? "pulse 1.2s infinite" : "none" }}>
      <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5" />
      </svg>
    </button>
  );
}

const Chip = ({ C, ativo, cor, onClick, children }) => (
  <button type="button" onClick={onClick} style={{ padding: "8px 12px", borderRadius: 99, cursor: "pointer", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap",
    border: "1.5px solid " + (ativo ? cor : C.b1), background: ativo ? cor + "22" : "transparent", color: ativo ? cor : C.muted }}>{children}</button>
);

export function RegistroRapido({ C, tipo: tipoInicial = "gasto", textoInicial = "", onClose, onFeito, onAssistente }) {
  const [tipo, setTipo] = useState(tipoInicial);
  const [valor, setValor] = useState("");
  const [desc, setDesc] = useState("");
  const [entrada, setEntrada] = useState(false);
  const [texto, setTexto] = useState(textoInicial);
  const [erro, setErro] = useState("");
  const accs = ler("lifetree_fin_accs", []), cards = ler("lifetree_fin_cards", []), banks = ler("lifetree_fin_banks", []);
  const nomeBanco = (id) => banks.find((b) => b.id === id)?.name;
  const formas = [
    ...accs.filter((a) => !a.isCash).map((a) => ({ id: "a" + a.id, rotulo: a.name || nomeBanco(a.bankId) || "Conta", method: "pix", account: a.name || nomeBanco(a.bankId) })),
    ...cards.map((c) => ({ id: "c" + c.id, rotulo: "Cartão " + (c.name || nomeBanco(c.bankId) || ""), method: "credito", card: c.name || nomeBanco(c.bankId) })),
    { id: "dinheiro", rotulo: "Dinheiro", method: "dinheiro" },
  ];
  const [forma, setForma] = useState(formas[0].id);
  const catsSalvas = ler("lifetree_fin_catsout", []);
  const cats = catsSalvas.length ? catsSalvas : CATS_PADRAO;
  const [cat, setCat] = useState(cats[0]);
  const [tipoCardio, setTipoCardio] = useState(TIPOS_CARDIO[0]);
  const voz = useVoz((t) => setTexto((x) => (x ? x + " " : "") + t));
  const vozDesc = useVoz((t) => setDesc(t));
  const def = TIPOS_REGISTRO.find((t) => t.id === tipo);
  const num = Number(String(valor).replace(",", "."));

  const salvar = () => {
    setErro("");
    let r;
    if (tipo === "gasto") {
      if (!num) return setErro("Informe o valor.");
      const f = formas.find((x) => x.id === forma) || formas[formas.length - 1];
      r = YESOD_ACTION_HANDLERS.create_transaction({ type: entrada ? "in" : "out", amount: num, desc: desc.trim() || (entrada ? "Entrada" : cat), cat: entrada ? "Outros" : cat, method: f.method, account: f.account, card: f.card });
    } else if (tipo === "peso") {
      if (!num || num < 20 || num > 400) return setErro("Informe o peso em kg.");
      r = GEBURAH_ACTION_HANDLERS.register_weight({ peso: num });
    } else if (tipo === "cardio") {
      if (!num) return setErro("Informe os minutos.");
      r = GEBURAH_ACTION_HANDLERS.register_cardio({ min: num, tipo: tipoCardio });
    } else {
      const t = texto.trim();
      if (!t) return setErro(tipo === "refeicao" ? "Diga o que comeu." : "Escreva ou fale o que quer registrar.");
      onAssistente(tipo === "refeicao" ? "Registre esta refeição: " + t : t);
      onClose();
      return;
    }
    if (!r?.ok) return setErro(r?.message || "Não consegui registrar.");
    onFeito(r.message);
    onClose();
  };

  const input = { width: "100%", background: C.bg, border: "1.5px solid " + C.b1, borderRadius: 12, padding: "12px 14px", color: C.text, fontSize: 16, outline: "none", fontFamily: "inherit", boxSizing: "border-box" };
  const rotulo = { fontSize: 10, fontWeight: 800, letterSpacing: 1, color: C.muted, margin: "14px 0 6px" };

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Registro rápido" onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 400, background: "#0007", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 430, background: C.surface, borderRadius: "20px 20px 0 0", padding: "14px 16px 22px", animation: "slideUp .2s ease", maxHeight: "88vh", overflowY: "auto", boxSizing: "border-box", fontFamily: "'Inter',system-ui,sans-serif" }}>
        <div style={{ width: 36, height: 4, borderRadius: 99, background: C.b1, margin: "0 auto 12px" }} />
        <div style={{ display: "flex", alignItems: "center", marginBottom: 10 }}>
          <div style={{ flex: 1, fontSize: 16, fontWeight: 800, color: C.text }}>Registrar</div>
          <button onClick={onClose} aria-label="Fechar" style={{ width: 32, height: 32, borderRadius: 99, border: "none", background: C.b1, color: C.muted, cursor: "pointer", fontSize: 14 }}>✕</button>
        </div>
        <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
          {TIPOS_REGISTRO.map((t) => <Chip key={t.id} C={C} ativo={tipo === t.id} cor={t.cor} onClick={() => { setTipo(t.id); setErro(""); setValor(""); }}>{t.rotulo}</Chip>)}
        </div>

        {tipo === "gasto" && <>
          <div style={{ display: "flex", gap: 6, marginTop: 14 }}>
            <Chip C={C} ativo={!entrada} cor="#ef4444" onClick={() => setEntrada(false)}>Saída</Chip>
            <Chip C={C} ativo={entrada} cor="#10b981" onClick={() => setEntrada(true)}>Entrada</Chip>
          </div>
          <div style={rotulo}>VALOR (R$)</div>
          <input autoFocus inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" style={{ ...input, fontSize: 28, fontWeight: 800 }} />
          <div style={rotulo}>DESCRIÇÃO</div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder={entrada ? "Ex: salário" : "Ex: mercado"} style={input} />
            <BotaoMic voz={vozDesc} cor={def.cor} />
          </div>
          {!entrada && <><div style={rotulo}>CATEGORIA</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{cats.map((c) => <Chip key={c} C={C} ativo={cat === c} cor={def.cor} onClick={() => setCat(c)}>{c}</Chip>)}</div></>}
          <div style={rotulo}>{entrada ? "ONDE ENTROU" : "COMO PAGOU"}</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{formas.filter((f) => !entrada || f.method !== "credito").map((f) => <Chip key={f.id} C={C} ativo={forma === f.id} cor={def.cor} onClick={() => setForma(f.id)}>{f.rotulo}</Chip>)}</div>
        </>}

        {tipo === "peso" && <>
          <div style={rotulo}>PESO DE HOJE (KG, EM JEJUM)</div>
          <input autoFocus inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="Ex: 86,4" style={{ ...input, fontSize: 28, fontWeight: 800 }} />
        </>}

        {tipo === "cardio" && <>
          <div style={rotulo}>MINUTOS</div>
          <input autoFocus inputMode="numeric" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="Ex: 30" style={{ ...input, fontSize: 28, fontWeight: 800 }} />
          <div style={rotulo}>TIPO</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{TIPOS_CARDIO.map((t) => <Chip key={t} C={C} ativo={tipoCardio === t} cor={def.cor} onClick={() => setTipoCardio(t)}>{t}</Chip>)}</div>
        </>}

        {(tipo === "refeicao" || tipo === "livre") && <>
          <div style={rotulo}>{tipo === "refeicao" ? "O QUE VOCÊ COMEU" : "O QUE QUER REGISTRAR OU PEDIR"}</div>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <textarea autoFocus rows={3} value={texto} onChange={(e) => setTexto(e.target.value)}
              placeholder={tipo === "refeicao" ? "Ex: almoço, 150 g de arroz, 180 g de frango e salada" : "Ex: paguei 120 de luz no Nubank"} style={{ ...input, resize: "none", fontSize: 15 }} />
            <BotaoMic voz={voz} cor={def.cor} />
          </div>
          <div style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>O Assistente entende e pede sua confirmação antes de gravar.</div>
        </>}

        {erro && <div style={{ color: "#ef4444", fontSize: 12, fontWeight: 700, marginTop: 10 }}>{erro}</div>}
        <button onClick={salvar} style={{ width: "100%", marginTop: 16, padding: "14px", borderRadius: 14, border: "none", cursor: "pointer", background: def.cor, color: "#fff", fontWeight: 800, fontSize: 15 }}>
          {tipo === "refeicao" || tipo === "livre" ? "Enviar ao Assistente" : "Salvar"}
        </button>
      </div>
    </div>,
    document.body
  );
}
