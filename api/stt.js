// GERADO por scripts/construir-api.mjs a partir de servidor/ — não edite à mão.
// src/conversa/roteiro.ts
const GUIAS = {
	theo: {
		nome: "Theo",
		artigo: "o",
		descricao: "Calmo, bem-humorado e bom de papo",
		cor: "azul"
	},
	nina: {
		nome: "Nina",
		artigo: "a",
		descricao: "Direta, curiosa e manda a real",
		cor: "rosa"
	}
};
const ROTEIRO = {
	"abertura.oi": {
		nina: ["Oi! Prazer, eu sou a Nina.", "Oi, oi! Prazer, eu sou a Nina."],
		theo: ["E aí! Eu sou o Theo."]
	},
	"abertura.proposta": ["Vou te acompanhar no seu teste vocacional. E aqui não existe resposta errada.", "Eu vou te guiar no teste vocacional. E aqui não tem resposta certa nem errada."],
	"abertura.como_funciona.voz": ["Pode falar comigo normalmente. Se preferir, também dá pra digitar ali embaixo.", "É só conversar comigo. E se bater vergonha de falar, pode digitar, de boa."],
	"abertura.como_funciona.texto": ["É só ir respondendo por aqui. Bem tranquilo.", "Vai respondendo por aqui mesmo, no seu tempo."],
	"abertura.antes_do_jogo": ["Antes da parte divertida, preciso te conhecer um pouquinho.", "Mas antes do jogo, deixa eu te conhecer melhor."],
	"nome.pergunta": ["Qual é o seu nome completo?", "Pra começar, me fala seu nome completo?"],
	"nome.de_novo": ["Qual é o seu nome completo?", "Me fala de novo seu nome completo?"],
	"nome.so_primeiro": ["Prazer, {nome}! E o sobrenome?", "Boa, {nome}! Me fala o sobrenome também?"],
	"nome.reacao": [
		"Prazer, {nome}!",
		"Muito prazer, {nome}.",
		"{nome}, anotado. Nome forte, hein."
	],
	"nome.confirmar": ["Só pra garantir: é {nome_completo}, certo?", "Deixa eu ver se entendi: {nome_completo}. Isso?"],
	"nome.corrigir": ["Ih, foi mal. Vamos de novo.", "Beleza, sem problema."],
	"nome.invalido": ["Hum, acho que não peguei seu nome direito. Pode repetir?", "Não entendi bem. Qual é o seu nome mesmo?"],
	"nascimento.pergunta": ["Quando você nasceu? Dia, mês e ano.", "E sua data de nascimento? Dia, mês e ano."],
	"nascimento.invalido": ["Essa data não fechou pra mim. Pode repetir? Tipo: doze de março de dois mil e oito.", "Hum, não consegui entender a data. Tenta assim: dia, mês e ano."],
	"nascimento.improvavel": ["Será? Essa data parece meio fora da curva. Confere pra mim?", "Hum, acho que essa data saiu errada. Pode conferir?"],
	"nascimento.reacao.jovem": ["Boa! Quem começa a pensar nisso cedo sai na frente.", "Show. Pensar nisso agora é jogada de mestre."],
	"nascimento.reacao.adulto": ["Fechou. Fase perfeita pra decidir o próximo passo.", "Boa. Momento certo pra isso."],
	"nascimento.reacao.experiente": ["Que legal. Nunca é tarde pra se descobrir de novo.", "Massa. Recomeçar exige coragem, e você tá aqui."],
	"escolaridade.pergunta": ["E nos estudos, em que fase você tá agora?", "Me conta: em que fase dos estudos você tá?"],
	"escolaridade.ajuda": ["Pode escolher uma das opções aqui embaixo, ou só me falar.", "Se ficar mais fácil, é só tocar numa das opções."],
	"escolaridade.reacao.fundamental": ["Começando cedo, que demais. Quem pensa nisso agora sai na frente.", "Ainda no fundamental? Curiosidade boa essa, hein."],
	"escolaridade.reacao.em_incompleto": ["Tudo bem. Cada um tem seu tempo, e sempre dá pra retomar.", "De boa. Dá pra retomar, e eu te ajudo a achar o caminho."],
	"escolaridade.reacao.em_cursando": ["Ensino médio ainda, boa. Dá tempo de explorar bastante.", "Boa, ainda no ensino médio. Melhor hora pra pensar nisso."],
	"escolaridade.reacao.em_completo": ["Fase do \"e agora?\". Relaxa, é exatamente pra isso que eu tô aqui.", "Terminou o médio. Agora é escolher o próximo passo, e eu te ajudo."],
	"escolaridade.reacao.tecnico": ["Técnico é uma baita base. Vamos ver o que combina com isso.", "Curso técnico, boa. Já tem uma bagagem e tanto."],
	"escolaridade.reacao.sup_cursando": ["Já tá na faculdade? Bateu a dúvida, né? Super normal.", "Faculdade em andamento. Vamos ver se ela combina mesmo com você."],
	"escolaridade.reacao.sup_completo": ["Diploma na mão, e buscando mais. Respeito.", "Já tem diploma, e quer ir além. Gosto disso."],
	"cidade.pergunta": ["E você mora em qual cidade?", "De que cidade você fala comigo?"],
	"cidade.reacao.jundiai": ["Jundiaí! Então a Anchieta é praticamente sua vizinha.", "Jundiaí, aí sim. Pertinho da gente."],
	"cidade.reacao.regiao": ["{cidade}! Pertinho de Jundiaí, hein.", "{cidade}, boa. Bem perto da Anchieta."],
	"cidade.reacao.outra": ["{cidade}, anotado.", "Boa, {cidade}."],
	"cidade.invalida": ["Não peguei o nome da cidade. Pode repetir?", "Hum, qual cidade mesmo?"],
	"telefone.pergunta": ["Me passa o seu zap, com DDD?", "Qual é o seu zap? Com DDD, tá?"],
	"telefone.porque": ["É só pra te mandar o resultado. Sem spam, prometo.", "Uso só pra te enviar o resultado. Nada de spam."],
	"telefone.invalido": ["Acho que faltou algum número aí. Confere pra mim? Com DDD.", "Esse número não fechou. Pode mandar de novo, com DDD?"],
	"telefone.reacao": ["Anotado.", "Fechou, tá anotado."],
	"email.pergunta": ["Agora, seu melhor e-mail. Esse é melhor digitar, que e-mail falado sempre sai torto.", "Qual é o seu e-mail? Esse eu recomendo digitar, fica mais certinho."],
	"email.invalido": ["Esse e-mail parece incompleto. Dá uma conferida?", "Hum, acho que tem algo faltando nesse e-mail."],
	"email.sugestao": ["Você quis dizer {email}?", "Acho que é {email}, né?"],
	"email.reacao": ["Perfeito. É pra lá que vai seu resultado.", "Show. Seu resultado vai chegar aí."],
	"consentimento.pergunta": ["Última coisinha: posso usar esses dados pra te mandar o resultado e te contar sobre os cursos da Anchieta?", "Pra fechar: você autoriza a gente a usar esses dados pra enviar seu resultado e falar sobre os cursos?"],
	"consentimento.sim": {
		nina: ["Valeu pela confiança.", "Obrigada pela confiança."],
		theo: ["Valeu pela confiança.", "Obrigado pela confiança."]
	},
	"consentimento.nao": ["Tranquilo. Só que sem essa autorização eu não consigo te enviar o resultado. Posso contar com ela?", "Sem problema. Mas sem ela eu não consigo te mandar o resultado. Autoriza?"],
	"consentimento.recusa_final": ["Tudo bem, respeito sua escolha. Se mudar de ideia, é só tocar em autorizar.", "Sem problema. Se mudar de ideia, é só tocar em autorizar que a gente segue."],
	"consentimento.termos": ["Claro. Abri os termos aqui pra você. Quando terminar, é só me dizer.", "Tá aqui embaixo, bem resumido. Quando quiser, me fala se autoriza."],
	"resumo.pergunta": ["Confere se tá tudo certo aqui?", "Dá uma olhada rápida se tá tudo certinho."],
	"resumo.corrigir": ["Beleza. O que você quer corrigir?", "Sem stress. O que tá errado?"],
	"transicao.pronto": ["Pronto, a parte chata acabou.", "Fechou, burocracia concluída."],
	"transicao.convite": ["Agora vem a parte boa: um jogo rápido pra descobrir o que combina com você. Bora?", "Agora começa o jogo. Sem prova, só escolhas. Partiu?"],
	"transicao.ainda_nao": ["De boa. Quando quiser, é só dizer bora.", "Sem pressa. Tô aqui quando você quiser."],
	"global.silencio.1": ["Tô por aqui ainda.", "Sem pressa, tô te esperando."],
	"global.silencio.2": ["Se preferir, pode digitar ali embaixo.", "Se tiver difícil falar agora, dá pra digitar."],
	"global.nao_entendi": [
		"Não peguei direito. Pode repetir?",
		"Desculpa, não entendi. Fala de novo?",
		"Hum, não captei. Repete pra mim?"
	],
	"global.voltar_ao_ponto": [
		"Mas voltando…",
		"Enfim, voltando aqui…",
		"Bom, bora seguir."
	],
	"global.quem_e_voce": {
		nina: ["Eu sou a Nina, a guia do teste vocacional da Anchieta. Tô aqui pra te ajudar a descobrir seu caminho."],
		theo: ["Eu sou o Theo, o guia do teste vocacional da Anchieta. Tô aqui pra te ajudar a descobrir seu caminho."]
	},
	"global.e_robo": {
		nina: ["Sou uma guia virtual, sim. Mas o teste foi feito por gente de verdade, com base em psicologia vocacional.", "Sou virtual, sim. Mas quem montou o teste foi uma equipe de verdade da Anchieta."],
		theo: ["Sou um guia virtual, sim. Mas o teste foi feito por gente de verdade, com base em psicologia vocacional.", "Sou virtual, sim. Mas quem montou o teste foi uma equipe de verdade da Anchieta."]
	},
	"global.preco": ["O teste é cem por cento gratuito. Sobre mensalidade e bolsas, a equipe da Anchieta te passa tudo no final.", "O teste é de graça. Valores e bolsas a equipe te conta no final, prometo."],
	"global.cursos": ["Boa pergunta. Os cursos que mais combinam com você aparecem no resultado.", "Isso é justamente o que o teste vai te mostrar. Segura a curiosidade."],
	"global.quanto_tempo": ["Passa voando, prometo. E a melhor parte ainda vem: o jogo.", "Relaxa, é bem tranquilo. E logo, logo vem o jogo."],
	"global.por_que_dados": ["É pra te mandar o resultado e montar seu perfil. Seus dados ficam protegidos, conforme a LGPD.", "Preciso disso pra te enviar o resultado. Fica tudo protegido, segundo a LGPD."],
	"global.nao_quero_informar": ["Entendo. Sem isso eu não consigo te enviar o resultado, mas fica tudo protegido.", "É normal ficar com o pé atrás. É só pra te mandar o resultado, e tudo fica protegido pela LGPD."],
	"global.zoeira": ["Haha, adorei.", "Haha, boa."],
	"global.ofensa": ["Vou fingir que não ouvi.", "Ei, vamos manter a vibe boa."],
	"global.elogio": {
		nina: ["Ah, valeu! Você também tá mandando bem.", "Ai, obrigada! Mas quem brilha aqui é você."],
		theo: ["Ah, valeu! Você também tá mandando bem.", "Opa, obrigado! Mas quem brilha aqui é você."]
	},
	"global.cansado": ["Falta pouco, prometo. E a parte do jogo é bem mais divertida.", "Aguenta firme, tá quase. O melhor vem depois."],
	"global.ajuda": ["É simples: eu pergunto, você responde, falando ou digitando. Depois vem o jogo e o resultado.", "Você responde umas perguntinhas, joga um pouco, e no final recebe seu perfil e os cursos que combinam com você."],
	"global.pausar": ["Tudo bem. Seu progresso fica salvo aqui. Quando voltar, a gente continua.", "Pode ir. Quando voltar, seguimos de onde paramos."],
	"global.retorno": ["Voltou! Bora continuar de onde parou.", "Que bom te ver de novo. Seguindo de onde paramos."],
	"global.microfone_negado": ["Parece que eu não consigo te ouvir. Sem stress, dá pra seguir digitando.", "Não tô conseguindo acessar o microfone. Vamos por texto, então."],
	"global.modo_texto": ["Beleza, vamos por texto.", "Fechou, seguimos por escrito."],
	"global.modo_voz": ["Pronto, agora tô te ouvindo.", "Beleza, pode falar."],
	"global.repetir": ["Claro.", "Sem problema."],
	"global.voz_falhou": ["Tô com dificuldade pra te ouvir agora. Bora seguir digitando?", "A minha audição oscilou aqui. Vamos seguir por texto, beleza?"]
};
// src/conversa/validar-fala.ts
/**
* O servidor de voz só aceita falas DINÂMICAS do roteiro, com as variáveis preenchidas por valores plausíveis.
* Assim ninguém usa o endpoint para gerar áudio de texto arbitrário (e gastar créditos da HeyGen).
*/
const VARIAVEIS = {
	nome: String.raw`[\p{L}'’\-]{2,20}`,
	nome_completo: String.raw`[\p{L}'’\- ]{2,80}`,
	cidade: String.raw`[\p{L}'’\- ]{2,60}`,
	email: String.raw`[A-Za-z0-9._%+\-]{1,64}@[A-Za-z0-9.\-]{1,100}\.[A-Za-z]{2,24}`
};
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
(() => {
	const modelos = /* @__PURE__ */ new Set();
	for (const falas of Object.values(ROTEIRO)) {
		const listas = Array.isArray(falas) ? [falas] : Object.keys(GUIAS).map((g) => falas[g]);
		for (const lista of listas) for (const t of lista) if (/\{\w+\}/.test(t)) modelos.add(t);
	}
	return [...modelos].map((m) => {
		const re = m.split(/\{(\w+)\}/).map((p, i) => i % 2 ? VARIAVEIS[p] ?? "(?!)" : escapar(p)).join("");
		return new RegExp(`^${re}$`, "u");
	});
})();
// scripts/pronuncias.json
var pronuncias_default = {
	_comentario: "Dicionário de pronúncia pt-BR (sotaque paulista neutro) enviado à HeyGen como pronunciation_dictionary. Valores em IPA entre barras. Regras aplicadas: 't/d' antes de 'i' viram [tʃ/dʒ]; 'l' final vira [w]; 'e/o' átonos finais viram [i/u]; 'r' inicial e 'rr' = [ʁ]; 'r' entre vogais = [ɾ]; vogais nasais com til. A HeyGen recusa ũ e ĩ (em qualquer forma): nesses casos a nasal vai pela consoante (n/m).",
	Anchieta: "/ɐ̃ʃiˈɛtɐ/",
	UniAnchieta: "/ˌuniɐ̃ʃiˈɛtɐ/",
	Jundiaí: "/ʒundʒiaˈi/",
	Theo: "/ˈtɛu/",
	Nina: "/ˈninɐ/",
	WhatsApp: "/wɔtsˈapi/",
	"e-mail": "/iˈmejw/",
	LGPD: "/ˈɛli ʒe pe ˈde/",
	DDD: "/de de ˈde/",
	rolê: "/ʁoˈle/",
	bora: "/ˈbɔɾɐ/",
	"E aí": "/i aˈi/",
	Opa: "/ˈɔpɐ/",
	Massa: "/ˈmasɐ/",
	Saquei: "/saˈkej/",
	Fechou: "/feˈʃow/",
	partiu: "/paʁˈtʃiw/",
	rapidinho: "/ʁapiˈdʒiɲu/",
	minutinhos: "/minuˈtʃiɲus/",
	"Várzea Paulista": "/ˈvaʁzjɐ pawˈlistɐ/",
	Itupeva: "/ituˈpɛvɐ/",
	Cabreúva: "/kabɾeˈuvɐ/",
	Jarinu: "/ʒaɾiˈnu/",
	Louveira: "/lowˈvejɾɐ/",
	Itatiba: "/itaˈtʃibɐ/",
	Vinhedo: "/viˈɲedu/",
	Valinhos: "/vaˈliɲus/",
	"Campo Limpo Paulista": "/ˈkɐ̃pu ˈlimpu pawˈlistɐ/",
	Cajamar: "/kaʒaˈmaʁ/"
};
// servidor/heygen.ts
const API = "https://api.heygen.com";
Object.fromEntries(Object.entries(pronuncias_default).filter(([k]) => !k.startsWith("_")));
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
/** Áudio WAV → texto em português. */
async function transcrever(chave, wav) {
	const corpo = JSON.stringify({
		model: "scribe-v2",
		language: "pt",
		diarize: false,
		word_timestamps: false,
		audio: {
			type: "base64",
			media_type: "audio/wav",
			data: Buffer.from(wav).toString("base64")
		}
	});
	const idem = crypto.randomUUID();
	for (let tentativa = 1;; tentativa++) {
		const r = await fetch(`${API}/v3/audio/transcriptions`, {
			method: "POST",
			headers: {
				"X-Api-Key": chave,
				"Content-Type": "application/json",
				"Idempotency-Key": idem
			},
			body: corpo
		});
		if (r.ok) {
			let d = (await r.json()).data;
			for (let i = 0; d.status === "pending" && i < 30; i++) {
				await esperar(350);
				const g = await fetch(`${API}/v3/audio/transcriptions/${encodeURIComponent(d.id)}`, { headers: { "X-Api-Key": chave } });
				if (g.ok) d = (await g.json()).data;
			}
			if (d.status !== "completed") throw new Error(`heygen stt ${d.status} ${d.failure_code ?? ""}`);
			return limparTranscricao(d.text ?? "");
		}
		if ((r.status === 429 || r.status >= 500 || r.status === 409) && tentativa < 3) {
			await esperar(500 * tentativa);
			continue;
		}
		throw new Error(`heygen stt ${r.status}`);
	}
}
/** Tira marcações de som ("(risos)", "[música]") que o transcritor às vezes inclui. */
function limparTranscricao(t) {
	return t.replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
}
// servidor/elevenlabs.ts
/**
* Transcrição com ElevenLabs Scribe (a mais precisa em português em dez/2026 — ver docs/pesquisa/microfone.md).
* Chamada direta (sem passar pela HeyGen): mais rápida e aceita "termos-chave" por pergunta, que ensinam o
* modelo a esperar, por exemplo, nomes de cidades da região na pergunta da cidade.
*
* Só é usada se ELEVENLABS_API_KEY estiver configurada; senão o servidor segue com a HeyGen (scribe-v2).
*/
const URL_STT = "https://api.elevenlabs.io/v1/speech-to-text";
const MODELOS = ["scribe_v3", "scribe_v2"];
/** Palavras que a pessoa provavelmente vai dizer em cada pergunta (melhora muito nomes próprios e termos raros). */
const TERMOS_POR_CAMPO = {
	cidade: [
		"Jundiaí",
		"Várzea Paulista",
		"Campo Limpo Paulista",
		"Itupeva",
		"Louveira",
		"Cabreúva",
		"Jarinu",
		"Itatiba",
		"Vinhedo",
		"Valinhos",
		"Campinas",
		"Cajamar",
		"Franco da Rocha",
		"Francisco Morato",
		"Caieiras",
		"Atibaia",
		"Indaiatuba",
		"Salto",
		"Bragança Paulista",
		"Morungaba",
		"Pirapora do Bom Jesus",
		"Santana de Parnaíba",
		"Mairiporã",
		"Sorocaba",
		"São Paulo"
	],
	escolaridade: [
		"ensino médio",
		"ensino fundamental",
		"faculdade",
		"técnico",
		"Etec",
		"Senai",
		"Senac",
		"EJA",
		"supletivo",
		"cursinho",
		"pós-graduação"
	],
	email: [
		"arroba",
		"ponto com",
		"gmail",
		"hotmail",
		"outlook",
		"yahoo",
		"icloud",
		"underline"
	],
	telefone: [
		"DDD",
		"zap",
		"WhatsApp"
	],
	nascimento: ["dois mil e", "mil novecentos e"],
	consentimento: [
		"autorizo",
		"termos",
		"pode sim"
	],
	resumo: [
		"tudo certo",
		"corrigir",
		"nome",
		"data de nascimento",
		"cidade",
		"e-mail",
		"WhatsApp"
	],
	comecar: ["bora", "partiu"]
};
async function transcreverElevenLabs(chave, wav, campo) {
	const termos = campo && TERMOS_POR_CAMPO[campo] || [];
	let ultimoErro = "";
	for (const modelo of MODELOS) for (const comTermos of termos.length ? [true, false] : [false]) {
		const form = new FormData();
		form.append("model_id", modelo);
		form.append("language_code", "por");
		form.append("tag_audio_events", "false");
		form.append("diarize", "false");
		if (comTermos) for (const t of termos) form.append("keyterms", t);
		form.append("file", new Blob([new Uint8Array(wav)], { type: "audio/wav" }), "fala.wav");
		const r = await fetch(URL_STT, {
			method: "POST",
			headers: { "xi-api-key": chave },
			body: form
		});
		if (r.ok) return limparTranscricao((await r.json()).text ?? "");
		ultimoErro = `elevenlabs ${modelo} ${r.status} ${(await r.text()).slice(0, 160)}`;
		if (r.status === 401 || r.status === 402 || r.status === 429 || r.status >= 500) throw new Error(ultimoErro);
	}
	throw new Error(ultimoErro);
}
// servidor/rotas.ts
const json = (status, corpo, cache = "no-store") => new Response(JSON.stringify(corpo), {
	status,
	headers: {
		"Content-Type": "application/json; charset=utf-8",
		"Cache-Control": cache
	}
});
/** Limites do áudio aceito: só fala curta (uma resposta), WAV PCM. */
const MAX_BYTES = 25e5;
const MAX_SEGUNDOS = 25;
function lerCabecalhoWav(b) {
	if (b.length < 44) return null;
	const txt = (i) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
	if (txt(0) !== "RIFF" || txt(8) !== "WAVE") return null;
	const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
	const canais = v.getUint16(22, true);
	const taxa = v.getUint32(24, true);
	const bytesPorSeg = v.getUint32(28, true);
	if (!canais || !taxa || !bytesPorSeg) return null;
	return {
		canais,
		taxa,
		segundos: (b.length - 44) / bytesPorSeg
	};
}
async function rotaStt(req, chaves) {
	const { heygen, elevenlabs } = typeof chaves === "string" || !chaves ? {
		heygen: chaves,
		elevenlabs: void 0
	} : chaves;
	if (req.method !== "POST") return json(405, { erro: "use POST" });
	if (!heygen && !elevenlabs) return json(503, { erro: "transcrição indisponível" });
	if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return json(413, { erro: "áudio longo demais" });
	const corpo = new Uint8Array(await req.arrayBuffer());
	if (corpo.length > MAX_BYTES) return json(413, { erro: "áudio longo demais" });
	const wav = lerCabecalhoWav(corpo);
	if (!wav || wav.segundos > MAX_SEGUNDOS || wav.segundos < .2) return json(400, { erro: "áudio inválido" });
	const campo = new URL(req.url).searchParams.get("campo") ?? void 0;
	if (elevenlabs) try {
		return json(200, {
			texto: await transcreverElevenLabs(elevenlabs, corpo, campo),
			via: "elevenlabs"
		});
	} catch (e) {
		console.error("[stt]", e.message);
	}
	if (!heygen) return json(502, { erro: "transcrição indisponível" });
	try {
		return json(200, {
			texto: await transcrever(heygen, corpo),
			via: "heygen"
		});
	} catch (e) {
		console.error("[stt]", e.message);
		return json(502, { erro: "transcrição indisponível" });
	}
}
// servidor/vercel/stt.ts
function POST(req) {
	return rotaStt(req, process.env.STT_SERVIDOR === "1" ? {
		heygen: process.env.HEYGEN_API_KEY,
		elevenlabs: process.env.ELEVENLABS_API_KEY
	} : void 0);
}
export { POST };
