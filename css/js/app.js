
/* =========================================
   SOJOAPP - APLICATIVO DEMONSTRATIVO
   Armazenamento local pelo navegador.
========================================= */

const DB_KEYS = {
    accounts: "sojo_accounts_v1",
    session: "sojo_session_v1",
    chats: "sojo_chats_v1",
    theme: "sojo_theme_v1"
};

const BOTS = [
    {
        id: "bot_1",
        name: "SoJo Assistente",
        username: "sojo_assistente",
        description: "Assistente virtual",
        avatar: "S",
        greeting: "Olá! Sou o assistente do SoJoApp. Como posso ajudar?"
    },
    {
        id: "bot_2",
        name: "Lucas Bot",
        username: "lucas_bot",
        description: "Bot de conversa",
        avatar: "L",
        greeting: "Oi! Eu sou o Lucas Bot. Sobre o que vamos conversar?"
    },
    {
        id: "bot_3",
        name: "Ana Bot",
        username: "ana_bot",
        description: "Bot amigável",
        avatar: "A",
        greeting: "Olá! Tudo bem? Sou a Ana Bot!"
    },
    {
        id: "bot_4",
        name: "Tech Bot",
        username: "tech_bot",
        description: "Tecnologia",
        avatar: "T",
        greeting: "Olá! Sou o Tech Bot. Gosto de conversar sobre tecnologia!"
    }
];

let currentUser = null;
let activeChat = null;
let pendingRegistration = null;
let otpInterval = null;
let chats = {};

/* =========================================
   BANCO LOCAL
========================================= */

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch {
        return fallback;
    }
}

function writeStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function getAccounts() {
    return readStorage(DB_KEYS.accounts, []);
}

function saveAccounts(accounts) {
    writeStorage(DB_KEYS.accounts, accounts);
}

function loadChats() {
    chats = readStorage(DB_KEYS.chats, {});
}

function saveChats() {
    writeStorage(DB_KEYS.chats, chats);
}

function userChatsKey() {
    return currentUser ? currentUser.id : "guest";
}

function getChatKey(id) {
    return userChatsKey() + "__" + id;
}

function getMessages(id) {
    const key = getChatKey(id);
    if (!chats[key]) chats[key] = [];
    return chats[key];
}

/* =========================================
   UTILITÁRIOS
========================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function toast(message) {
    const el = document.getElementById("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast.timeout);
    toast.timeout = setTimeout(() => {
        el.classList.remove("show");
    }, 2800);
}

function randomDigits(length) {
    let result = "";
    for (let i = 0; i < length; i++) {
        result += Math.floor(Math.random() * 10);
    }
    return result;
}

function generateSoJoNumber(countryCode) {
    const accounts = getAccounts();

    let number;
    let attempts = 0;

    do {
        number = countryCode + " " + randomDigits(9);
        attempts++;
    } while (
        accounts.some(account => account.sojoNumber === number) &&
        attempts < 100
    );

    return number;
}

async function hashPassword(password) {
    if (!crypto.subtle) {
        throw new Error("Seu navegador não oferece suporte seguro para esta demonstração.");
    }

    const bytes = new TextEncoder().encode(password);
    const hash = await crypto.subtle.digest("SHA-256", bytes);

    return Array.from(new Uint8Array(hash))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

function formatTime(date) {
    return new Date(date).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function getBot(id) {
    return BOTS.find(bot => bot.id === id);
}

function getContact(id) {
    return getBot(id) ||
        getAccounts().find(account => account.id === id);
}

function setTopActions(show) {
    document.getElementById("topActions").hidden = !show;
}

/* =========================================
   BOAS-VINDAS
========================================= */

function showHome() {
    setTopActions(false);

    app.innerHTML = `
        <section class="card center">
            <div class="hero-art">
                <div class="hero-bubble bubble-one">Olá!</div>
                <div class="hero-phone">
                    <i></i><i></i><i></i><i></i>
                </div>
                <div class="hero-bubble bubble-two">Vamos conversar?</div>
            </div>

            <div class="eyebrow">CONECTE-SE</div>
            <h1>Bem-vindo ao<br><span>SoJoApp</span></h1>
            <p>Mensagens, conversas e conexões em um só lugar.</p>

            <button class="primary full" onclick="showRegister()">
                Continuar
            </button>

            <button class="link" onclick="showLogin()">
                Já tenho uma conta
            </button>
        </section>
    `;
}

