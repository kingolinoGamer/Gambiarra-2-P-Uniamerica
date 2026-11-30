const API = "https://pokeapi.co/api/v2";
const TOTAL = 151;

const coresTipo = {
  normal: "#a8a878", fire: "#f08030", water: "#6890f0", grass: "#78c850",
  electric: "#e0c020", ice: "#80c8c8", fighting: "#c03028", poison: "#a040a0",
  ground: "#d8b860", flying: "#a890f0", psychic: "#f85888", bug: "#a8b820",
  rock: "#b8a038", ghost: "#705898", dragon: "#7038f8", dark: "#705848",
  steel: "#b8b8d0", fairy: "#ee99ac"
};

const NOMES_RARIDADE = {
  comum: "Comum",
  raro: "Raro",
  lendario: "Lendário",
  mitico: "Mítico"
};

// Critério: a PokeAPI diz se a espécie é mítica ou lendária; para o resto
// usamos a taxa de captura (quanto menor, mais difícil de capturar = mais raro)
function classificarRaridade(especie) {
  if (!especie) return "comum";
  if (especie.is_mythical) return "mitico";
  if (especie.is_legendary) return "lendario";
  if (especie.capture_rate <= 45) return "raro";
  return "comum";
}

const ICONE_ESTRELA =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.85 5.78 6.38.93-4.61 4.49 1.09 6.35L12 17.16l-5.71 3 1.09-6.35-4.61-4.49 6.38-.93L12 2.6z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';

const listaPokemons = document.querySelector(".listaPokemons");
const poderes = document.querySelector(".habilidades");
const estatisticas = document.querySelector(".estatisticas");
const linhaSuperior = document.querySelector(".linhaSuperior");
const linhaInferior = document.querySelector(".linhaInferior");
const pesquisar = document.querySelector("#pesquisar");
const meioSelecao = document.querySelector(".meioSelecao");
const proximo = document.querySelector(".proximo");
const anterior = document.querySelector(".anterior");
const filtrosTipo = document.querySelector(".filtrosTipo");
const filtrosLetra = document.querySelector(".filtrosLetra");
const filtrosRaridade = document.querySelector(".filtrosRaridade");
const botaoFavoritar = document.querySelector("#botaoFavoritar");
const botaoShiny = document.querySelector("#botaoShiny");
const abaTodos = document.querySelector("#abaTodos");
const abaFavoritos = document.querySelector("#abaFavoritos");
const contadorTodos = document.querySelector("#contadorTodos");
const contadorFavoritos = document.querySelector("#contadorFavoritos");
const botaoInfo = document.querySelector("#botaoInfo");
const painelInfo = document.querySelector("#painelInfo");
const conteudoInfo = document.querySelector("#conteudoInfo");
const botoesAbaInfo = document.querySelectorAll(".painelAba");
const botoesSeletor = document.querySelectorAll(".botaoSeletor");
const gruposFiltro = { tipos: filtrosTipo, letras: filtrosLetra, raridade: filtrosRaridade };
const listaHistorico = document.querySelector(".listaHistorico");
const botaoLimparHistorico = document.querySelector("#botaoLimparHistorico");

const pokemons = [];
let favoritos = carregarFavoritos();   
let indiceAtual = 0;                   
let shinyAtivo = false;
let tipoSelecionado = "all";
let letraSelecionada = "all";
let raridadeSelecionada = "all";
let abaAtual = "todos";                
let listaVisivel = [];
let painelAberto = false;
let abaInfoAtual = "localizacao";
let chaveInfoRenderizada = "";
const cacheLocalizacao = {};
const cacheTipos = {};
const LIMITE_LOCAIS = 8;
const MULTIPLICADOR_TEXTO = { 4: "×4", 2: "×2", 0.5: "×½", 0.25: "×¼" };
const LIMITE_HISTORICO = 12;
let historico = [];

// descrição curta pelo tipo principal (a PokéAPI não traz texto em português)
const DESCRICOES_TIPO = {
  normal: "Um Pokémon normal, versátil e capaz de se adaptar a qualquer ambiente.",
  fire: "Um Pokémon de fogo com um calor intenso e muita energia.",
  water: "Um Pokémon aquático que se sente em casa perto de rios, lagos e mares.",
  electric: "Um Pokémon elétrico que guarda energia e solta descargas quando precisa.",
  grass: "Um Pokémon planta com grande afinidade pela natureza.",
  ice: "Um Pokémon de gelo que prefere o frio e resiste a baixas temperaturas.",
  fighting: "Um Pokémon lutador, forte e sempre pronto para o combate.",
  poison: "Um Pokémon venenoso que usa toxinas para se defender dos inimigos.",
  ground: "Um Pokémon terrestre que vive em contato com o solo.",
  flying: "Um Pokémon voador que domina os céus com facilidade.",
  psychic: "Um Pokémon psíquico com poderes mentais fora do comum.",
  bug: "Um Pokémon inseto, pequeno e ágil, comum em florestas e campos.",
  rock: "Um Pokémon de pedra com um corpo muito duro e resistente.",
  ghost: "Um Pokémon fantasma, misterioso e fã de lugares sombrios.",
  dragon: "Um Pokémon dragão raro e poderoso, cercado de lendas.",
  dark: "Um Pokémon sombrio, esperto e que age escondido no escuro.",
  steel: "Um Pokémon de aço com um corpo metálico muito resistente.",
  fairy: "Um Pokémon fada encantador, com poderes ligados à magia."
};

