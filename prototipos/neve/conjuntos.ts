// The choice index is the only link to the story. Cosmetics never feed the scoring.
export const classica = new URLSearchParams(location.search).has('classica')
export const variantes = [
  ['Circuito solar', 'Ateliê neon', 'Órbita do saber'],
  ['Prisma glacial', 'Quartzo rosa', 'Jade polar'],
  ['Supernova', 'Manto astral', 'Eclipse azul'],
]
export const conjuntos = [
  {nome:'Circuito solar', parceiro:'Bit', detalhe:'Headset e mochila digital', cor:'#ff732c', luz:'#5afaff', fundo:'#161b42'},
  {nome:'Ateliê neon', parceiro:'Pingo', detalhe:'Boina e mochila de pincéis', cor:'#ff2987', luz:'#fff352', fundo:'#4c145b'},
  {nome:'Órbita do saber', parceiro:'Atlas', detalhe:'Capelo e capa de estrelas', cor:'#15caba', luz:'#ffda56', fundo:'#132650'},
] as const