function goHome() {
    if (currentUser) showChats();
    else showHome();
}

/* =========================================
   CADASTRO
========================================= */

function showRegister() {
    setTopActions(false);

    app.innerHTML = `
        <section class="card">
            <h2>Criar conta</h2>
            <p>Preencha seus dados para entrar no SoJoApp.</p>

            <div class="field">
                <label>Nome completo</label>
                <input id="regName" maxlength="45" placeholder="Seu nome">
            </div>

            <div class="field">
                <label>Nome de usuário</label>
                <input id="regUsername" maxlength="20" placeholder="seu_usuario">
            </div>

            <div class="field">
                <label>País / código internacional</label>
                <select id="regCountry">
                    <option value="+55">Brasil (+55)</option>
                    <option value="+1">Estados Unidos (+1)</option>
                    <option value="+351">Portugal (+351)</option>
                    <option value="+44">Reino Unido (+44)</option>
                    <option value="+34">Espanha (+34)</option>
                    <option value="+33">França (+33)</option>
                    <option value="+49">Alemanha (+49)</option>
                    <option value="+81">Japão (+81)</option>
                    <option value="+91">Índia (+91)</option>
                    <option value="+54">Argentina (+54)</option>
                    <option value="+52">México (+52)</option>
                    <option value="+39">Itália (+39)</option>
                    <option value="+61">Austrália (+61)</option>
                </select>
            </div>

            <div class="field">
                <label>E-mail</label>
                <input id="regEmail" type="email" placeholder="seu@email.com">
            </div>

            <div class="field">
                <label>Senha</label>
                <input id="regPassword" type="password" placeholder="Mínimo de 8 caracteres">
            </div>

            <div class="field">
                <label>Confirmar senha</label>
                <input id="regConfirm" type="password" placeholder="Repita sua senha">
            </div>

            <button class="primary full" onclick="registerAccount()">
                Criar minha conta
            </button>

            <button class="link" onclick="showLogin()">
                Já tenho uma conta
            </button>
        </section>
    `;
}

async function registerAccount() {
    const name = document.getElementById("regName").value.trim();
    const username = document.getElementById("regUsername").value.trim().toLowerCase();
    const country = document.getElementById("regCountry").value;
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const password = document.getElementById("regPassword").value;
    const confirm = document.getElementById("regConfirm").value;

    if (!name || !username || !email || !password || !confirm) {
        return toast("Preencha todos os campos.");
    }

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
        return toast("Usuário: use 3 a 20 letras, números ou _.");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return toast("Digite um e-mail válido.");
    }

    if (password.length < 8) {
        return toast("A senha precisa ter pelo menos 8 caracteres.");
    }

    if (password !== confirm) {
        return toast("As senhas não coincidem.");
    }

    const accounts = getAccounts();

    if (accounts.some(a => a.email === email)) {
        return toast("Este e-mail já está cadastrado neste navegador.");
    }

    if (accounts.some(a => a.username === username)) {
        return toast("Este nome de usuário já está em uso.");
    }

    const code = randomDigits(6);

    pendingRegistration = {
        id: "user_" + Date.now() + "_" + randomDigits(4),
        name,
        username,
        country,
        email,
        passwordHash: await hashPassword(password),
        sojoNumber: generateSoJoNumber(country),
        code,
        expiresAt: Date.now() + 10 * 60 * 1000
    };

    showVerification();
}

/* =========================================
   VERIFICAÇÃO DEMONSTRATIVA
========================================= */