function descricaoDoTipo(pokemon) {
  return DESCRICOES_TIPO[pokemon.tipo[0].type.name] || "Um Pokémon misterioso.";
}                

function estruturarPokemon(d, especie) {
  return {
    id: d.id,
    nome: d.name,
    raridade: classificarRaridade(especie),
    reproducao: especie ? {
      gruposOvos: especie.egg_groups.map(g => g.name),
      taxaGenero: especie.gender_rate,
      ciclosOvo: especie.hatch_counter
    } : null,
    altura: d.height,
    peso: d.weight,
    tipo: d.types,
    habilidades: d.abilities,
    status: d.stats,
    sprites: {
      front_default: d.sprites.front_default,
      front_shiny: d.sprites.front_shiny
    }
  };
}

// devolve a imagem certa conforme o modo (normal ou shiny)
function spriteAtual(pokemon) {
  if (shinyAtivo && pokemon.sprites.front_shiny) {
    return pokemon.sprites.front_shiny;
  }
  return pokemon.sprites.front_default;
}

function carregarFavoritos() {
  try {
    const salvos = localStorage.getItem("pokemonFavoritos");
    const lista = salvos ? JSON.parse(salvos) : [];
    return Array.isArray(lista) ? lista : [];
  } catch (erro) {
    return [];
  }
}

function salvarFavoritos() {
  localStorage.setItem("pokemonFavoritos", JSON.stringify(favoritos));
}

/* ===== API ===== */
async function buscarPokemons() {
  const resposta = await fetch(`${API}/pokemon?limit=${TOTAL}`);
  const dados = await resposta.json();

  return Promise.all(
    dados.results.map(async item => {
      const detalhe = await fetch(item.url).then(r => r.json());

      // a raridade vem da espécie; se falhar, o Pokémon ainda aparece
      let especie = null;
      try {
        especie = await fetch(detalhe.species.url).then(r => r.json());
      } catch (erro) {
        console.warn("Sem dados de espécie para", detalhe.name);
      }

      return { detalhe, especie };
    })
  );
}

async function carregarPokemons() {
  mostrarMensagem("Carregando Pokémon...");

  try {
    const detalhes = await buscarPokemons();

    detalhes.forEach(({ detalhe, especie }) => {
      pokemons.push(estruturarPokemon(detalhe, especie));
    });

    contadorTodos.textContent = pokemons.length;
    contadorFavoritos.textContent = favoritos.length;

    criarFiltros();
    criarFiltrosLetra();
    criarFiltrosRaridade();
    aplicarFiltros();
    mostrarDetalhes(pokemons[0]);
    registrarHistorico(pokemons[0]);
  } catch (erro) {
    console.error(erro);
    mostrarMensagem("Erro ao carregar os Pokémon. Verifique sua internet.");
  }
}

function mostrarMensagem(texto) {
  listaPokemons.innerHTML = "";

  const item = document.createElement("li");
  item.className = "mensagemLista";
  item.textContent = texto;

  listaPokemons.appendChild(item);
}

function renderizarCards(lista) {
  listaVisivel = lista;
  listaPokemons.innerHTML = "";

  if (lista.length === 0) {
    if (abaAtual === "favoritos" && favoritos.length === 0) {
      mostrarMensagem("Você ainda não tem favoritos. Clique na estrela de um Pokémon para guardá-lo aqui.");
    } else {
      mostrarMensagem("Nenhum Pokémon encontrado.");
    }
    return;
  }

  lista.forEach(pokemon => {
    const item = document.createElement("li");
    item.className = "itemPokemon";

    const card = document.createElement("button");
    card.type = "button";
    card.className = "cardPokemon";
    card.title = pokemon.nome;
    card.dataset.id = pokemon.id;

    const img = document.createElement("img");
    img.src = pokemon.sprites.front_default;
    img.alt = ""; // o nome já aparece em texto logo abaixo

    const numero = document.createElement("span");
    numero.className = "numeroCard";
    numero.textContent = `Nº${String(pokemon.id).padStart(3, "0")}`;

    const nomeCard = document.createElement("span");
    nomeCard.className = "nomeCard";
    nomeCard.textContent = pokemon.nome;

    const tiposCard = document.createElement("span");
    tiposCard.className = "tiposCard";
    pokemon.tipo.forEach(t => {
      const chip = document.createElement("span");
      chip.className = "chipTipoCard";
      chip.textContent = t.type.name;
      chip.style.backgroundColor = coresTipo[t.type.name] || "#a8a878";
      tiposCard.appendChild(chip);
    });

    card.append(img, numero, nomeCard, tiposCard);

    if (pokemon.raridade !== "comum") {
      const selo = document.createElement("span");
      selo.className = "seloRaridade";
      selo.dataset.raridade = pokemon.raridade;
      selo.title = NOMES_RARIDADE[pokemon.raridade];
      card.appendChild(selo);
    }

    card.addEventListener("click", () => {
      indiceAtual = pokemons.indexOf(pokemon);
      mostrarDetalhes(pokemon);
      registrarHistorico(pokemon);
    });

    const estrela = document.createElement("button");
    estrela.type = "button";
    estrela.className = "estrelaCard";
    estrela.dataset.id = pokemon.id;
    estrela.innerHTML = ICONE_ESTRELA;
    atualizarEstrela(estrela, pokemon.id);

    estrela.addEventListener("click", () => {
      alternarFavorito(pokemon);
    });

    item.appendChild(card);
    item.appendChild(estrela);
    listaPokemons.appendChild(item);
  });

  marcarSelecionado();
}

