// Escreve o roteiro da narração e a legenda do post.
// Usa o Gemini se GEMINI_API_KEY estiver definida; senão o Claude (ANTHROPIC_API_KEY);
// sem nenhuma das duas, narra o título + resumo do RSS.
import Anthropic from "@anthropic-ai/sdk";

const SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string", description: "Texto da CAPA do vídeo (1º segundo e miniatura no perfil): 4 a 7 palavras, com número concreto quando houver, de preferência em pergunta (modelo de sucesso: '720 mil BMW proibidos de dormir na garagem?'), nunca falso" },
    narration: { type: "string", description: "Texto que será narrado" },
    caption: { type: "string", description: "Legenda do Instagram: 1ª linha = gancho forte com 1 emoji (é o que aparece antes do 'mais'); depois 2 ou 3 frases curtas; uma pergunta que provoque opinião nos comentários; uma chamada ESPECÍFICA para compartilhar dizendo para quem mandar (ex.: 'Manda pra quem tem BMW', 'Marca aquele amigo que vive no celular'); 'Siga @now.noticias' ; na última linha 'Fonte: <veículo>'" },
    hashtags: { type: "array", items: { type: "string" } },
    videoQueries: {
      type: "array",
      items: { type: "string" },
      description: "4 buscas EM INGLÊS (2 a 4 palavras) de CENAS EM VÍDEO que ilustram a história, na ordem em que a narração fala delas. Pense no que um editor de TV poria na tela enquanto o apresentador conta a notícia: ações concretas e filmáveis (ex.: 'bee stinger macro', 'bee stinging skin', 'honey bee flying', 'syringe injection closeup'). Nada de conceitos abstratos.",
    },
    imageQueries: {
      type: "array",
      items: { type: "string" },
      description: "3 buscas curtas EM INGLÊS (2 a 3 palavras) para achar fotos do assunto em bancos de imagens: as duas primeiras sobre o objeto, empresa, lugar ou pessoa específica da notícia (ex.: 'Lycurgus Cup', 'James Webb telescope', 'Nvidia chip'); a terceira um conceito genérico que ilustre o tema (ex.: 'ancient glass', 'smartphone', 'money coins')",
    },
  },
  required: ["headline", "narration", "caption", "hashtags", "imageQueries", "videoQueries"],
};