function showVerification() {
    const pending = pendingRegistration;

    app.innerHTML = `
        <section class="card center">
            <h2>Verifique seu e-mail</h2>
            <p>
                Na versão demonstrativa, o código abaixo é gerado localmente.
                Nenhum e-mail será enviado.
            </p>

            <div class="demo-code">${pending.code}</div>

            <p class="small">Código de demonstração</p>

            <div class="field">
                <label>Digite o código de 6 dígitos</label>
                <input id="verifyInput" maxlength="6"
                    inputmode="numeric" placeholder="000000"
                    class="center">
            </div>

            <p>Expira em <span id="otpTimer" class="countdown">10:00</span></p>

            <button class="primary full" onclick="verifyAccount()">
                Confirmar código
            </button>

            <button class="link" onclick="resendDemoCode()">
                Gerar outro código
            </button>

            <button class="link" onclick="showRegister()">
                Voltar
            </button>
        </section>
    `;

    startOtpTimer();
}

function startOtpTimer() {
    clearInterval(otpInterval);

    otpInterval = setInterval(() => {
        if (!pendingRegistration) {
            clearInterval(otpInterval);
            return;
        }

        const remaining = Math.max(
            0,
            pendingRegistration.expiresAt - Date.now()
        );

        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);

        const timer = document.getElementById("otpTimer");

        if (timer) {
            timer.textContent =
                String(minutes).padStart(2, "0") + ":" +
                String(seconds).padStart(2, "0");
        }

        if (remaining <= 0) {
            clearInterval(otpInterval);
            if (timer) timer.textContent = "Expirado";
        }
    }, 1000);
}

function resendDemoCode() {
    if (!pendingRegistration) return;

    pendingRegistration.code = randomDigits(6);
    pendingRegistration.expiresAt = Date.now() + 600000;

    showVerification();
    toast("Novo código demonstrativo gerado.");
}

function verifyAccount() {
    if (!pendingRegistration) return showRegister();

    const input = document.getElementById("verifyInput").value.trim();

    if (Date.now() > pendingRegistration.expiresAt) {
        return toast("Código expirado. Gere outro.");
    }

    if (input !== pendingRegistration.code) {
        return toast("Código incorreto.");
    }

    const account = {
        id: pendingRegistration.id,
        name: pendingRegistration.name,
        username: pendingRegistration.username,
        country: pendingRegistration.country,
        email: pendingRegistration.email,
        passwordHash: pendingRegistration.passwordHash,
        sojoNumber: pendingRegistration.sojoNumber,
        bio: "Olá! Estou usando o SoJoApp.",
        createdAt: new Date().toISOString()
    };

    const accounts = getAccounts();
    accounts.push(account);
    saveAccounts(accounts);

    currentUser = account;
    writeStorage(DB_KEYS.session, account.id);

    pendingRegistration = null;
    clearInterval(otpInterval);

    showSuccess();
}

function showSuccess() {
    app.innerHTML = `
        <section class="card center">
            <div class="success-circle">
                <svg viewBox="0 0 60 60">
                    <path d="M12 31 L25 43 L49 17"></path>
                </svg>
            </div>
            <h2>Conta criada!</h2>
            <p>Sua conta SoJoApp está pronta.</p>
            <button class="primary full" onclick="showChats()">
                Continuar
            </button>
        </section>
    `;
}

/* =========================================
   LOGIN
========================================= */

function showLogin() {
    setTopActions(false);

    app.innerHTML = `
        <section class="card">
            <h2>Entrar no SoJoApp</h2>
            <p>Use seu e-mail e sua senha.</p>

            <div class="field">
                <label>E-mail</label>
                <input id="loginEmail" type="email" placeholder="seu@email.com">
            </div>

            <div class="field">
                <label>Senha</label>
                <input id="loginPassword" type="password" placeholder="Sua senha">
            </div>

            <button class="primary full" onclick="loginAccount()">
                Entrar
            </button>

            <button class="link" onclick="showRegister()">
                Criar uma conta
            </button>
        </section>
    `;
}

async function loginAccount() {
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
        return toast("Digite seu e-mail e sua senha.");
    }

    const accounts = getAccounts();
    const account = accounts.find(a => a.email === email);

    if (!account) return toast("Conta não encontrada.");

    const passwordHash = await hashPassword(password);

    if (passwordHash !== account.passwordHash) {
        return toast("Senha incorreta.");
    }

    currentUser = account;
    writeStorage(DB_KEYS.session, account.id);
    showChats();
}

