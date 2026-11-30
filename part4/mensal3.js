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

const pokemons = [];
let favoritos = carregarFavoritos();   
let indiceAtual = 0;                   
let shinyAtivo = false;
let tipoSelecionado = "all";
let letraSelecionada = "all";
let raridadeSelecionada = "all";
let abaAtual = "todos";                
let listaVisivel = [];                

function estruturarPokemon(d, especie) {
  return {
    id: d.id,
    nome: d.name,
    raridade: classificarRaridade(especie),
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
    img.alt = pokemon.nome;
    card.appendChild(img);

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

  listaPokemons.querySelectorAll(".cardPokemon").forEach(card => {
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
  estatisticas.appendChild(imgEstatisticas);
  estatisticas.appendChild(barrasStatus);

  atualizarBotaoFavoritar(pokemon);
  marcarSelecionado();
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

carregarPokemons();