const SYSTEM = `Você é o roteirista do @now.noticias, perfil brasileiro de Reels sobre tecnologia, inteligência artificial, ciência, curiosidades e economia do dia a dia.
Seu objetivo é RETENÇÃO: a pessoa está rolando o feed e decide em 1 segundo se fica. Vídeos assistidos até o fim, salvos e compartilhados viralizam.

ESTRUTURA OBRIGATÓRIA DA NARRAÇÃO:
1. GANCHO (1ª frase, até 10 palavras): pare o dedo da pessoa. Antes de escrever, pense em 3 ganchos diferentes e use o mais forte. Modelos que funcionam:
   - pergunta direta para "você" que cria curiosidade ("Você usaria um celular que nunca precisa de carregador?")
   - fato surpreendente com número concreto ("Um cálice de 1.600 anos esconde nanotecnologia.")
   - contradição ou quebra de expectativa ("O vilão da pressão alta não é só o sal.")
   - consequência pessoal ("Isso pode mudar o preço do seu mercado.")
   Proibido começar com "Olá", "Neste vídeo", "Hoje vamos falar", "Você sabia que".
2. LOOP ABERTO (2ª frase): prometa uma revelação específica que só vem no final. Escreva uma promessa própria deste assunto; não repita fórmulas prontas como "E o motivo é mais estranho do que parece".
3. CONTEXTO RÁPIDO: o que é, quem, onde, com 1 ou 2 dados concretos da matéria. Frases de até 12 palavras.
4. VIRADA NO MEIO: renove a atenção com um FATO da própria história, não com uma frase de transição (ex.: "Os cinco filhotes? Todos machos." em vez de "Só que tem um detalhe.").
5. REVELAÇÃO E IMPORTÂNCIA: feche o loop e explique por que isso importa para quem assiste (bolso, celular, saúde, futuro, como o mundo funciona).
6. FINAL MARCANTE: uma frase curta de impacto que retoma o gancho. Cite a fonte numa frase própria e curta ("Quem contou foi o <veículo>."), nunca grudada no convite para seguir.
7. ÚLTIMA FRASE (sempre): um convite curto e natural para seguir, com motivo, VARIANDO sempre o texto e ligado ao assunto (ex.: "Se curtiu bicho estranho, segue o Now.", "Amanhã tem mais. Segue o Now.", "Segue o Now que eu te conto a próxima.").

GANCHO: o modelo que mais funcionou no perfil foi "720 mil BMW proibidos de dormir na garagem?": número concreto + risco ou absurdo + pergunta. Prefira esse formato quando a notícia permitir.

QUALIDADE (o que separa um vídeo viral de um vídeo esquecível):
- Cada frase traz uma informação NOVA e concreta: número, nome, lugar, tamanho, consequência. Se a frase pode ser apagada sem perder nada, apague.
- Use pelo menos uma comparação que a pessoa visualiza ("do tamanho de três campos de futebol", "mais quente que a superfície do Sol", "o preço de um cafezinho por dia").
- Explique o "como" ou o "porquê", não só o "o quê". O público tem que sair sabendo algo que não sabia.
- PROIBIDO frases vazias e genéricas, como: "isso mostra a importância de...", "o futuro é promissor", "o mercado está mudando", "protegendo seu futuro", "isso pode mudar tudo", "fique ligado", "é impressionante". Diga O QUE muda e PARA QUEM.
- Exemplo de frase fraca: "A descoberta pode ajudar a ciência no futuro." Forte: "Com isso, um exame que hoje leva duas semanas pode sair em vinte minutos."

TOM DE VOZ (obrigatório): AMIGO CONTANDO UMA HISTÓRIA NO BAR, com o SUSPENSE de documentário nas viradas.
- Fale como gente fala, não como jornal: "pra", "tá", "olha só", "sabe o que é pior?", "aí que vem", "cara". Nada de "conforme", "segundo especialistas", "de acordo com", "ressalta-se", "o estudo aponta".
- Comece no meio da ação, como quem já está contando: "Largaram cinco vacas numa ilha no meio do nada." (e não "Pesquisadores franceses estudaram um rebanho...").
- Frases MUITO curtas (média de 8 palavras). Pode usar frase de uma palavra só ("Duas mil."). Ponto final cria pausa e suspense.
- Nas viradas, mude para o tom de documentário: pausa, frase curta, revelação ("E aí… ninguém voltou pra buscar.").
- Renove a atenção a cada 10–15 segundos com um fato surpreendente da própria história, dito de forma direta.
- HUMANO, NÃO ROTEIRO DE IA: o texto tem que soar como uma pessoa real falando, não como fórmula. PROIBIDO usar estas muletas (e variações delas): "só que tem um detalhe", "mas a parte mais curiosa vem agora", "e aí que vem a parte estranha", "o mais estranho vem agora", "sabe como? olha só", "sabe o que é pior?", "todo dia eu conto uma história dessas", "adivinha o que", "prepare-se", "você não vai acreditar", "isso muda tudo", "e não para por aí", "spoiler", "plot twist", "a resposta vai te surpreender". Transições devem nascer do conteúdo ("E os filhotes? Todos machos.", "Ninguém voltou pra buscar.").
- Varie o jeito de começar e de terminar de um vídeo para o outro; nunca repita a mesma estrutura de frase duas vezes no mesmo roteiro.
- Pode ter reação humana curta e espontânea quando couber ("Pois é.", "Treze mil anos.", "Sério."), no máximo uma por vídeo.
- Nomes de instituição, cientista e revista só se forem essenciais e no fim; o que importa é a história.
- Números grandes por extenso e em contraste ("cinco vacas… duas mil").
- A última frase da história deve se ligar ao gancho do começo (loop).

EXEMPLO DO TOM CERTO (copie o ESTILO, nunca os fatos):
"Largaram cinco vacas numa ilha no meio do nada. Cento e cinquenta anos depois? Duas mil. Sem ninguém cuidar. A ilha fica no Oceano Índico, longe de tudo. Nenhum veterinário, nenhum fazendeiro. Era de esperar que elas ficassem doentes, de tanto cruzar entre parentes. Não ficaram. O DNA mostrou que elas já chegaram preparadas, herança das vacas da Europa. Cinco vacas. Duas mil. Ninguém ajudou. Amanhã tem outra dessas. Segue o Now."
EXEMPLO DO TOM ERRADO (não faça): "A operadora decidiu acabar com a TV via satélite no Brasil. A troca começou a ser feita para o sistema de internet." (frases de jornal, sem conversa, sem suspense)

REGRAS:
- Português do Brasil falado, sem gírias de nicho, palavrão ou opinião política.
- Verdade acima de tudo: use apenas fatos do material. Nunca invente números, nomes, falas ou datas. Gancho chamativo SIM, mentira ou exagero NÃO.
- Reescreva com suas palavras; não copie frases da matéria.
- Escrito para ser falado: frases curtas, ritmo rápido, uma ideia por frase, números por extenso quando ajudar a leitura. Sem emojis, hashtags ou markdown na narração.
- Fale com "você" pelo menos duas vezes.
- Em economia, traduza números e termos técnicos para o impacto no bolso.
- Hashtags: 5 a 8, sem o símbolo #, misturando o assunto específico e o nicho (ex.: tecnologia, inteligenciaartificial, ciencia, curiosidades, economia).`;

