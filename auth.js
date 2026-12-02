
const USERS_KEY = "kuberAccounts";
const SESSION_KEY = "kuberUser";

let authMode = "login";

const overlay = document.getElementById("loginOverlay");
const authForm = document.getElementById("authForm");
const errorMessage = document.getElementById("errorMessage");

function getUsers() {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
}

function getSession() {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
}

function openLogin() {
    authMode = "login";
    updateFormMode();
    overlay.hidden = false;
}

function closeLogin() {
    overlay.hidden = true;
    errorMessage.textContent = "";
}

function updateFormMode() {
    const signup = authMode === "signup";

    document.getElementById("formTitle").textContent =
        signup ? "Create your Kuber account" : "Welcome to Kuber";

    document.getElementById("formSubtitle").textContent =
        signup ? "Create an account to continue." : "Sign in to your account.";

    document.getElementById("nameField").hidden = !signup;
    document.getElementById("fullName").required = signup;

    document.getElementById("submitButton").textContent =
        signup ? "Create Account" : "Sign In";

    document.getElementById("switchText").textContent =
        signup ? "Already have an account?" : "Don't have an account?";

    document.getElementById("switchMode").textContent =
        signup ? "Sign In" : "Create Account";

    errorMessage.textContent = "";
}

document.getElementById("switchMode").addEventListener("click", () => {
    authMode = authMode === "login" ? "signup" : "login";
    updateFormMode();
});

authForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const users = getUsers();

    if (authMode === "signup") {
        const name = document.getElementById("fullName").value.trim();

        if (!name) {
            errorMessage.textContent = "Please enter your name.";
            return;
        }

        if (users[email]) {
            errorMessage.textContent = "An account with this email already exists.";
            return;
        }

        users[email] = { name, password };

        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } else {
        if (!users[email] || users[email].password !== password) {
            errorMessage.textContent = "Incorrect email or password.";
            return;
        }
    }

    const user = {
        name: users[email].name,
        email: email
    };

    localStorage.setItem(SESSION_KEY, JSON.stringify(user));

    closeLogin();
    window.location.href = "workspace.html";
});

function logout() {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = "index.html";
}

function updatePage() {
    const user = getSession();

    const loginButton = document.getElementById("loginButton");
    const logoutButton = document.getElementById("logoutButton");

    if (loginButton) loginButton.hidden = !!user;
    if (logoutButton) logoutButton.hidden = !user;

    const welcome = document.getElementById("welcomeMessage");

    if (welcome) {
        welcome.textContent = user ? "Welcome, " + user.name + "!" : "";
    }
}

updatePage();

