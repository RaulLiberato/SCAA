const lista = document.getElementById("lista-tarefas");

const form = document.getElementById("form-tarefa");

const busca = document.getElementById("busca");

const dataInicio = document.getElementById("data-inicio");

const dataFim = document.getElementById("data-fim");

const selectTipo = document.getElementById("tipo");

const modal = new bootstrap.Modal(document.getElementById("modalTarefa"));

const modalExcluir = new bootstrap.Modal(
  document.getElementById("modalExcluir"),
);

let tarefaExcluirId = null;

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

  await carregarTipos();

  await carregarTarefas();
}

async function carregarInfosUsuario() {
  const { data, error } = await supabaseClient
    .from("usuarios")
    .select("*")
    .eq("id", usuario.id)
    .single();

  if (error) {
    console.error(error);

    return;
  }

  if (data.tipo !== "estudante") {
    window.location.href = "dashboard.html";

    return;
  }

  document.getElementById("usuario-nome").innerText = data.nome;

  document.getElementById("usuario-tipo").innerText = "Estudante";

  const iniciais = data.nome
    .split(" ")
    .map((nome) => nome[0])
    .slice(0, 2)
    .join("");

  document.getElementById("usuario-iniciais").innerText = iniciais;

  const nomeMobile = document.getElementById("usuario-nome-mobile");
  const tipoMobile = document.getElementById("usuario-tipo-mobile");
  const iniciaisMobile = document.getElementById("usuario-iniciais-mobile");

  if (nomeMobile) nomeMobile.innerText = data.nome;

  if (tipoMobile) tipoMobile.innerText = "Estudante";

  if (iniciaisMobile) iniciaisMobile.innerText = iniciais;
}

async function carregarTipos() {
  const { data, error } = await supabaseClient
    .from("tipos_atividade")
    .select("*")
    .order("nome");

  if (error) {
    mostrarToast("Erro ao carregar tipos.", "danger");

    return;
  }

  selectTipo.innerHTML = `
    <option value="">
      Selecione um tipo
    </option>
  `;

  data.forEach((tipo) => {
    selectTipo.innerHTML += `
      <option value="${tipo.id}">
        ${tipo.nome}
      </option>
    `;
  });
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

async function carregarTarefas() {
  const { data, error } = await supabaseClient
    .from("atividades")
    .select(
      `
      *,
      tipos_atividade:tipo_id (
        id,
        nome
      )
    `,
    )
    .eq("usuario_id", usuario.id)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    console.error(error);

    mostrarToast("Erro ao carregar tarefas.", "danger");

    return;
  }

  tarefas = data;

  aplicarFiltros();
}

function aplicarFiltros() {
  let filtradas = [...tarefas];

  const texto = busca.value.toLowerCase();

  const inicio = dataInicio.value;

  const fim = dataFim.value;

  if (texto) {
    filtradas = filtradas.filter((tarefa) =>
      tarefa.titulo.toLowerCase().includes(texto),
    );
  }

  if (inicio) {
    filtradas = filtradas.filter((tarefa) => tarefa.data_atividade >= inicio);
  }

  if (fim) {
    filtradas = filtradas.filter((tarefa) => tarefa.data_atividade <= fim);
  }

  paginaAtual = 1;

  renderizar(filtradas);
}

function renderizar(listaTarefas) {
  lista.innerHTML = "";

  const inicio = (paginaAtual - 1) * itensPorPagina;

  const fim = inicio + itensPorPagina;

  const paginadas = listaTarefas.slice(inicio, fim);

  if (paginadas.length === 0) {
    lista.innerHTML = `
      <tr>
        <td
          colspan="5"
          class="text-center text-muted py-4"
        >
          Nenhuma tarefa encontrada.
        </td>
      </tr>
    `;

    return;
  }

  paginadas.forEach((tarefa) => {
    lista.innerHTML += `
      <tr>

        <td>

          <div class="fw-semibold">
            ${tarefa.titulo}
          </div>

          <div class="small text-primary fw-semibold">
            ${tarefa.tipos_atividade?.nome || "-"}
          </div>

          <div class="small text-muted">
            ${tarefa.descricao || "Sem descrição."}
          </div>

        </td>

        <td>
          ${formatarData(tarefa.data_atividade)}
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

          ${
            tarefa.status === "PENDENTE"
              ? `
                <div class="dropdown">

                  <button
                    class="btn btn-sm"
                    data-bs-toggle="dropdown"
                  >
                    <i class="bi bi-three-dots-vertical"></i>
                  </button>

                  <ul class="dropdown-menu dropdown-menu-end shadow-sm">

                    <li>
                      <button
                        class="dropdown-item"
                        onclick="editar('${tarefa.id}')"
                      >
                        Editar
                      </button>
                    </li>

                    <li>
                      <button
                        class="dropdown-item text-danger"
                        onclick="excluir('${tarefa.id}')"
                      >
                        Excluir
                      </button>
                    </li>

                  </ul>

                </div>
              `
              : ""
          }

        </td>

      </tr>
    `;
  });

  renderizarPaginacao(listaTarefas.length);
}