function marcarSelecionado() {
  const atual = pokemons[indiceAtual];

  document.querySelectorAll(".cardPokemon, .cardHistorico").forEach(card => {
    card.classList.toggle("selecionado", atual && Number(card.dataset.id) === atual.id);
  });
}

function aplicarFiltros() {
  const termo = pesquisar.value.toLowerCase().trim();

  const filtrados = pokemons.filter(pokemon => {
    const combinaAba =
      abaAtual === "todos" || favoritos.includes(pokemon.id);
    const combinaNome =
      pokemon.nome.toLowerCase().includes(termo) || String(pokemon.id) === termo;
    const combinaTipo =
      tipoSelecionado === "all" ||
      pokemon.tipo.some(t => t.type.name === tipoSelecionado);

    const combinaLetra =
      letraSelecionada === "all" ||
      pokemon.nome.toLowerCase().startsWith(letraSelecionada);

    const combinaRaridade =
      raridadeSelecionada === "all" || pokemon.raridade === raridadeSelecionada;

    return combinaAba && combinaNome && combinaTipo && combinaLetra && combinaRaridade;
  });

  renderizarCards(filtrados);
}

function criarFiltros() {
  filtrosTipo.innerHTML = "";

  const tipos = ["all"];
  pokemons.forEach(p => {
    p.tipo.forEach(t => {
      if (!tipos.includes(t.type.name)) tipos.push(t.type.name);
    });
  });

  tipos.forEach(tipo => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "botaoFiltro";
    botao.dataset.tipo = tipo;
    botao.textContent = tipo;
    botao.style.backgroundColor = coresTipo[tipo] || "#a8a878";
    botao.setAttribute("aria-pressed", String(tipo === "all"));
    if (tipo === "all") botao.classList.add("ativo");

    botao.addEventListener("click", () => {
      tipoSelecionado = tipo;

      filtrosTipo.querySelectorAll(".botaoFiltro").forEach(b => {
        b.classList.remove("ativo");
        b.setAttribute("aria-pressed", "false");
      });

      botao.classList.add("ativo");
      botao.setAttribute("aria-pressed", "true");
      aplicarFiltros();
    });

    filtrosTipo.appendChild(botao);
  });
}

function criarFiltrosLetra() {
  filtrosLetra.innerHTML = "";

  // só mostra letras que realmente começam algum nome
  const letras = [...new Set(pokemons.map(p => p.nome[0].toLowerCase()))].sort();

  ["all", ...letras].forEach(letra => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "botaoLetra";
    botao.dataset.letra = letra;
    botao.textContent = letra === "all" ? "Todas" : letra.toUpperCase();
    botao.setAttribute("aria-pressed", String(letra === "all"));
    if (letra === "all") botao.classList.add("ativo");

    botao.addEventListener("click", () => {
      // clicar de novo na letra ativa volta para "Todas"
      letraSelecionada = (letra === letraSelecionada) ? "all" : letra;

      filtrosLetra.querySelectorAll(".botaoLetra").forEach(b => {
        const ativo = b.dataset.letra === letraSelecionada;
        b.classList.toggle("ativo", ativo);
        b.setAttribute("aria-pressed", String(ativo));
      });

      aplicarFiltros();
    });

    filtrosLetra.appendChild(botao);
  });
}

function criarFiltrosRaridade() {
  filtrosRaridade.innerHTML = "";

  // só mostra raridades que existem, sempre na mesma ordem
  const existentes = Object.keys(NOMES_RARIDADE).filter(r =>
    pokemons.some(p => p.raridade === r)
  );

  ["all", ...existentes].forEach(raridade => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "botaoRaridade";
    botao.dataset.raridade = raridade;
    botao.textContent = raridade === "all" ? "Todas" : NOMES_RARIDADE[raridade];
    botao.setAttribute("aria-pressed", String(raridade === "all"));
    if (raridade === "all") botao.classList.add("ativo");

    botao.addEventListener("click", () => {
      // clicar de novo na raridade ativa volta para "Todas"
      raridadeSelecionada = (raridade === raridadeSelecionada) ? "all" : raridade;

      filtrosRaridade.querySelectorAll(".botaoRaridade").forEach(b => {
        const ativo = b.dataset.raridade === raridadeSelecionada;
        b.classList.toggle("ativo", ativo);
        b.setAttribute("aria-pressed", String(ativo));
      });

      aplicarFiltros();
    });

    filtrosRaridade.appendChild(botao);
  });
}

