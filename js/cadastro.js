async function verificarUsuarioLogado() {
  const {
    data: { session },
  } = await supabaseClient.auth.getSession();

  if (session) {
    window.location.href = "dashboard.html";
  }
}

verificarUsuarioLogado();

const form = document.getElementById("cadastro-form");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const nome = document.getElementById("nome").value;

  const email = document.getElementById("email").value;

  const senha = document.getElementById("senha").value;

  const tipo = document.getElementById("tipo").value;

  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password: senha,
  });

  if (error) {
    alert(error.message);
    return;
  }

  const user = data.user;

  const { error: insertError } = await supabaseClient.from("usuarios").insert([
    {
      id: user.id,
      nome,
      tipo,
    },
  ]);

  if (insertError) {
    alert(insertError.message);
    return;
  }

  const { error: loginError } = await supabaseClient.auth.signInWithPassword({
    email,
    password: senha,
  });

  if (loginError) {
    alert(loginError.message);
    return;
  }

  window.location.href = "dashboard.html";
});

const toggleSenha = document.getElementById("toggle-senha");

const inputSenha = document.getElementById("senha");

toggleSenha.addEventListener("click", () => {
  const mostrando = inputSenha.type === "text";

  inputSenha.type = mostrando ? "password" : "text";

  toggleSenha.innerHTML = mostrando
    ? '<i data-lucide="eye"></i>'
    : '<i data-lucide="eye-off"></i>';

  lucide.createIcons();
});