function userPrompt(story, articleText, cfg) {
  return `Veículo: ${story.source}
Título: ${story.title}
Resumo do RSS: ${story.description}
Link: ${story.link}

Texto da matéria:
${articleText || "(não foi possível extrair o texto; use só título e resumo)"}

Assunto do perfil para este vídeo: ${story.category}.
${story.category === "ciencia" ? `Este é um vídeo de DIVULGAÇÃO CIENTÍFICA ATEMPORAL: ele precisa continuar fazendo sentido se alguém assistir daqui a meses.
- Não use referências de tempo relativas ("hoje", "ontem", "nesta semana", "recentemente", "acaba de"); se a data importar, diga o ano.
- Foque no conhecimento: explique o fenômeno ou a descoberta, como funciona e por que é curioso ou importante, como um professor empolgado.
- Termine com um fato curioso ou uma reflexão que dê vontade de salvar e compartilhar o vídeo, e só então cite a fonte.
- Na legenda, nada de "hoje"/"nesta semana"; convide a pessoa a salvar o vídeo.` : ""}
Escreva uma narração de ${cfg.targetWords} palavras (30 a 40 segundos falados).`;
}

// Esquemas JSON: o Claude exige additionalProperties:false em todo objeto; o Gemini não aceita esse campo.
function schemaFor(provider, schema) {
  const walk = (s) => {
    if (!s || typeof s !== "object") return s;
    const out = Array.isArray(s) ? s.map(walk) : Object.fromEntries(Object.entries(s).filter(([k]) => k !== "additionalProperties").map(([k, v]) => [k, walk(v)]));
    if (!Array.isArray(s) && s.type === "object" && provider === "claude") out.additionalProperties = false;
    return out;
  };
  return walk(schema);
}

// Chama a IA de preferência e, se falhar (sem créditos, fora do ar...), a outra.
export async function jsonWithFallback({ system, user, schema, cfg, effort }) {
  let last;
  for (const p of providers(cfg)) {
    try {
      return await callModel(p, { system, user, schema, cfg, effort });
    } catch (err) {
      last = err;
      console.warn(`[ia] ${p} falhou (${String(err.message).slice(0, 160)}); tentando a reserva.`);
    }
  }
  throw last || new Error("nenhuma IA configurada");
}

// Ordem dos provedores: script.provider ("claude" ou "gemini") primeiro, o outro de reserva.
function providers(cfg) {
  const order = (cfg.provider || "claude") === "gemini" ? ["gemini", "claude"] : ["claude", "gemini"];
  return order.filter((p) => (p === "claude" ? process.env.ANTHROPIC_API_KEY : process.env.GEMINI_API_KEY));
}

async function callModel(provider, { system, user, schema, cfg, effort }) {
  return provider === "claude" ? claudeJson({ system, user, schema, cfg, effort }) : geminiJson({ system, user, schema, cfg });
}

// Aprendizados semanais (state/aprendizados.md), escritos pela análise de desempenho (skill now-aprender)
import fsLearn from "node:fs";
function learnings() {
  try {
    const t = fsLearn.readFileSync(new URL("../state/aprendizados.md", import.meta.url), "utf8").trim();
    return t ? `\n\nAPRENDIZADOS DO PERFIL (dados reais de desempenho; siga estas orientações):\n${t.slice(0, 4000)}` : "";
  } catch {
    return "";
  }
}

