import { describe, expect, it } from 'vitest'
import { paraFala } from './fala'

describe('texto falado', () => {
  it.each([
    ['Jundiaí! Então a Anchieta é praticamente sua vizinha.', 'Jundiaí! Então a Anxieta é praticamente sua vizinha.'],
    ['Me passa o seu zap, com DDD?', 'Me passa o seu zap, com dê dê dê?'],
    ['E aí! Eu sou o Theo.', 'Eaí! Eu sou o Theo.'],
    ['Você quis dizer ana.souza@gmail.com?', 'Você quis dizer ana ponto souza arroba gmail ponto com?'],
    ['Acho que é joao_lima-2@hotmail.com.br, né?', 'Acho que é joao underline lima traço 2 arroba hotmail ponto com ponto br, né?'],
  ])('%s', (e, v) => expect(paraFala(e)).toBe(v))
})