function mostrarDetalhes(pokemon) {
  poderes.innerHTML = "";
  estatisticas.innerHTML = "";
  linhaSuperior.innerHTML = "";
  linhaInferior.innerHTML = "";
  meioSelecao.innerHTML = "";

  const tipos = document.createElement("p");
  tipos.textContent = "Tipo: " + pokemon.tipo.map(t => t.type.name).join(", ");

  const imgGrande = document.createElement("img");
  imgGrande.src = spriteAtual(pokemon);
  imgGrande.alt = shinyAtivo ? `${pokemon.nome} (shiny)` : pokemon.nome;

  const imgEstatisticas = document.createElement("img");
  imgEstatisticas.src = spriteAtual(pokemon);
  imgEstatisticas.alt = shinyAtivo ? `${pokemon.nome} (shiny)` : pokemon.nome;

  const nome = document.createElement("p");
  nome.className = "nomeTexto";
  nome.textContent = `Nº${String(pokemon.id).padStart(3, "0")} ${pokemon.nome}`;

  const altura = document.createElement("p");
  altura.textContent = `Altura: ${pokemon.altura / 10} m`;

  const peso = document.createElement("p");
  peso.textContent = `Peso: ${pokemon.peso / 10} kg`;

  const abreviacao = {
    "hp": "VIDA",
    "attack": "ATQ",
    "defense": "DEF",
    "special-attack": "ATQ.E",
    "special-defense": "DEF.E",
    "speed": "VEL"
  };
  const STAT_MAXIMO = 160;

  const barrasStatus = document.createElement("div");
  barrasStatus.className = "barrasStatus";

  pokemon.status.forEach((s, i) => {
    const linha = document.createElement("div");
    linha.className = "linhaStatus";

    const rotulo = document.createElement("span");
    rotulo.className = "rotuloStatus";
    rotulo.textContent = abreviacao[s.stat.name] || s.stat.name;

    const trilho = document.createElement("div");
    trilho.className = "trilhoStatus";

    const barra = document.createElement("div");
    barra.className = "barraStatus " + (i < 3 ? "barraVermelha" : "barraLaranja");
    barra.style.width = Math.min(100, (s.base_stat / STAT_MAXIMO) * 100) + "%";
    trilho.appendChild(barra);

    const valor = document.createElement("span");
    valor.className = "valorStatus";
    valor.textContent = s.base_stat;

    linha.appendChild(rotulo);
    linha.appendChild(trilho);
    linha.appendChild(valor);
    barrasStatus.appendChild(linha);
  });

  const habilidades = document.createElement("p");
  habilidades.textContent =
    "Habilidades: " + pokemon.habilidades.map(a => a.ability.name).join(", ");

  const raridade = document.createElement("p");
  raridade.textContent = "Raridade: " + NOMES_RARIDADE[pokemon.raridade];

  linhaSuperior.appendChild(tipos);
  linhaSuperior.appendChild(raridade);
  meioSelecao.appendChild(imgGrande);
  meioSelecao.appendChild(nome);
  linhaInferior.appendChild(altura);
  linhaInferior.appendChild(peso);
  poderes.appendChild(habilidades);
  // topo: sprite à esquerda; nome, tipos, descrição, medidas e barras à direita
  const caixaSprite = document.createElement("div");
  caixaSprite.className = "caixaSprite";
  caixaSprite.appendChild(imgEstatisticas);

  const nomeTopo = document.createElement("h2");
  nomeTopo.className = "nomeTopo";
  nomeTopo.textContent = pokemon.nome;

  const numeroTopo = document.createElement("span");
  numeroTopo.className = "numeroTopo";
  numeroTopo.textContent = `Nº${String(pokemon.id).padStart(3, "0")}`;

  const tiposTopo = document.createElement("span");
  tiposTopo.className = "tiposTopo";
  pokemon.tipo.forEach(t => {
    const chip = document.createElement("span");
    chip.className = "chipTipoCard";
    chip.textContent = t.type.name;
    chip.style.backgroundColor = coresTipo[t.type.name] || "#a8a878";
    tiposTopo.appendChild(chip);
  });

  const tituloTopo = document.createElement("div");
  tituloTopo.className = "tituloTopo";
  tituloTopo.append(nomeTopo, numeroTopo, tiposTopo);

  const descricao = document.createElement("p");
  descricao.className = "descricaoTopo";
  descricao.textContent = descricaoDoTipo(pokemon);

  const medidas = document.createElement("p");
  medidas.className = "medidasTopo";
  const alturaTopo = document.createElement("span");
  alturaTopo.textContent = `ALT. ${pokemon.altura / 10} m`;
  const pesoTopo = document.createElement("span");
  pesoTopo.textContent = `PESO ${pokemon.peso / 10} kg`;
  medidas.append(alturaTopo, pesoTopo);

  const conteudoTopo = document.createElement("div");
  conteudoTopo.className = "conteudoTopo";
  conteudoTopo.append(tituloTopo, descricao, medidas, barrasStatus);

  estatisticas.appendChild(caixaSprite);
  estatisticas.appendChild(conteudoTopo);

  atualizarBotaoFavoritar(pokemon);
  marcarSelecionado();
  atualizarPainelInfo();
}