/* =========================================
   PERFIL
========================================= */

function showProfile() {
    if (!currentUser) return showLogin();

    setTopActions(true);

    app.innerHTML = `
        <section class="card">
            <div class="center">
                <div class="avatar" style="width:78px;height:78px;margin:auto;font-size:28px">
                    ${escapeHTML(currentUser.name.charAt(0).toUpperCase())}
                </div>
                <h2>${escapeHTML(currentUser.name)}</h2>
                <p>@${escapeHTML(currentUser.username)}</p>
            </div>

            <div class="profile-data">
                <small>Seu número SoJo</small>
                <strong>${escapeHTML(currentUser.sojoNumber)}</strong>
            </div>

            <div class="profile-data">
                <small>E-mail</small>
                <strong>${escapeHTML(currentUser.email)}</strong>
            </div>

            <div class="profile-data">
                <small>Biografia</small>
                <strong>${escapeHTML(currentUser.bio || "")}</strong>
            </div>

            <button class="primary full" onclick="editProfile()">
                Editar perfil
            </button>

            <button class="link" onclick="showChats()">
                Voltar às conversas
            </button>
        </section>
    `;
}

function editProfile() {
    app.innerHTML = `
        <section class="card">
            <h2>Editar perfil</h2>

            <div class="field">
                <label>Nome</label>
                <input id="editName" maxlength="45"
                    value="${escapeHTML(currentUser.name)}">
            </div>

            <div class="field">
                <label>Biografia</label>
                <textarea id="editBio" maxlength="120"
                    rows="3">${escapeHTML(currentUser.bio || "")}</textarea>
            </div>

            <button class="primary full" onclick="saveProfile()">
                Salvar alterações
            </button>

            <button class="link" onclick="showProfile()">
                Cancelar
            </button>
        </section>
    `;
}

function saveProfile() {
    const name = document.getElementById("editName").value.trim();
    const bio = document.getElementById("editBio").value.trim();

    if (!name) return toast("Digite seu nome.");

    const accounts = getAccounts();
    const index = accounts.findIndex(a => a.id === currentUser.id);

    if (index < 0) return toast("Conta não encontrada.");

    accounts[index].name = name;
    accounts[index].bio = bio;

    saveAccounts(accounts);
    currentUser = accounts[index];

    toast("Perfil atualizado.");
    showProfile();
}

/* =========================================
   LISTA DE CONVERSAS
========================================= */

function showChats() {
    if (!currentUser) return showHome();

    setTopActions(true);
    loadChats();

    app.innerHTML = `
        <section class="chat-layout" id="chatLayout">
            <aside class="sidebar">
                <div class="side-head">
                    <strong>Conversas</strong>
                    <button class="primary" onclick="showNewChat()">+</button>
                </div>

                <input class="search" id="chatSearch"
                    placeholder="Pesquisar..."
                    oninput="filterChats()">

                <div id="chatList"></div>
            </aside>

            <section class="chat-panel">
                <div class="chat-head" id="chatHead">
                    <strong>SoJoApp</strong>
                </div>

                <div class="messages" id="messages">
                    <div class="empty">
                        Selecione uma conversa para começar.
                    </div>
                </div>

                <form class="composer" onsubmit="sendMessage(event)">
                    <input id="messageInput"
                        placeholder="Digite uma mensagem..."
                        autocomplete="off">
                    <button type="submit">➤</button>
                </form>
            </section>
        </section>
    `;

    renderChatList();
}

