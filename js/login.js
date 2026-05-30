async function verificarUsuarioLogado() {
  const {
    data: { session },
  } = await supabaseClient.auth.getSession();

  if (session) {
    window.location.href = "dashboard.html";
  }
}

function mostrarErro(mensagem) {
  document.getElementById("toast-message").innerText = mensagem;

  const toastElement = document.getElementById("error-toast");

  const toast = new bootstrap.Toast(toastElement);

  toast.show();
}

verificarUsuarioLogado();

const form = document.getElementById("login-form");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value;

  const senha = document.getElementById("senha").value;

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password: senha,
  });

  if (error) {
    let mensagem = "Erro ao fazer login.";

    if (error.message.includes("Invalid login credentials")) {
      mensagem = "Email ou senha inválidos.";
    }

    if (error.message.includes("Email not confirmed")) {
      mensagem = "Seu email ainda não foi confirmado.";
    }

    if (error.message.includes("Too many requests")) {
      mensagem = "Muitas tentativas. Tente novamente mais tarde.";
    }

    mostrarErro(mensagem);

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

lucide.createIcons();
