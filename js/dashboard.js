const dataInicio = document.getElementById("data-inicio");
const dataFim = document.getElementById("data-fim");

let usuario = null;
let tipoUsuario = null;
let tarefas = [];

let graficoStatus = null;
let graficoMensal = null;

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
  await carregarDashboard();
}

async function carregarInfosUsuario() {
  const { data, error } = await supabaseClient
    .from("usuarios")
    .select("*")
    .eq("id", usuario.id)
    .single();

  if (error || !data) return;

  tipoUsuario = data.tipo;

  document.getElementById("usuario-nome").innerText = data.nome || "";

  document.getElementById("usuario-tipo").innerText =
    data.tipo === "coordenador" ? "Coordenador" : "Estudante";

  const iniciais = (data.nome || "")
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  document.getElementById("usuario-iniciais").innerText = iniciais;

  // DADOS MOBILE
  const nomeMobile = document.getElementById("usuario-nome-mobile");
  const tipoMobile = document.getElementById("usuario-tipo-mobile");
  const iniciaisMobile = document.getElementById("usuario-iniciais-mobile");

  if (nomeMobile) nomeMobile.innerText = data.nome || "";

  if (tipoMobile) {
    tipoMobile.innerText =
      data.tipo === "coordenador" ? "Coordenador" : "Estudante";
  }

  if (iniciaisMobile) {
    iniciaisMobile.innerText = iniciais;
  }

  // MENUS DESKTOP
  document.getElementById("menu-cadastrar").style.display =
    data.tipo === "estudante" ? "block" : "none";

  document.getElementById("menu-validar").style.display =
    data.tipo === "coordenador" ? "block" : "none";

  // MENUS MOBILE
  const menuCadastrarMobile = document.getElementById("menu-cadastrar-mobile");

  const menuValidarMobile = document.getElementById("menu-validar-mobile");

  if (menuCadastrarMobile) {
    menuCadastrarMobile.style.display =
      data.tipo === "estudante" ? "block" : "none";
  }

  if (menuValidarMobile) {
    menuValidarMobile.style.display =
      data.tipo === "coordenador" ? "block" : "none";
  }
}

async function carregarDashboard() {
  let query = supabaseClient.from("atividades").select("*");

  if (tipoUsuario === "estudante") {
    query = query.eq("usuario_id", usuario.id);
  }

  const { data, error } = await query;

  if (error || !data) return;

  tarefas = data;
  aplicarFiltros();
}

function aplicarFiltros() {
  let filtradas = [...(tarefas || [])];

  const inicio = dataInicio.value;
  const fim = dataFim.value;

  if (inicio) {
    filtradas = filtradas.filter(
      (t) => t.data_atividade && t.data_atividade >= inicio,
    );
  }

  if (fim) {
    filtradas = filtradas.filter(
      (t) => t.data_atividade && t.data_atividade <= fim,
    );
  }

  atualizarCards(filtradas);
  renderizarGraficos(filtradas);
}

function atualizarCards(lista) {
  document.getElementById("total-tarefas").innerText = lista.length;

  const aprovadas = lista.filter((t) => t.status === "APROVADA").length;
  const pendentes = lista.filter((t) => t.status === "PENDENTE").length;
  const recusadas = lista.filter((t) => t.status === "RECUSADA").length;

  document.getElementById("total-aprovadas").innerText = aprovadas;
  document.getElementById("total-pendentes").innerText = pendentes;
  document.getElementById("total-recusadas").innerText = recusadas;

  const totalHoras = lista.reduce((acc, t) => {
    if (t.status !== "APROVADA") return acc;

    const horas = Number(t.carga_horaria) || 0;
    return acc + horas;
  }, 0);

  document.getElementById("total-horas").innerText = totalHoras + "h";
}

function renderizarGraficos(lista) {
  const aprovadas = lista.filter((t) => t.status === "APROVADA").length;
  const pendentes = lista.filter((t) => t.status === "PENDENTE").length;
  const recusadas = lista.filter((t) => t.status === "RECUSADA").length;

  if (graficoStatus) graficoStatus.destroy();

  graficoStatus = new Chart(document.getElementById("grafico-status"), {
    type: "bar",
    data: {
      labels: ["Aprovadas", "Pendentes", "Recusadas"],
      datasets: [
        {
          label: "Atividades",
          data: [aprovadas, pendentes, recusadas],
          backgroundColor: ["#198754", "#ffc107", "#dc3545"],
          borderRadius: 8,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: { beginAtZero: true },
      },
    },
  });

  const meses = {};

  lista.forEach((tarefa) => {
    if (!tarefa.data_atividade) return;

    const data = new Date(tarefa.data_atividade);
    if (isNaN(data)) return;

    const chave = data.toLocaleDateString("pt-BR", {
      month: "short",
      year: "numeric",
    });

    meses[chave] = (meses[chave] || 0) + 1;
  });

  const labelsMeses = Object.keys(meses);
  const valoresMeses = Object.values(meses);

  if (graficoMensal) graficoMensal.destroy();

  graficoMensal = new Chart(document.getElementById("grafico-mensal"), {
    type: "bar",
    data: {
      labels: labelsMeses,
      datasets: [
        {
          label: "Atividades por mês",
          data: valoresMeses,
          backgroundColor: "#0d6efd",
          borderRadius: 8,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
      },
      scales: {
        y: { beginAtZero: true },
      },
    },
  });
}

document.getElementById("limpar-filtros").addEventListener("click", () => {
  dataInicio.value = "";
  dataFim.value = "";
  aplicarFiltros();
});

dataInicio.addEventListener("change", aplicarFiltros);
dataFim.addEventListener("change", aplicarFiltros);

async function logout() {
  await supabaseClient.auth.signOut();
  window.location.href = "login.html";
}

document.getElementById("logout-btn").addEventListener("click", logout);

const logoutMobile = document.getElementById("logout-btn-mobile");

if (logoutMobile) {
  logoutMobile.addEventListener("click", logout);
}
verificarUsuario();