function renderizarPaginacao(totalItens) {
  const totalPaginas = Math.ceil(totalItens / itensPorPagina);

  const pagination = document.getElementById("pagination");

  pagination.innerHTML = "";

  for (let i = 1; i <= totalPaginas; i++) {
    pagination.innerHTML += `
      <li class="page-item ${i === paginaAtual ? "active" : ""}">
        <button
          class="page-link"
          onclick="trocarPagina(${i})"
        >
          ${i}
        </button>
      </li>
    `;
  }
}

function trocarPagina(pagina) {
  paginaAtual = pagina;

  aplicarFiltros();
}

function formatarData(data) {
  return new Date(data).toLocaleDateString("pt-BR");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = document.getElementById("tarefa-id").value;

  const payload = {
    usuario_id: usuario.id,

    tipo_id: document.getElementById("tipo").value,

    titulo: document.getElementById("titulo").value,

    descricao: document.getElementById("descricao").value,

    data_atividade: document.getElementById("data").value,

    carga_horaria: Number(document.getElementById("carga").value),
  };

  let response;

  if (id) {
    response = await supabaseClient
      .from("atividades")
      .update(payload)
      .eq("id", id);
  } else {
    response = await supabaseClient.from("atividades").insert(payload);
  }

  if (response.error) {
    console.error(response.error);

    mostrarToast("Erro ao salvar tarefa.", "danger");

    return;
  }

  mostrarToast(
    id ? "Tarefa atualizada com sucesso." : "Tarefa criada com sucesso.",
  );

  form.reset();

  document.getElementById("tarefa-id").value = "";

  modal.hide();

  carregarTarefas();
});

async function editar(id) {
  const { data, error } = await supabaseClient
    .from("atividades")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    mostrarToast("Erro ao carregar tarefa.", "danger");

    return;
  }

  document.getElementById("tarefa-id").value = data.id;

  document.getElementById("tipo").value = data.tipo_id || "";

  document.getElementById("titulo").value = data.titulo;

  document.getElementById("descricao").value = data.descricao || "";

  document.getElementById("data").value = data.data_atividade;

  document.getElementById("carga").value = data.carga_horaria;

  modal.show();
}

function excluir(id) {
  tarefaExcluirId = id;

  modalExcluir.show();
}

document
  .getElementById("confirmar-exclusao")
  .addEventListener("click", async () => {
    if (!tarefaExcluirId) return;

    const { error } = await supabaseClient
      .from("atividades")
      .delete()
      .eq("id", tarefaExcluirId);

    if (error) {
      mostrarToast("Erro ao excluir tarefa.", "danger");

      return;
    }

    modalExcluir.hide();

    mostrarToast("Tarefa removida com sucesso.");

    tarefaExcluirId = null;

    carregarTarefas();
  });

document.getElementById("limpar-filtros").addEventListener("click", () => {
  busca.value = "";

  dataInicio.value = "";

  dataFim.value = "";

  paginaAtual = 1;

  aplicarFiltros();
});

async function logout() {
  await supabaseClient.auth.signOut();

  window.location.href = "login.html";
}

document.getElementById("logout-btn").addEventListener("click", logout);

const logoutMobile = document.getElementById("logout-btn-mobile");

if (logoutMobile) {
  logoutMobile.addEventListener("click", logout);
}

busca.addEventListener("input", aplicarFiltros);

dataInicio.addEventListener("change", aplicarFiltros);

dataFim.addEventListener("change", aplicarFiltros);

verificarUsuario();