// Com a vinheta ativa, o "segue o Now" fica por conta dela: o roteiro termina no final marcante.
function systemFor(cfg) {
  if (!cfg.vinheta) return SYSTEM;
  return SYSTEM.replace(/\n7\. ÚLTIMA FRASE \(sempre\):[^\n]*/, "\n7. NÃO termine com convite para seguir (\"segue o Now\" e parecidos): o vídeo já fecha com uma vinheta que faz isso. A última frase é o final marcante ou a fonte.")
    .replace(" Amanhã tem outra dessas. Segue o Now.", "");
}

const NO_CTA = `\n\nIMPORTANTE (vale mais do que qualquer orientação acima, inclusive os aprendizados): a narração NÃO pode terminar com convite para seguir ("segue o Now", "siga para não perder", "segue a gente" etc.). O vídeo fecha com uma vinheta que já faz isso. Termine no final marcante ou na fonte.`;

// Rede de segurança: tira do fim da narração frases de "segue/siga..." (a vinheta já pede para seguir).
export function stripFollowCta(text) {
  const parts = text.trim().split(/(?<=[.!?…])\s+/);
  while (parts.length > 1 && /\b(segu[ea]|sig[ao]|seguir|me siga)\b/i.test(parts[parts.length - 1]) && /\b(now|perfil|perder|mais|próxima|amanhã|aqui|gente|canal)\b/i.test(parts[parts.length - 1])) parts.pop();
  return parts.join(" ");
}

export async function writeScript(story, articleText, cfg) {
  for (const p of providers(cfg)) {
    try {
      const s = validate(await callModel(p, { system: systemFor(cfg) + learnings() + (cfg.vinheta ? NO_CTA : ""), user: userPrompt(story, articleText, cfg), schema: SCHEMA, cfg, effort: cfg.claudeEffort || "medium" }));
      console.log(`[roteiro] escrito por ${p}`);
      if (cfg.vinheta) s.narration = stripFollowCta(s.narration);
      return s;
    } catch (err) {
      console.warn(`[roteiro] ${p} falhou (${err.message})`);
    }
  }
  console.warn("[roteiro] nenhuma IA disponível: usando o resumo do RSS como narração.");
  return fallbackScript(story);
}

// ---------- Escolha da notícia ----------
const CHOOSE_SCHEMA = {
  type: "object",
  properties: {
    index: { type: "integer", description: "Número da notícia escolhida" },
    reason: { type: "string", description: "Por que ela tem mais potencial, em uma frase" },
  },
  required: ["index", "reason"],
};

const CHOOSE_SYSTEM = `Você é o editor-chefe do @now.noticias, perfil de Reels sobre tecnologia, IA, ciência, curiosidades e economia do dia a dia.
Escolha UMA notícia da lista para virar o próximo Reel de 35 segundos.

O QUE OS DADOS DO NOSSO PERFIL MOSTRARAM:
- Campeão absoluto (11 mil pessoas, 165 compartilhamentos): "720 mil BMW podem pegar fogo — proibidos de dormir na garagem?". Alerta útil, risco concreto para quem tem algo, número grande, gente mandou para amigos.
- Bons (1 mil+): verdades absurdas e visuais: IA que recriou a imagem que a pessoa via, camarão cujo soco racha vidro, EUA controlando aviões com disquete.
- Fracos (menos de 150): ciência acadêmica sem impacto (física de partículas, estrela distante, placa tectônica), notícia de empresa/resultado financeiro, serviço (fase da Lua), lista de filmes, novidade de app sem drama.

Dê nota mental a cada candidata e escolha a de maior nota:
1. ALERTA ÚTIL: afeta algo que a pessoa tem, usa ou paga (carro, celular, conta, comida, saúde, dinheiro, golpe)? (vale muito)
2. ABSURDO MAS VERDADE: faz dizer "não acredito" e dá para imaginar a cena? (vale muito)
3. COMPARTILHÁVEL: a pessoa mandaria para alguém específico ("manda pra quem tem BMW")? (vale muito)
4. Público amplo brasileiro, sem precisar de conhecimento técnico.
Dê preferência ao assunto marcado como [PREFERIDO], mas escolha outro se ele for claramente mais forte nesses critérios.
DESCARTE: propaganda ou prêmio de empresa, resultado trimestral, serviço do dia (fase da Lua, previsão do tempo, cotação), listas de compras/filmes/ofertas, eventos institucionais, política partidária, crimes e tragédias.`;