function atualizarBotaoShiny() {
  botaoShiny.classList.toggle("ativo", shinyAtivo);
  botaoShiny.setAttribute("aria-pressed", String(shinyAtivo));
  botaoShiny.innerHTML =
    '<span aria-hidden="true">&#10024;</span> ' +
    (shinyAtivo ? "Versão shiny" : "Versão normal");
}

function alternarShiny() {
  shinyAtivo = !shinyAtivo;
  atualizarBotaoShiny();

  const atual = pokemons[indiceAtual];
  if (atual) mostrarDetalhes(atual);
}

function atualizarBotaoFavoritar(pokemon) {
  const favoritado = favoritos.includes(pokemon.id);
  const rotulo = favoritado ? "Remover dos favoritos" : "Adicionar aos favoritos";

  botaoFavoritar.classList.toggle("ativo", favoritado);
  botaoFavoritar.setAttribute("aria-pressed", String(favoritado));
  botaoFavoritar.setAttribute("aria-label", rotulo);
  botaoFavoritar.title = rotulo;
}

function atualizarEstrela(botao, id) {
  const favoritado = favoritos.includes(id);
  const rotulo = favoritado ? "Remover dos favoritos" : "Adicionar aos favoritos";

  botao.classList.toggle("ativo", favoritado);
  botao.setAttribute("aria-pressed", String(favoritado));
  botao.setAttribute("aria-label", rotulo);
  botao.title = rotulo;
}

function alternarFavorito(pokemon) {
  if (favoritos.includes(pokemon.id)) {
    favoritos = favoritos.filter(id => id !== pokemon.id);
  } else {
    favoritos.push(pokemon.id);
  }

  salvarFavoritos();
  atualizarFavoritosNaTela();
}

function atualizarFavoritosNaTela() {
  contadorFavoritos.textContent = favoritos.length;

  const atual = pokemons[indiceAtual];
  if (atual) atualizarBotaoFavoritar(atual);

  if (abaAtual === "favoritos") {
    aplicarFiltros();
  } else {
    listaPokemons.querySelectorAll(".estrelaCard").forEach(botao => {
      atualizarEstrela(botao, Number(botao.dataset.id));
    });
  }
}

function mudarAba(nome) {
  abaAtual = nome;

  abaTodos.classList.toggle("ativa", nome === "todos");
  abaFavoritos.classList.toggle("ativa", nome === "favoritos");
  abaTodos.setAttribute("aria-pressed", String(nome === "todos"));
  abaFavoritos.setAttribute("aria-pressed", String(nome === "favoritos"));

  aplicarFiltros();
}

function navegar(passo) {
  if (listaVisivel.length === 0) return;

  const posicao = listaVisivel.indexOf(pokemons[indiceAtual]);
  let novaPosicao;

  if (posicao === -1) {
    novaPosicao = passo > 0 ? 0 : listaVisivel.length - 1;
  } else {
    novaPosicao = (posicao + passo + listaVisivel.length) % listaVisivel.length;
  }

  indiceAtual = pokemons.indexOf(listaVisivel[novaPosicao]);
  mostrarDetalhes(pokemons[indiceAtual]);
  registrarHistorico(pokemons[indiceAtual]);
}

pesquisar.addEventListener("input", aplicarFiltros);

botaoShiny.addEventListener("click", alternarShiny);

proximo.addEventListener("click", () => navegar(1));
anterior.addEventListener("click", () => navegar(-1));

botaoFavoritar.addEventListener("click", () => {
  const pokemonAtual = pokemons[indiceAtual];
  if (!pokemonAtual) return;

  alternarFavorito(pokemonAtual);
});

abaTodos.addEventListener("click", () => mudarAba("todos"));
abaFavoritos.addEventListener("click", () => mudarAba("favoritos"));

