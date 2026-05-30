const lista = document.getElementById("lista-tarefas");

const filtroAluno = document.getElementById("filtro-aluno");

const busca = document.getElementById("busca");

const dataInicio = document.getElementById("data-inicio");

const dataFim = document.getElementById("data-fim");

const infoPaginacao = document.getElementById("paginacao-info");

const btnAnterior = document.getElementById("pagina-anterior");

const btnProxima = document.getElementById("proxima-pagina");

let usuario = null;

let tarefas = [];

let paginaAtual = 1;

const itensPorPagina = 20;

async function verificarUsuario() {
  const {
    data: { session },
  } = await supabaseClient.auth.getSession();

  if (!session) {
    window.location.href = "login.html";

    return;
  }

  usuario = session.user;

  await carregarInfosUsuario();

  await carregarAlunos();

  await carregarTarefas();
}

async function carregarInfosUsuario() {
  const { data, error } = await supabaseClient
    .from("usuarios")
    .select("*")
    .eq("id", usuario.id)
    .single();

  if (error) {
    return;
  }

  if (data.tipo !== "coordenador") {
    window.location.href = "dashboard.html";

    return;
  }

  document.getElementById("menu-validar").style.display = "block";

  document.getElementById("usuario-nome").innerText = data.nome;

  document.getElementById("usuario-tipo").innerText = "Coordenador";

  const iniciais = data.nome
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  document.getElementById("usuario-iniciais").innerText = iniciais;

  const menuValidarMobile = document.getElementById("menu-validar-mobile");
  const usuarioNomeMobile = document.getElementById("usuario-nome-mobile");
  const usuarioTipoMobile = document.getElementById("usuario-tipo-mobile");
  const usuarioIniciaisMobile = document.getElementById(
    "usuario-iniciais-mobile",
  );

  if (menuValidarMobile) {
    menuValidarMobile.style.display = "block";
  }

  if (usuarioNomeMobile) {
    usuarioNomeMobile.innerText = data.nome;
  }

  if (usuarioTipoMobile) {
    usuarioTipoMobile.innerText = "Coordenador";
  }

  if (usuarioIniciaisMobile) {
    usuarioIniciaisMobile.innerText = iniciais;
  }
}

async function carregarAlunos() {
  const { data, error } = await supabaseClient
    .from("usuarios")
    .select("*")
    .eq("tipo", "estudante")
    .order("nome");

  if (error) {
    mostrarToast("Erro ao carregar alunos.", "danger");

    return;
  }

  filtroAluno.innerHTML = `
    <option value="">
      Selecione um aluno
    </option>

    <option value="todos">
      Todos os alunos
    </option>
  `;

  data.forEach((aluno) => {
    filtroAluno.innerHTML += `
      <option value="${aluno.id}">
        ${aluno.nome}
      </option>
    `;
  });
}

async function carregarTarefas() {
  const { data, error } = await supabaseClient
    .from("atividades")
    .select(
      `
      *,
      usuarios (
        nome
      )
    `,
    )
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    mostrarToast("Erro ao carregar atividades.", "danger");

    return;
  }

  tarefas = data;

  aplicarFiltros();
}

function aplicarFiltros() {
  const aluno = filtroAluno.value;

  if (aluno === "") {
    lista.innerHTML = `
      <tr>
        <td
          colspan="6"
          class="text-center text-muted py-4"
        >
          Selecione um aluno para visualizar as atividades.
        </td>
      </tr>
    `;

    infoPaginacao.innerText = "";

    btnAnterior.disabled = true;

    btnProxima.disabled = true;

    return;
  }

  let filtradas = [...tarefas];

  const texto = busca.value.toLowerCase();

  const inicio = dataInicio.value;

  const fim = dataFim.value;

  if (aluno !== "todos") {
    filtradas = filtradas.filter((t) => t.usuario_id === aluno);
  }

  if (texto) {
    filtradas = filtradas.filter((t) => t.titulo.toLowerCase().includes(texto));
  }

  if (inicio) {
    filtradas = filtradas.filter((t) => t.data_atividade >= inicio);
  }

  if (fim) {
    filtradas = filtradas.filter((t) => t.data_atividade <= fim);
  }

  renderizar(filtradas);
}