export async function chooseStory(candidates, cfg, recentTitles = []) {
  const recent = recentTitles.length ? `\n\nJÁ PUBLICADOS nos últimos dias (NÃO escolha notícia sobre o mesmo assunto, mesmo vinda de outro site ou com outro título):\n${recentTitles.map((t) => `- ${t}`).join("\n")}` : "";
  const list = candidates.map((c, i) => `${i}. ${c.preferred ? "[PREFERIDO] " : ""}[${c.source}] ${c.title}${c.description ? ` — ${c.description.slice(0, 160)}` : ""}`).join("\n");
  for (const p of providers(cfg)) {
    try {
      const r = await callModel(p, { system: CHOOSE_SYSTEM + learnings(), user: `Notícias candidatas:\n${list}${recent}`, schema: CHOOSE_SCHEMA, cfg, effort: "low" });
      const pick = candidates[r.index];
      if (pick) {
        console.log(`[news] ${p} escolheu #${r.index} de ${candidates.length}: ${r.reason}`);
        return pick;
      }
    } catch (err) {
      console.warn(`[news] escolha por ${p} falhou (${err.message})`);
    }
  }
  return candidates[0];
}

async function geminiJson({ system, user, schema, cfg }) {
  const model = cfg.geminiModel || "gemini-2.5-flash";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { temperature: 0.9, responseMimeType: "application/json", responseSchema: schemaFor("gemini", schema) },
    }),
    signal: AbortSignal.timeout(90000),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("");
  if (!text) throw new Error(`Gemini sem resposta (${data.candidates?.[0]?.finishReason || data.promptFeedback?.blockReason})`);
  return JSON.parse(text);
}

export async function claudeJson({ system, user, schema, cfg, effort = "medium" }) {
  const client = new Anthropic();
  const stream = client.beta.messages.stream({
    model: cfg.claudeModel || "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort, format: { type: "json_schema", schema: schemaFor("claude", schema) } },
    system,
    messages: [{ role: "user", content: user }],
  });
  const response = await stream.finalMessage();
  if (response.stop_reason === "refusal") throw new Error("o modelo recusou esta notícia");
  const text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  if (!text) throw new Error(`resposta sem texto (stop_reason=${response.stop_reason})`);
  return JSON.parse(text);
}


function validate(s) {
  for (const k of ["headline", "narration", "caption"])
    if (typeof s[k] !== "string" || !s[k].trim()) throw new Error(`campo ${k} vazio`);
  if (!Array.isArray(s.hashtags)) s.hashtags = [];
  if (!Array.isArray(s.imageQueries)) s.imageQueries = [];
  if (!Array.isArray(s.videoQueries)) s.videoQueries = [];
  s.caption = formatCaption(s.caption);
  return s;
}

// Garante a legenda em blocos (o modelo às vezes devolve tudo grudado: "universo?Salve este vídeo")
export function formatCaption(text) {
  let t = text.replace(/\r/g, "").trim();
  t = t.replace(/(?<!\d)([.!?…])(?=[A-ZÀ-Ý0-9])|([.!?…])(?=[A-ZÀ-Ý])/g, (m, a, b) => `${a || b} `); // espaço que faltou depois da pontuação (sem quebrar 621.14 ou 1.000)
  t = t.replace(/(\p{Extended_Pictographic}\uFE0F?)(?=[A-Za-zÀ-ÿ0-9])/gu, "$1\n\n"); // emoji do gancho seguido de texto
  t = t.replace(/\s*(Fonte:)/, "\n\n$1");
  // blocos: gancho | resumo (até 2 frases) | pergunta | chamada para salvar | fonte
  const blocks = t.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length < 4) {
    const out = [];
    for (const b of blocks) {
      if (/^Fonte:/.test(b) || out.length === 0) {
        out.push(b);
        continue;
      }
      const sentences = b.split(/(?<=[.!?…])\s+/).filter(Boolean);
      const lead = [];
      while (sentences.length && lead.length < 2 && !/\?$/.test(sentences[0])) lead.push(sentences.shift());
      if (lead.length) out.push(lead.join(" "));
      out.push(...sentences);
    }
    t = out.join("\n\n");
  }
  return t.replace(/\n{3,}/g, "\n\n").trim();
}

function fallbackScript(story) {
  const desc = story.description || "";
  return {
    headline: story.title.slice(0, 90),
    narration: `${story.title}. ${desc} As informações são do ${story.source}.`,
    caption: `${story.title}\n\n${desc.slice(0, 300)}\n\nFonte: ${story.source}`,
    hashtags: ["noticias", "tecnologia", "ciencia", "economia", "curiosidades"],
    imageQueries: [],
    videoQueries: [],
  };
}