function renderChatList(filter = "") {
    const list = document.getElementById("chatList");
    if (!list) return;

    const allContacts = [
        ...BOTS,
        ...getAccounts().filter(a => a.id !== currentUser.id)
    ];

    const filtered = allContacts.filter(contact => {
        const name = (contact.name || "").toLowerCase();
        const username = (contact.username || "").toLowerCase();

        return name.includes(filter) || username.includes(filter);
    });

    if (!filtered.length) {
        list.innerHTML = '<div class="empty">Nenhuma conversa encontrada.</div>';
        return;
    }

    list.innerHTML = filtered.map(contact => {
        const messages = getMessages(contact.id);
        const last = messages[messages.length - 1];

        return `
            <button class="user-item" onclick="openChat('${contact.id}')">
                <div class="avatar">
                    ${escapeHTML(contact.avatar || contact.name.charAt(0).toUpperCase())}
                </div>
                <div class="user-info">
                    <strong>${escapeHTML(contact.name)}</strong>
                    <small>${escapeHTML(last ? last.text : contact.description || "Começar conversa")}</small>
                </div>
            </button>
        `;
    }).join("");
}

function filterChats() {
    const value = document.getElementById("chatSearch").value.toLowerCase();
    renderChatList(value);
}

/* =========================================
   NOVA CONVERSA / PESQUISA
========================================= */

function showNewChat() {
    app.innerHTML = `
        <section class="card">
            <h2>Nova conversa</h2>
            <p>Pesquise bots ou contas salvas neste mesmo navegador.</p>

            <div class="field">
                <label>Nome ou usuário</label>
                <input id="newChatSearch" placeholder="Exemplo: ana_bot">
            </div>

            <button class="primary full" onclick="searchContacts()">
                Pesquisar
            </button>

            <div id="newChatResults"></div>

            <button class="link" onclick="showChats()">Voltar</button>
        </section>
    `;
}

function searchContacts() {
    const value = document.getElementById("newChatSearch")
        .value.trim().toLowerCase();

    const results = document.getElementById("newChatResults");

    if (!value) return toast("Digite algo para pesquisar.");

    const contacts = [
        ...BOTS,
        ...getAccounts().filter(a => a.id !== currentUser.id)
    ];

    const found = contacts.filter(c =>
        c.name.toLowerCase().includes(value) ||
        c.username.toLowerCase().includes(value) ||
        (c.sojoNumber || "").includes(value)
    );

    if (!found.length) {
        results.innerHTML = '<div class="empty">Nenhuma conta encontrada neste navegador.</div>';
        return;
    }

    results.innerHTML = found.map(c => `
        <button class="user-item" onclick="openChat('${c.id}')">
            <div class="avatar">${escapeHTML(c.avatar || c.name[0])}</div>
            <div class="user-info">
                <strong>${escapeHTML(c.name)}</strong>
                <small>@${escapeHTML(c.username)}</small>
            </div>
        </button>
    `).join("");
}

/* =========================================
   ABRIR CONVERSA
========================================= */

function openChat(contactId) {
    const contact = getContact(contactId);
    if (!contact) return toast("Contato não encontrado.");

    activeChat = contactId;

    const layout = document.getElementById("chatLayout");
    if (layout) layout.classList.add("chat-open");

    const head = document.getElementById("chatHead");

    if (head) {
        head.innerHTML = `
            <button class="link" onclick="showChats()">←</button>
            <strong>${escapeHTML(contact.name)}</strong>
            <small>${escapeHTML(contact.username)}</small>
        `;
    }

    renderMessages();
}

/* =========================================
   MENSAGENS
========================================= */

function renderMessages() {
    const box = document.getElementById("messages");
    if (!box || !activeChat) return;

    const messages = getMessages(activeChat);

    if (!messages.length) {
        box.innerHTML = '<div class="empty">Envie a primeira mensagem!</div>';
        return;
    }

    box.innerHTML = messages.map(message => `
        <div class="message ${message.sender === "me" ? "mine" : ""}">
            ${escapeHTML(message.text)}
            <small>${formatTime(message.time)} ${message.sender === "me" ? "✓" : ""}</small>
        </div>
    `).join("");

    box.scrollTop = box.scrollHeight;
}

function sendMessage(event) {
    event.preventDefault();

    if (!activeChat) return toast("Escolha uma conversa.");

    const input = document.getElementById("messageInput");
    const text = input.value.trim();

    if (!text) return;

    const messages = getMessages(activeChat);

    messages.push({
        sender: "me",
        text,
        time: new Date().toISOString()
    });

    saveChats();
    input.value = "";

    renderMessages();
    renderChatList();

    if (getBot(activeChat)) {
        setTimeout(() => botReply(activeChat, text), 700);
    }
}

