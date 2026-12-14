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
const MODELOS = (() => {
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
function validarFalaDinamica(texto) {
	return typeof texto === "string" && texto.length > 0 && texto.length <= 220 && MODELOS.some((r) => r.test(texto));
}
// src/conversa/fala.ts
/**
* Texto FALADO × texto ESCRITO.
* A legenda mostra a grafia correta ("Anchieta", "WhatsApp"); a voz recebe a grafia que a faz
* pronunciar como um brasileiro fala. Só a geração de áudio usa isto.
*
* Por que não só o dicionário de pronúncia (IPA)? Com as vozes "instant" da HeyGen ele não surtiu
* efeito em todos os casos (ex.: "Anchieta" continuou saindo "Antchiéta"). A grafia fonética resolve.
*/
const GRAFIA_FALADA = [
	[/\bAnchieta\b/g, "Anxieta"],
	[/\bWhatsApp\b/g, "zap"],
	[/\bDDD\b/g, "dê dê dê"],
	[/\bE aí(?!\p{L})/gu, "Eaí"]
];
/** E-mail lido como a gente fala: "ana.souza@gmail.com" → "ana ponto souza arroba gmail ponto com". */
function emailFalado(email) {
	return email.replace(/@/g, " arroba ").replace(/\./g, " ponto ").replace(/_/g, " underline ").replace(/-/g, " traço ").replace(/\s+/g, " ").trim();
}
function paraFala(texto) {
	const comEmail = texto.replace(/[\w.%+-]+@[\w-]+(\.[\w-]+)+/g, emailFalado);
	return GRAFIA_FALADA.reduce((t, [re, troca]) => t.replace(re, troca), comEmail);
}
// scripts/vozes.json
var vozes_default = {
	nina: {
		"voice_id": "2add4ffcf857457a85811091d4825b1c",
		"nome_heygen": "Feminina ofc",
		"seed": 2026,
		"speed": 1
	},
	theo: {
		"voice_id": "37510f86980945878e5b5e2c254cc5f2",
		"nome_heygen": "MASCULINO MP3 OFC",
		"seed": 2026,
		"speed": 1
	},
	lia: {
		"voice_id": "XSfoMn2r6ypKgHOvu4Gs",
		"nome_heygen": "Warm Brazilian Sophie",
		"seed": 2026,
		"speed": 1
	},
	caio: {
		"voice_id": "76871e46d378492da991201842cbe8b2",
		"nome_heygen": "Lucas - Bright & Energetic",
		"seed": 2026,
		"speed": 1
	},
	victor: {
		"voice_id": "193e4059e3024727ae0973572c440d33",
		"nome_heygen": "Rafael",
		"seed": 2026,
		"speed": 1
	},
	cida: {
		"voice_id": "8514c9f3863c454d80cb32d1488d4e63",
		"nome_heygen": "Lourdes - Warm & Kind",
		"seed": 2026,
		"speed": 1
	}
};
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
/**
* Chamadas à HeyGen feitas SÓ no servidor (a chave nunca vai para o navegador).
* - falar(): voz dinâmica (frases com o nome, a cidade…) com a mesma voz do roteiro gravado.
* - transcrever(): fala da pessoa → texto (scribe-v2), para iPhone/Safari/Firefox, onde o
*   reconhecimento do navegador não é confiável (ver docs/pesquisa/microfone.md).
*/
const API = "https://api.heygen.com";
const PRONUNCIAS = Object.fromEntries(Object.entries(pronuncias_default).filter(([k]) => !k.startsWith("_")));
const ehGuia = (g) => typeof g === "string" && Object.hasOwn(vozes_default, g);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
/** Texto → mp3 (base64) + instante de cada letra, para a legenda acompanhar a voz. */
async function falar(chave, guia, texto) {
	const voz = vozes_default[guia];
	const falado = paraFala(texto);
	const corpo = {
		model: "heygen-voice-1-turbo",
		voice_id: voz.voice_id,
		text: falado,
		language: "pt",
		seed: voz.seed,
		speed: voz.speed,
		pronunciation_dictionary: PRONUNCIAS,
		output_format: {
			encoding: "mp3",
			sample_rate_hertz: 44100,
			bitrate_bps: 64e3
		},
		with_timestamps: true
	};
	for (let tentativa = 1;; tentativa++) {
		const r = await fetch(`${API}/v3/models/audio/tts`, {
			method: "POST",
			headers: {
				"X-Api-Key": chave,
				"Content-Type": "application/json"
			},
			body: JSON.stringify(corpo)
		});
		if (r.ok) {
			const d = (await r.json()).data;
			const mp3 = Buffer.from(await (await fetch(d.audio_url)).arrayBuffer());
			const letras = (d.original_characters ?? []).map((c) => Math.round(c.start_time * 1e3));
			return {
				audio: mp3.toString("base64"),
				duracao: Math.round(d.duration * 1e3),
				letras: letras.length === falado.length ? letras : void 0
			};
		}
		if (r.status >= 500 && corpo.with_timestamps) {
			delete corpo.with_timestamps;
			continue;
		}
		if ((r.status === 429 || r.status >= 500) && tentativa < 3) {
			await esperar(700 * tentativa);
			continue;
		}
		throw new Error(`heygen tts ${r.status}`);
	}
}
// servidor/rotas.ts
/**
* Rotas da API no formato padrão da Web (Request → Response): rodam iguais no Vite (dev/preview)
* e nas funções da Vercel (produção). Ver servidor/README.md.
*
*   GET  /api/tts?g=theo&t=Prazer%2C%20Lucas!   → { audio (mp3 base64), duracao, letras }
*        Só aceita falas DINÂMICAS do roteiro (validarFalaDinamica). Resposta imutável: o CDN guarda.
*   POST /api/stt   (corpo: audio/wav, mono)     → { texto }
*/
const json = (status, corpo, cache = "no-store") => new Response(JSON.stringify(corpo), {
	status,
	headers: {
		"Content-Type": "application/json; charset=utf-8",
		"Cache-Control": cache
	}
});
async function rotaTts(req, chave, cache) {
	if (req.method !== "GET") return json(405, { erro: "use GET" });
	const url = new URL(req.url);
	const guia = url.searchParams.get("g");
	const texto = url.searchParams.get("t") ?? "";
	if (!ehGuia(guia) || !validarFalaDinamica(texto)) return json(400, { erro: "fala não permitida" });
	if (!chave) return json(503, { erro: "voz indisponível" });
	const id = `${guia}:${texto}`;
	try {
		const salvo = await cache?.ler(id);
		const fala = salvo ?? await falar(chave, guia, texto);
		if (!salvo) await cache?.gravar(id, fala);
		return json(200, fala, "public, max-age=31536000, s-maxage=31536000, immutable");
	} catch (e) {
		console.error("[tts]", e.message);
		return json(502, { erro: "voz indisponível" });
	}
}
// servidor/vercel/tts.ts
function GET(req) {
	return rotaTts(req, process.env.FALA_DINAMICA === "1" ? process.env.HEYGEN_API_KEY : void 0);
}
export { GET };