/* ===== PAINEL "+ INFORMAÇÕES" ===== */
function formatarNome(texto) {
  return texto
    .split("-")
    .map(p => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

function criarMensagemInfo(texto) {
  const p = document.createElement("p");
  p.className = "infoMensagem";
  p.textContent = texto;
  return p;
}

function criarBlocoInfo(titulo) {
  const bloco = document.createElement("div");
  bloco.className = "infoBloco";

  const t = document.createElement("h3");
  t.className = "infoTitulo";
  t.textContent = titulo;

  bloco.appendChild(t);
  return bloco;
}

function criarChip(texto, cor) {
  const chip = document.createElement("span");
  chip.className = "chipInfo";
  chip.textContent = texto;

  if (cor) {
    chip.style.backgroundColor = cor;
  } else {
    chip.classList.add("neutro");
  }
  return chip;
}

/* --- Localização --- */
// nomes em português para os jeitos de encontrar o Pokémon (o resto usa o nome da API)
const NOMES_METODO = {
  "walk": "Andando na grama",
  "surf": "Surfando",
  "old-rod": "Vara velha",
  "good-rod": "Vara boa",
  "super-rod": "Super vara",
  "rock-smash": "Quebrando pedras",
  "headbutt": "Cabeçada em árvore",
  "gift": "Presente",
  "only-one": "Único (evento)",
  "cave-spots": "Pontos na caverna",
  "bubble-spots": "Pontos de bolhas",
  "roaming-grass": "Vagando na grama",
  "squirt-bottle": "Regador"
};

const NOMES_VERSAO = {
  "lets-go-pikachu": "Let's Go Pikachu",
  "lets-go-eevee": "Let's Go Eevee"
};

function nomeMetodo(nome) {
  return NOMES_METODO[nome] || formatarNome(nome);
}

function nomeVersao(nome) {
  return NOMES_VERSAO[nome] || formatarNome(nome);
}

async function buscarLocalizacoes(pokemon) {
  if (!cacheLocalizacao[pokemon.id]) {
    const resposta = await fetch(`${API}/pokemon/${pokemon.id}/encounters`);
    if (!resposta.ok) throw new Error("Erro ao buscar os locais");

    const dados = await resposta.json();
    const porNome = new Map();

    dados.forEach(e => {
      const nome = formatarNome(e.location_area.name.replace(/-area$/, ""));
      if (!porNome.has(nome)) porNome.set(nome, { nome, versoes: [] });

      e.version_details.forEach(v => {
        // junta os encontros do mesmo método: menor e maior nível
        const metodos = new Map();
        v.encounter_details.forEach(d => {
          const atual = metodos.get(d.method.name) ||
            { nome: nomeMetodo(d.method.name), min: d.min_level, max: d.max_level };
          atual.min = Math.min(atual.min, d.min_level);
          atual.max = Math.max(atual.max, d.max_level);
          metodos.set(d.method.name, atual);
        });

        porNome.get(nome).versoes.push({
          nome: nomeVersao(v.version.name),
          chance: v.max_chance,
          metodos: [...metodos.values()]
        });
      });
    });

    cacheLocalizacao[pokemon.id] = [...porNome.values()];
  }
  return cacheLocalizacao[pokemon.id];
}

// detalhes de um local: em quais jogos aparece, como encontrar, nível e chance
function criarDetalheLocal(local, id) {
  const detalhe = document.createElement("div");
  detalhe.className = "detalheLocal";
  detalhe.id = id;
  detalhe.hidden = true;

  const titulo = document.createElement("p");
  titulo.className = "detalheTitulo";
  titulo.textContent = "Jogos em que aparece";
  detalhe.appendChild(titulo);

  local.versoes.forEach(v => {
    const linha = document.createElement("div");
    linha.className = "versaoLocal";

    const topo = document.createElement("div");
    topo.className = "versaoTopo";

    const nomeVersaoEl = document.createElement("strong");
    nomeVersaoEl.textContent = v.nome;

    const chance = document.createElement("span");
    chance.className = "chanceLocal";
    chance.textContent = `Chance ${v.chance}%`;

    topo.append(nomeVersaoEl, chance);
    linha.appendChild(topo);

    v.metodos.forEach(m => {
      const p = document.createElement("p");
      p.className = "metodoLocal";
      const niveis = m.min === m.max ? `Nv. ${m.min}` : `Nv. ${m.min}–${m.max}`;
      p.textContent = `${m.nome} · ${niveis}`;
      linha.appendChild(p);
    });

    detalhe.appendChild(linha);
  });

  return detalhe;
}

async function renderizarLocalizacao(pokemon) {
  const locais = await buscarLocalizacoes(pokemon);
  const bloco = criarBlocoInfo("Onde encontrar");

  if (locais.length === 0) {
    bloco.appendChild(criarMensagemInfo("A PokéAPI não tem locais de captura para este Pokémon."));
    return bloco;
  }

  const dica = document.createElement("p");
  dica.className = "dicaLocais";
  dica.textContent = "Clique em um local para ver os detalhes.";
  bloco.appendChild(dica);

  const lista = document.createElement("ul");
  lista.className = "listaLocais";
  let mostrarTodos = false;

  function desenharLista() {
    lista.innerHTML = "";

    const visiveis = mostrarTodos ? locais : locais.slice(0, LIMITE_LOCAIS);

    visiveis.forEach((local, i) => {
      const li = document.createElement("li");
      const idDetalhe = `detalheLocal-${pokemon.id}-${i}`;

      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "botaoLocal";
      botao.setAttribute("aria-expanded", "false");
      botao.setAttribute("aria-controls", idDetalhe);

      const nomeLocal = document.createElement("span");
      nomeLocal.textContent = local.nome;

      const seta = document.createElement("span");
      seta.className = "setaLocal";
      seta.setAttribute("aria-hidden", "true");
      seta.textContent = "+";

      botao.append(nomeLocal, seta);

      const detalhe = criarDetalheLocal(local, idDetalhe);

      botao.addEventListener("click", () => {
        const abrir = detalhe.hidden;
        detalhe.hidden = !abrir;
        botao.setAttribute("aria-expanded", String(abrir));
        seta.textContent = abrir ? "-" : "+";
      });

      li.append(botao, detalhe);
      lista.appendChild(li);
    });

    if (!mostrarTodos && locais.length > LIMITE_LOCAIS) {
      const mais = document.createElement("li");
      mais.className = "maisLocais";

      const botaoMais = document.createElement("button");
      botaoMais.type = "button";
      botaoMais.textContent = `+ ${locais.length - LIMITE_LOCAIS} outros locais`;
      botaoMais.addEventListener("click", () => {
        mostrarTodos = true;
        desenharLista();
      });

      mais.appendChild(botaoMais);
      lista.appendChild(mais);
    }
  }

  desenharLista();
  bloco.appendChild(lista);
  return bloco;
}

/* --- Breeding (dados que já vieram da espécie) --- */
function renderizarBreeding(pokemon) {
  const info = pokemon.reproducao;
  const fragmento = document.createDocumentFragment();

  if (!info) {
    fragmento.appendChild(criarMensagemInfo("Sem dados de reprodução para este Pokémon."));
    return fragmento;
  }

  const ovos = criarBlocoInfo("Grupos de ovos");
  info.gruposOvos.forEach(g => ovos.appendChild(criarChip(formatarNome(g))));

  const genero = criarBlocoInfo("Proporção de gênero");
  const textoGenero = document.createElement("p");
  if (info.taxaGenero === -1) {
    textoGenero.textContent = "Sem gênero";
  } else {
    const femea = (info.taxaGenero / 8) * 100;
    const formatar = n => n.toLocaleString("pt-BR") + "%";
    textoGenero.textContent = `${formatar(100 - femea)} macho / ${formatar(femea)} fêmea`;
  }
  genero.appendChild(textoGenero);

  const ciclo = criarBlocoInfo("Ciclo de ovo");
  const textoCiclo = document.createElement("p");
  textoCiclo.textContent =
    `${info.ciclosOvo} ciclos (aproximadamente ${info.ciclosOvo * 255} passos)`;
  ciclo.appendChild(textoCiclo);

  fragmento.append(ovos, genero, ciclo);
  return fragmento;
}

/* --- Fraquezas e resistências --- */
async function buscarRelacoesTipo(nome) {
  if (!cacheTipos[nome]) {
    const resposta = await fetch(`${API}/type/${nome}`);
    if (!resposta.ok) throw new Error("Erro ao buscar o tipo " + nome);

    const dados = await resposta.json();
    cacheTipos[nome] = dados.damage_relations;
  }
  return cacheTipos[nome];
}

// multiplica o dano que cada tipo causa, considerando os 1 ou 2 tipos do Pokémon
async function calcularEfetividade(pokemon) {
  const mult = {};
  Object.keys(coresTipo).forEach(t => { mult[t] = 1; });

  const relacoes = await Promise.all(
    pokemon.tipo.map(t => buscarRelacoesTipo(t.type.name))
  );

  relacoes.forEach(rel => {
    rel.double_damage_from.forEach(t => { if (t.name in mult) mult[t.name] *= 2; });
    rel.half_damage_from.forEach(t => { if (t.name in mult) mult[t.name] *= 0.5; });
    rel.no_damage_from.forEach(t => { if (t.name in mult) mult[t.name] *= 0; });
  });

  return mult;
}

async function renderizarFraquezas(pokemon) {
  const mult = await calcularEfetividade(pokemon);
  const fragmento = document.createDocumentFragment();

  const grupos = [
    { titulo: "Fraquezas", serve: v => v > 1, ordem: -1 },
    { titulo: "Resistências", serve: v => v > 0 && v < 1, ordem: 1 },
    { titulo: "Imunidades", serve: v => v === 0, ordem: 1 }
  ];

  grupos.forEach(grupo => {
    const tipos = Object.keys(mult)
      .filter(t => grupo.serve(mult[t]))
      .sort((a, b) => (mult[a] - mult[b]) * grupo.ordem);

    const bloco = criarBlocoInfo(grupo.titulo);

    if (tipos.length === 0) {
      const nenhuma = document.createElement("p");
      nenhuma.textContent = "Nenhuma";
      bloco.appendChild(nenhuma);
      fragmento.appendChild(bloco);
      return;
    }

    tipos.forEach(t => {
      const chip = criarChip(t, coresTipo[t]);

      if (MULTIPLICADOR_TEXTO[mult[t]]) {
        const x = document.createElement("span");
        x.className = "multiplicador";
        x.textContent = MULTIPLICADOR_TEXTO[mult[t]];
        chip.appendChild(x);
      }
      bloco.appendChild(chip);
    });
    fragmento.appendChild(bloco);
  });

  return fragmento;
}

const renderizadoresInfo = {
  localizacao: renderizarLocalizacao,
  breeding: renderizarBreeding,
  fraquezas: renderizarFraquezas
};

async function atualizarPainelInfo() {
  if (!painelAberto) return;

  const pokemon = pokemons[indiceAtual];
  if (!pokemon) return;

  const chave = `${pokemon.id}:${abaInfoAtual}`;
  if (chave === chaveInfoRenderizada) return; // já está na tela
  chaveInfoRenderizada = chave;

  conteudoInfo.innerHTML = "";
  conteudoInfo.appendChild(criarMensagemInfo("Carregando..."));

  try {
    const conteudo = await renderizadoresInfo[abaInfoAtual](pokemon);

    // se o usuário trocou de Pokémon ou de aba enquanto carregava, descarta
    if (chaveInfoRenderizada !== chave) return;

    conteudoInfo.innerHTML = "";
    conteudoInfo.appendChild(conteudo);
  } catch (erro) {
    console.error(erro);
    if (chaveInfoRenderizada !== chave) return;

    conteudoInfo.innerHTML = "";
    conteudoInfo.appendChild(criarMensagemInfo("Não foi possível carregar. Verifique sua internet."));
    chaveInfoRenderizada = ""; // permite tentar de novo
  }
}

botaoInfo.addEventListener("click", () => {
  painelAberto = !painelAberto;

  painelInfo.hidden = !painelAberto;
  botaoInfo.classList.toggle("ativo", painelAberto);
  botaoInfo.setAttribute("aria-expanded", String(painelAberto));
  botaoInfo.innerHTML =
    `<span aria-hidden="true">${painelAberto ? "-" : "+"}</span> Informações`;

  atualizarPainelInfo();
});

botoesAbaInfo.forEach(botao => {
  botao.addEventListener("click", () => {
    abaInfoAtual = botao.dataset.aba;

    botoesAbaInfo.forEach(b => {
      const ativa = b === botao;
      b.classList.toggle("ativa", ativa);
      b.setAttribute("aria-selected", String(ativa));
    });

    chaveInfoRenderizada = "";
    atualizarPainelInfo();
  });
});

botoesSeletor.forEach(botao => {
  botao.addEventListener("click", () => {
    botoesSeletor.forEach(b => {
      const ativo = b === botao;
      b.classList.toggle("ativo", ativo);
      b.setAttribute("aria-selected", String(ativo));
    });

    Object.entries(gruposFiltro).forEach(([nome, grupo]) => {
      grupo.hidden = nome !== botao.dataset.filtro;
    });
  });
});

/* ===== HISTÓRICO ===== */
// guarda os últimos Pokémon visualizados, o mais recente primeiro e sem repetir
function registrarHistorico(pokemon) {
  historico = [pokemon, ...historico.filter(p => p.id !== pokemon.id)].slice(0, LIMITE_HISTORICO);
  renderizarHistorico();
}

function renderizarHistorico(mensagemVazia = "Os Pokémon visualizados aparecerão aqui.") {
  listaHistorico.innerHTML = "";

  if (historico.length === 0) {
    const vazio = document.createElement("li");
    vazio.className = "mensagemHistorico";
    vazio.textContent = mensagemVazia;
    listaHistorico.appendChild(vazio);
    return;
  }

  historico.forEach(pokemon => {
    const item = document.createElement("li");

    const card = document.createElement("button");
    card.type = "button";
    card.className = "cardHistorico";
    card.dataset.id = pokemon.id;

    const img = document.createElement("img");
    img.src = pokemon.sprites.front_default;
    img.alt = "";

    const nome = document.createElement("strong");
    nome.textContent = `Nº${String(pokemon.id).padStart(3, "0")} ${pokemon.nome}`;

    const tipos = document.createElement("small");
    tipos.textContent = pokemon.tipo.map(t => t.type.name).join(", ");

    const texto = document.createElement("span");
    texto.className = "textoHistorico";
    texto.appendChild(nome);
    texto.appendChild(tipos);

    card.appendChild(img);
    card.appendChild(texto);

    card.addEventListener("click", () => {
      indiceAtual = pokemons.indexOf(pokemon);
      mostrarDetalhes(pokemon);
      registrarHistorico(pokemon); // sobe para o topo da lista
    });

    item.appendChild(card);
    listaHistorico.appendChild(item);
  });

  marcarSelecionado();
}

botaoLimparHistorico.addEventListener("click", () => {
  historico = [];
  renderizarHistorico("Histórico limpo.");
});

carregarPokemons();