/* =========================================
   RESPOSTAS DOS 4 BOTS
========================================= */

function botReply(botId, userMessage) {
    if (activeChat !== botId) return;

    const bot = getBot(botId);
    if (!bot) return;

    const text = userMessage.toLowerCase();
    let reply = "";

    if (botId === "bot_1") {
        if (text.includes("oi") || text.includes("olá")) {
            reply = "Olá! Que bom conversar com você. Como posso ajudar?";
        } else if (text.includes("sojo")) {
            reply = "O SoJoApp é um projeto de mensagens com perfis e conversas.";
        } else if (text.includes("ajuda")) {
            reply = "Posso conversar com você e ajudar a testar o aplicativo!";
        } else {
            reply = "Entendi! Conte-me mais sobre isso.";
        }
    }

    if (botId === "bot_2") {
        const replies = [
            "Legal! Me conte mais.",
            "Entendi! O que aconteceu depois?",
            "Isso parece interessante!",
            "Haha, boa conversa! Qual é o próximo assunto?",
            "Estou aqui para conversar!"
        ];
        reply = replies[Math.floor(Math.random() * replies.length)];
    }

    if (botId === "bot_3") {
        if (text.includes("tudo bem")) {
            reply = "Estou bem! Obrigada por perguntar. E você?";
        } else if (text.includes("nome")) {
            reply = "Meu nome é Ana Bot! Prazer em conhecer você.";
        } else {
            reply = "Que legal! Me conta mais sobre isso.";
        }
    }

    if (botId === "bot_4") {
        if (text.includes("html")) {
            reply = "HTML é usado para estruturar páginas da web!";
        } else if (text.includes("javascript") || text.includes("js")) {
            reply = "JavaScript permite adicionar interatividade aos sites.";
        } else if (text.includes("godot")) {
            reply = "Godot é uma engine muito interessante para criar jogos!";
        } else {
            reply = "Gosto de tecnologia! Você está criando algum projeto?";
        }
    }

    const messages = getMessages(botId);

    messages.push({
        sender: "bot",
        text: reply,
        time: new Date().toISOString()
    });

    saveChats();

    if (activeChat === botId) renderMessages();
    renderChatList();
}

/* =========================================
   CONFIGURAÇÕES
========================================= */

function showSettings() {
    setTopActions(true);

    app.innerHTML = `
        <section class="card">
            <h2>Configurações</h2>

            <div class="field">
                <label>Aparência</label>
                <select id="themeSelect" onchange="changeTheme(this.value)">
                    <option value="dark">Escuro</option>
                    <option value="light">Claro</option>
                </select>
            </div>

            <button class="secondary full" onclick="showProfile()">
                Meu perfil
            </button>

            <button class="secondary full" onclick="showChats()">
                Conversas
            </button>

            <button class="danger full" onclick="logout()">
                Sair da conta
            </button>

            <p class="small center">
                SoJoApp — versão demonstrativa.
            </p>
        </section>
    `;

    document.getElementById("themeSelect").value =
        localStorage.getItem(DB_KEYS.theme) || "dark";
}

function changeTheme(theme) {
    document.body.classList.toggle("light", theme === "light");
    localStorage.setItem(DB_KEYS.theme, theme);
}

/* =========================================
   SAIR E INICIAR
========================================= */

function logout() {
    currentUser = null;
    activeChat = null;

    localStorage.removeItem(DB_KEYS.session);

    showHome();
    toast("Você saiu da sua conta.");
}

function init() {
    loadChats();

    const theme = localStorage.getItem(DB_KEYS.theme) || "dark";
    changeTheme(theme);

    const sessionId = localStorage.getItem(DB_KEYS.session);

    if (sessionId) {
        currentUser = getAccounts().find(a => a.id === sessionId) || null;
    }

    if (currentUser) {
        showChats();
    } else {
        showHome();
    }
}

init();
