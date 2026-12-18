import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { classica, variantes } from './conjuntos.ts'
import { choices } from './run.ts'
import { foto, imagens } from './hud.ts'
import { pistas } from './travessia.ts'
import { ambientes, ideias, interpretar, type Resultado, type Leitura } from './perfil.ts'
import { cartao, equipamentos, vestirLia } from './cartao.ts'
import { abrirResultado } from './resultado.ts'
import './wrapped.css'

type Opcoes = {
  dados: Resultado
  atualizar: (r: Resultado) => void
  fechar: () => void
  liberar: (continuar: () => void) => void
  som: (i: number) => void
  mudo: boolean
  alternar: () => void
  rever: boolean
  salvo: boolean | null
}

function Lia({ dados, etapa }: { dados: Resultado; etapa: number }) {
  const host = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    let ativo = true
    vestirLia(dados, etapa)
      .then((arte) => {
        if (ativo) host.current?.replaceChildren(arte)
      })
      .catch(() => {
        if (ativo && host.current) host.current.textContent = 'Lia • ' + pistas[etapa].nome
      })
    return () => {
      ativo = false
    }
  }, [dados, etapa])
  return <span className="at-voo" ref={host} aria-hidden="true" />
}

function Compartilhar({ dados, perfil, etapa }: { dados: Resultado; perfil: Leitura; etapa: number }) {
  const [arquivo, definir] = useState<{ file: File; url: string }>()
  const [aviso, avisar] = useState('')
  useEffect(() => {
    let sair = false,
      url = ''
    cartao(dados, perfil, etapa)
      .then((file) => {
        if (!sair) {
          url = URL.createObjectURL(file)
          definir({ file, url })
        }
      })
      .catch(() => avisar('Não foi possível montar a imagem neste navegador.'))
    return () => {
      sair = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [dados, etapa])
  async function enviar(file: File) {
    try {
      await navigator.share({ files: [file] })
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        avisar('Baixe a imagem para compartilhar no seu aplicativo.')
    }
  }
  return (
    <>
      <h2>Sua descida em um cartão</h2>
      {arquivo && (
        <>
          <img
            className="at-previa"
            src={arquivo.url}
            alt={
              'Altitude • ' +
              perfil.destaques.map((g) => ideias[g.tipo][0]).join(', ') +
              (dados.somenteEscolhas ? '.' : '. ' + dados.coroas + ' coroas.')
            }
          />
          <div className="at-links">
            <a download={arquivo.file.name} href={arquivo.url}>
              Baixar cartão ↓
            </a>
            {navigator.canShare?.({ files: [arquivo.file] }) && (
              <button onClick={() => enviar(arquivo.file)}>Compartilhar</button>
            )}
          </div>
        </>
      )}
      <p role="status">
        {aviso || (arquivo ? 'Você escolhe se quer compartilhar.' : 'Preparando seu cartão…')}
      </p>
    </>
  )
}

const etapas = [
  'Travessia',
  'Suas escolhas',
  'Seus interesses',
  'Experimente',
  'Equipamento',
  'Caminhos',
  'Seu cartão',
]
function Historias({
  op,
  dados,
  perfil,
  cursos,
}: {
  op: Opcoes
  dados: Resultado
  perfil: Leitura
  cursos: () => void
}) {
  const [i, ir] = useState(0)
  const [visual, vestir] = useState(2)
  const [parado, pausar] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [segurando, segurar] = useState(false)
  const [oculto, ocultar] = useState(document.hidden)
  const [mudo, mutar] = useState(op.mudo)
  const toque = useRef<{ x: number; y: number; t: number } | null>(null)
  const { destaques, vizinhos, complementar } = perfil
  const ultimo = i === etapas.length - 1
  const duracao = [8200, 11000, 12000, 0, 0, 11000, 0][i]
  const saltos = equipamentos(dados)
  const nomes = saltos.map((n, j) => (classica ? choices[n].name : variantes[j][n]))
  const cursosSugeridos = destaques.flatMap((d) => d.cursos)
  function explorar() {
    pausar(true)
    cursos()
  }
  const avancar = () => (ultimo ? explorar() : ir(i + 1))
  const voltar = () => ir(Math.max(0, i - 1))
  useEffect(() => {
    const visibilidade = () => {
      ocultar(document.hidden)
      toque.current = null
      segurar(false)
    }
    document.addEventListener('visibilitychange', visibilidade)
    return () => document.removeEventListener('visibilitychange', visibilidade)
  }, [])
  useEffect(() => {
    op.som(i)
    const corpo = document.querySelector('.at-conteudo')!
    corpo.scrollTop = 0
    if (corpo.scrollHeight > corpo.clientHeight + 2) pausar(true)
  }, [i])
  useEffect(() => {
    const dialog = document.querySelector<HTMLDialogElement>('#at-final')!
    function navegar(e: KeyboardEvent) {
      if (e.repeat || document.querySelector('#resultado-neve[open]')) return
      if (e.key === 'ArrowRight') avancar()
      if (e.key === 'ArrowLeft') voltar()
    }
    dialog.addEventListener('keydown', navegar)
    return () => dialog.removeEventListener('keydown', navegar)
  })
  return (
    <section
      className="at-stories"
      data-etapa={i}
      aria-label="Retrospectiva da descida"
      aria-roledescription="stories"
    >
      <header>
        <div className="at-tempo" aria-hidden="true">
          {etapas.map((e, n) => (
            <span key={e} className={n < i || (i === n && !duracao) ? 'cheio' : ''}>
              {n === i && !!duracao && (
                <i
                  onAnimationEnd={avancar}
                  style={{
                    animationDuration: duracao + 'ms',
                    animationPlayState: parado || segurando || oculto ? 'paused' : 'running',
                  }}
                />
              )}
            </span>
          ))}
        </div>
        <div className="at-controles">
          <strong>
            {i + 1} / {etapas.length}
          </strong>
          {!op.rever && !document.querySelector('.leitura') && (
            <button
              onClick={() => {
                op.alternar()
                mutar(!mudo)
              }}
            >
              {mudo ? 'Ativar som' : 'Silenciar'}
            </button>
          )}
          {!!duracao && <button onClick={() => pausar(!parado)}>{parado ? 'Reproduzir' : 'Pausar'}</button>}
          <button onClick={explorar}>Ver cursos ↗</button>
        </div>
      </header>
      <div
        className="at-conteudo"
        key={i}
        aria-live="polite"
        onPointerDown={(e) => {
          if ((e.target as Element).closest('button,a') || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          toque.current = { x: e.clientX, y: e.clientY, t: performance.now() }
          segurar(true)
        }}
        onPointerCancel={() => {
          toque.current = null
          segurar(false)
        }}
        onPointerUp={(e) => {
          const p = toque.current
          toque.current = null
          segurar(false)
          if (!p || performance.now() - p.t > 320 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12) return
          const box = e.currentTarget.getBoundingClientRect()
          if (e.clientX - box.left < box.width * 0.32) voltar()
          else if (!ultimo) avancar()
        }}
      >
        <div className="at-centro">
          <small>{etapas[i]}</small>
          {i === 0 && (
            <>
              <h2>Vocês levaram a luz da vila até o porto!</h2>
              <Lia dados={dados} etapa={2} />
              <div className="at-placar">
                <b>3 pistas</b>
                <b>8 escolhas</b>
                {!dados.somenteEscolhas && <b>{dados.coroas} coroas</b>}
              </div>
              {!dados.somenteEscolhas ? (
                <p>
                  Melhor série de {dados.melhor} · {dados.manobras} de 3 manobras · {dados.metas} de 3 metas
                </p>
              ) : (
                <p>
                  Da primeira lanterna à festa no porto, cada escolha deixou uma pista sobre seus interesses.
                </p>
              )}
            </>
          )}
          {i === 1 && (
            <>
              <h2>Três momentos da sua rota</h2>
              {perfil.lembrancas.map((id, j) => (
                <div className="at-memoria" key={id} style={{ '--cor': pistas[j].cor } as CSSProperties}>
                  <img src={foto(perfil.marcadas[id].foto)} alt="" />
                  <div>
                    <small>{pistas[j].nome}</small>
                    <b>{perfil.marcadas[id].texto}</b>
                  </div>
                </div>
              ))}
            </>
          )}
          {i === 2 && (
            <>
              <img className="at-retrato" src={imagens.retrato} alt="" />
              <h2>{destaques.length > 1 ? 'Você combinou interesses' : 'O que se repetiu?'}</h2>
              {destaques.map((g) => (
                <div key={g.tipo} className="at-interesse">
                  <b>{ideias[g.tipo][0]}</b>
                  <span>{g.escolhas.length}×</span>
                </div>
              ))}
              <p>
                {perfil.pistas}{' '}
                {!!vizinhos.length &&
                  'Uma escolha atrás — ' + vizinhos.map((v) => v.nome.toLowerCase()).join(' · ') + '.'}
              </p>
              <p>Só as oito escolhas entram nessa conta. Sua habilidade na neve fica fora dela.</p>
            </>
          )}
          {i === 3 && (
            <>
              <h2>Leve uma ideia pra fora da pista</h2>
              <p>Um projeto que combina dois dos seus interesses</p>
              <div className="at-experimento">
                <b>{perfil.combinacoes[0].titulo}</b>
                {perfil.combinacoes[0].exemplo}
              </div>
              <p>
                Você escolheu{' '}
                <strong>{perfil.combinacoes[0].escolhas.toLowerCase().replace(' · ', ' e ')}</strong>. Qual
                parte desse projeto te dá mais vontade de começar?
              </p>
              {complementar.evidencias.length > 0 && (
                <p>
                  Na rodada extra, você também quis{' '}
                  {new Intl.ListFormat('pt-BR').format(
                    complementar.evidencias.map((e) => e.texto.toLowerCase()),
                  )}
                  .
                </p>
              )}
            </>
          )}
          {i === 4 && (
            <>
              <h2>{nomes[visual]}</h2>
              <Lia dados={dados} etapa={visual} />
              <p>
                {perfil.marcadas[[0, 3, 6][visual]].texto} · {pistas[visual].nome}
              </p>
              <p>Escolha o visual do seu cartão.</p>
              <div className="at-trajes">
                {['Vila', 'Gruta', 'Porto'].map((e, j) => (
                  <button
                    key={e}
                    aria-pressed={j === visual}
                    onClick={() => {
                      vestir(j)
                      op.som(j)
                    }}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </>
          )}
          {i === 5 && (
            <>
              <h2>Por onde começar?</h2>
              {cursosSugeridos.map((c) => (
                <div className="at-experimento" key={c.id}>
                  <b>{c.nome}</b>
                  {c.aprende[0] || c.grau}
                </div>
              ))}
              <p>
                {perfil.locais.length
                  ? 'Você também quis conhecer estes ambientes — ' +
                    perfil.locais.map((l) => l.rotulo).join(' e ') +
                    '.'
                  : 'Explore as atividades de cada curso e compare com o que você escolheu.'}
              </p>
            </>
          )}
          {ultimo && <Compartilhar dados={dados} perfil={perfil} etapa={visual} />}
        </div>
      </div>
      <footer>
        <button onClick={i ? voltar : op.fechar}>{i ? '‹ Voltar' : op.rever ? 'Fechar' : 'Pódio'}</button>
        <button className="at-sol" onClick={avancar}>
          {ultimo ? 'Explorar cursos' : i === 5 ? 'Meu cartão' : 'Avançar'} ›
        </button>
      </footer>
    </section>
  )
}

function Final({ op }: { op: Opcoes }) {
  const [dados, definir] = useState(op.dados)
  const [etapa, mudar] = useState<'ambientes' | 'extras' | 'historias' | 'espera'>(
    op.rever ? 'espera' : 'ambientes',
  )
  const [opcao, marcar] = useState(-1)
  const [salvo, registrar] = useState(op.salvo)
  const perfil = interpretar(dados)
  const { proxima, recomendado } = perfil.complementar
  const revelar = () => {
    mudar('espera')
    op.liberar(() => mudar('historias'))
  }
  useEffect(() => {
    const receber = (e: MessageEvent) => {
      if (
        e.source === parent &&
        e.origin === location.origin &&
        e.data?.type === 'altitude:salvo' &&
        e.data.id === dados.id
      )
        registrar(e.data.salvo === true)
    }
    window.addEventListener('message', receber)
    if (op.rever) revelar()
    return () => window.removeEventListener('message', receber)
  }, [])
  useEffect(() => {
    const dialog = document.querySelector<HTMLDialogElement>('#at-final')!
    dialog.scrollTop = 0
    dialog.focus({ preventScroll: true })
  }, [etapa, dados.extras.length])
  function gravar(d: Resultado) {
    definir(d)
    op.atualizar(d)
  }
  function cursos() {
    abrirResultado(dados, op.fechar, () => mudar('ambientes'), salvo)
  }
  if (etapa === 'historias') return <Historias op={op} perfil={perfil} dados={dados} cursos={cursos} />
  if (etapa === 'espera')
    return (
      <div className="at-etapa">
        <h2>Seu resumo está pronto</h2>
        <button onClick={op.fechar}>Voltar</button>
      </div>
    )
  return (
    <div className="at-etapa">
      <div className="at-controles">
        <small>Altitude · Chegada</small>
        <button onClick={op.fechar}>Voltar</button>
      </div>
      {etapa === 'ambientes' ? (
        <>
          <h2>Onde você se imagina trabalhando?</h2>
          <p>Marque até dois ambientes para explorar cursos. Você também pode seguir sem escolher.</p>
          <div className="at-locais">
            {ambientes.map((a) => {
              const ativo = dados.ambientes.includes(a.id)
              return (
                <button
                  key={a.id}
                  aria-pressed={ativo}
                  disabled={!ativo && dados.ambientes.length === 2}
                  onClick={() =>
                    gravar({
                      ...dados,
                      ambientes: ativo
                        ? dados.ambientes.filter((id) => id !== a.id)
                        : [...dados.ambientes, a.id],
                    })
                  }
                >
                  <img src={foto(a.id)} alt="" />
                  <b>{a.rotulo}</b>
                </button>
              )
            })}
          </div>
          <button className="at-sol" onClick={revelar}>
            Ver minha retrospectiva ›
          </button>
          {proxima && (
            <button className="at-extra" onClick={() => mudar('extras')}>
              {recomendado ? 'Aprofundar minhas escolhas' : 'Explorar outras situações'} →
            </button>
          )}
        </>
      ) : (
        proxima && (
          <>
            <img className="at-retrato" src={imagens.retrato} alt="" />
            <small>Rodada opcional · {dados.extras.length + 1}</small>
            <h2 aria-live="polite">{proxima.pergunta}</h2>
            <p>
              São até quatro situações para conhecer outros lados dos seus interesses. As oito escolhas
              continuam valendo.
            </p>
            {proxima.opcoes.map((o, k) => (
              <button className="at-extra" key={o.texto} aria-pressed={opcao === k} onClick={() => marcar(k)}>
                {o.texto}
              </button>
            ))}
            <button
              className="at-sol"
              disabled={opcao < 0}
              onClick={() => {
                const d = { ...dados, extras: [...dados.extras, opcao] }
                gravar(d)
                marcar(-1)
                if (!interpretar(d).complementar.proxima) revelar()
              }}
            >
              Confirmar escolha ›
            </button>
            <button onClick={revelar}>Ir para a retrospectiva</button>
          </>
        )
      )}
      <p className="at-salvo" role="status">
        {salvo === null
          ? ''
          : salvo
            ? 'Resultado salvo neste navegador.'
            : 'Sem acesso ao histórico. Veja seu resultado antes de sair.'}
      </p>
    </div>
  )
}

export function abrirFinal(op: Opcoes) {
  const dialog = document.createElement('dialog')
  dialog.id = 'at-final'
  dialog.setAttribute('aria-label', 'Altitude • Sua retrospectiva')
  document.body.append(dialog)
  const root = createRoot(dialog)
  const fechar = () => dialog.close()
  dialog.onclose = () => {
    root.unmount()
    dialog.remove()
    op.fechar()
  }
  root.render(<Final op={{ ...op, fechar }} />)
  dialog.showModal()
  return fechar
}
