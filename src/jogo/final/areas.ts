/**
 * Como cada área aparece no fim: nome, cor do cartão (Wrapped e resultado) e a roupa do personagem.
 * As cores são vivas como num Wrapped, mas cada uma tem a tinta de texto que dá contraste.
 */
import type { Area } from '../teste/decisoes'

/** Os personagens (o mesmo tipo de EscolhaPersonagem, aqui sem puxar o CSS da seleção para os testes). */
export type PersonagemId = 'caio' | 'lia' | 'victor'

export type VisualDaArea = {
  nome: string
  /** "Lia, versão Saúde" */
  versao: string
  /** O que a roupa é, para o texto alternativo. */
  roupa: string
  cor: string
  tinta: string
  /** Cor de apoio (formas e detalhes). */
  apoio: string
  /** Uma atividade real para experimentar a área antes de decidir. */
  experimente: string
}

export const AREA_VISUAL: Record<Area, VisualDaArea> = {
  saude: { nome: 'Saúde', versao: 'versão Saúde', roupa: 'jaleco branco sobre pijama cirúrgico azul e estetoscópio', cor: '#14b38a', tinta: '#04261d', apoio: '#d6fff1', experimente: 'Faça um curso gratuito de primeiros socorros ou passe uma manhã acompanhando um profissional de saúde.' },
  tecnologia: { nome: 'Tecnologia', versao: 'versão Tecnologia', roupa: 'jaqueta marinho com detalhes azuis e notebook', cor: '#1249da', tinta: '#ffffff', apoio: '#8fb0ff', experimente: 'Faça um curso gratuito de lógica de programação e tente criar um app simples num fim de semana.' },
  engenharias: { nome: 'Engenharias e arquitetura', versao: 'versão Engenharia', roupa: 'colete refletivo, capacete na mão e planta enrolada', cor: '#f29f05', tinta: '#2a1700', apoio: '#ffe2a6', experimente: 'Monte um projeto com kit de eletrônica ou visite uma obra ou fábrica com alguém da área.' },
  negocios: { nome: 'Negócios e gestão', versao: 'versão Negócios', roupa: 'blazer marinho sobre camiseta branca e tablet', cor: '#0b1f4d', tinta: '#ffffff', apoio: '#f2c14e', experimente: 'Organize as contas de um evento da escola ou ajude num pequeno negócio da família por uma semana.' },
  direito: { nome: 'Direito', versao: 'versão Direito', roupa: 'terno escuro, camisa clara e pasta de couro', cor: '#8c1c2c', tinta: '#ffffff', apoio: '#ffc9cf', experimente: 'Assista a uma audiência pública no fórum ou participe de um júri simulado na escola.' },
  comunicacao: { nome: 'Comunicação e design', versao: 'versão Criativa', roupa: 'jaqueta criativa em camadas e câmera fotográfica', cor: '#ff5a36', tinta: '#2b0700', apoio: '#ffd7cc', experimente: 'Crie uma série de posts ou um vídeo curto sobre algo do seu bairro e mostre pra alguém.' },
  educacao: { nome: 'Educação', versao: 'versão Professor', roupa: 'cardigã, ecobag e uma pilha de livros', cor: '#ffd23f', tinta: '#2b2100', apoio: '#fff3c4', experimente: 'Dê uma aula de reforço pra alguém mais novo ou seja monitor numa matéria que você domina.' },
  humanas: { nome: 'Humanas', versao: 'versão Humanas', roupa: 'sobrecamisa em tons terrosos, caderno e livro', cor: '#7b4fe0', tinta: '#ffffff', apoio: '#ddd0ff', experimente: 'Faça trabalho voluntário num projeto social do bairro e converse com quem atende as pessoas.' },
}

/** Lia é a professora na versão Educação. */
export function versao(area: Area, personagem: PersonagemId) {
  if (area === 'educacao' && personagem === 'lia') return 'versão Professora'
  return AREA_VISUAL[area].versao
}

/** Recorte com fundo transparente do personagem com a roupa da área (gerado pelo Codex). */
export const urlOutfit = (personagem: PersonagemId, area: Area) => `/jogo/outfits/${personagem}/${area}.webp`