function renderizar(listaTarefas) {
  lista.innerHTML = "";

  if (listaTarefas.length === 0) {
    lista.innerHTML = `
      <tr>
        <td
          colspan="6"
          class="text-center text-muted py-4"
        >
          Nenhuma atividade encontrada.
        </td>
      </tr>
    `;

    infoPaginacao.innerText = "";

    return;
  }

  const inicio = (paginaAtual - 1) * itensPorPagina;

  const fim = inicio + itensPorPagina;

  const tarefasPagina = listaTarefas.slice(inicio, fim);

  tarefasPagina.forEach((tarefa) => {
    lista.innerHTML += `
      <tr>

        <td>
          ${tarefa.usuarios.nome}
        </td>

        <td>
          ${tarefa.titulo}
        </td>

        <td>
          ${new Date(tarefa.data_atividade).toLocaleDateString("pt-BR")}
        </td>

        <td>
          ${tarefa.carga_horaria}h
        </td>

        <td>
          <span class="badge ${
            tarefa.status === "PENDENTE"
              ? "bg-warning text-dark"
              : tarefa.status === "APROVADA"
                ? "bg-success"
                : "bg-danger"
          }">
            ${tarefa.status}
          </span>
        </td>

        <td>

          <div class="dropdown">

            <button
              class="btn btn-sm"
              data-bs-toggle="dropdown"
            >
              <i class="bi bi-three-dots-vertical"></i>
            </button>

            <ul class="dropdown-menu dropdown-menu-end">

              <li>
                <button
                  class="dropdown-item text-success"
                  onclick="aprovar('${tarefa.id}')"
                >
                  Aprovar
                </button>
              </li>

              <li>
                <button
                  class="dropdown-item text-danger"
                  onclick="recusar('${tarefa.id}')"
                >
                  Recusar
                </button>
              </li>

            </ul>

          </div>

        </td>

      </tr>
    `;
  });

  const totalPaginas = Math.ceil(listaTarefas.length / itensPorPagina);

  infoPaginacao.innerText = `
    Página ${paginaAtual} de ${totalPaginas || 1}
  `;

  btnAnterior.disabled = paginaAtual === 1;

  btnProxima.disabled = paginaAtual >= totalPaginas;
}

async function aprovar(id) {
  const { error } = await supabaseClient
    .from("atividades")
    .update({
      status: "APROVADA",
    })
    .eq("id", id);

  if (error) {
    mostrarToast("Erro ao aprovar atividade.", "danger");

    return;
  }

  mostrarToast("Atividade aprovada.");

  carregarTarefas();
}

async function recusar(id) {
  const { error } = await supabaseClient
    .from("atividades")
    .update({
      status: "RECUSADA",
    })
    .eq("id", id);

  if (error) {
    mostrarToast("Erro ao recusar atividade.", "danger");

    return;
  }

  mostrarToast("Atividade recusada.");

  carregarTarefas();
}

function mostrarToast(mensagem, tipo = "success") {
  const toast = document.getElementById("toast");

  toast.classList.remove("text-bg-success", "text-bg-danger");

  toast.classList.add(
    tipo === "success" ? "text-bg-success" : "text-bg-danger",
  );

  document.getElementById("toast-message").innerText = mensagem;

  const bsToast = new bootstrap.Toast(toast);

  bsToast.show();
}

function resetarPaginacao() {
  paginaAtual = 1;

  aplicarFiltros();
}

document.getElementById("logout-btn").addEventListener("click", async () => {
  await supabaseClient.auth.signOut();

  window.location.href = "login.html";
});

const logoutMobile = document.getElementById("logout-btn-mobile");

if (logoutMobile) {
  logoutMobile.addEventListener("click", async () => {
    await supabaseClient.auth.signOut();

    window.location.href = "login.html";
  });
}

document.getElementById("limpar-filtros").addEventListener("click", () => {
  filtroAluno.value = "";

  busca.value = "";

  dataInicio.value = "";

  dataFim.value = "";

  resetarPaginacao();
});

btnAnterior.addEventListener("click", () => {
  if (paginaAtual > 1) {
    paginaAtual--;

    aplicarFiltros();
  }
});

btnProxima.addEventListener("click", () => {
  paginaAtual++;

  aplicarFiltros();
});

filtroAluno.addEventListener("change", resetarPaginacao);

busca.addEventListener("input", resetarPaginacao);

dataInicio.addEventListener("change", resetarPaginacao);

dataFim.addEventListener("change", resetarPaginacao);

verificarUsuario();
