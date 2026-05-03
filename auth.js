// yourfavgenre - Authentication Logic

const authModalOverlay = document.getElementById('auth-modal-overlay');
const closeModalBtn = document.getElementById('close-modal-btn');
const loginFormContainer = document.getElementById('login-form-container');
const signupFormContainer = document.getElementById('signup-form-container');

const navLoginBtn = document.getElementById('nav-login-btn');
const navSignupBtn = document.getElementById('nav-signup-btn');
const logoutBtn = document.getElementById('logout-btn');
const authBtnsDiv = document.getElementById('auth-btns');
const userProfileDiv = document.getElementById('user-profile');
const userNameDisplay = document.getElementById('user-name-display');

const switchToSignup = document.getElementById('switch-to-signup');
const switchToLogin = document.getElementById('switch-to-login');

const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');

// Robust showToast function that works on both pages
window.showToast = function(message, iconClass = "ph-info") {
    const container = document.getElementById("toast-container");
    if (!container) return;
    
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<i class="ph ${iconClass}"></i> <span>${message}</span>`;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add("show");
    }, 10);
    
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Check session
function checkSession() {
    const activeUser = JSON.parse(localStorage.getItem('yourfavgenre_active_user'));
    if (activeUser) {
        authBtnsDiv.classList.add('hidden');
        userProfileDiv.classList.remove('hidden');
        userNameDisplay.textContent = activeUser.name.split(' ')[0]; // Show first name
    } else {
        authBtnsDiv.classList.remove('hidden');
        userProfileDiv.classList.add('hidden');
    }
}

// Open Modal Functions
function openModal(type) {
    authModalOverlay.classList.remove('hidden');
    if (type === 'login') {
        loginFormContainer.classList.remove('hidden');
        signupFormContainer.classList.add('hidden');
    } else {
        loginFormContainer.classList.add('hidden');
        signupFormContainer.classList.remove('hidden');
    }
}

function closeModal() {
    authModalOverlay.classList.add('hidden');
    loginForm.reset();
    signupForm.reset();
}

// Event Listeners
if(navLoginBtn) navLoginBtn.addEventListener('click', () => openModal('login'));
if(navSignupBtn) navSignupBtn.addEventListener('click', () => openModal('signup'));
if(closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
if(authModalOverlay) {
    authModalOverlay.addEventListener('click', (e) => {
        if (e.target === authModalOverlay) closeModal();
    });
}

if(switchToSignup) switchToSignup.addEventListener('click', (e) => {
    e.preventDefault();
    openModal('signup');
});

if(switchToLogin) switchToLogin.addEventListener('click', (e) => {
    e.preventDefault();
    openModal('login');
});

// Auth Logic
if(signupForm) {
    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value.trim();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value;
        const confirmPassword = document.getElementById('signup-confirm-password').value;

        if (password !== confirmPassword) {
            showToast(t("auth_err_mismatch"), "ph-warning-circle");
            return;
        }

        let users = JSON.parse(localStorage.getItem('yourfavgenre_users')) || [];
        
        if (users.some(u => u.email === email)) {
            showToast(t("auth_err_exists"), "ph-warning-circle");
            return;
        }

        const newUser = { name, email, password };
        users.push(newUser);
        localStorage.setItem('yourfavgenre_users', JSON.stringify(users));
        
        // Auto login
        localStorage.setItem('yourfavgenre_active_user', JSON.stringify(newUser));
        showToast(t("auth_suc_signup"), "ph-check-circle");
        
        closeModal();
        checkSession();
    });
}

if(loginForm) {
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        let users = JSON.parse(localStorage.getItem('yourfavgenre_users')) || [];
        const user = users.find(u => u.email === email && u.password === password);

        if (user) {
            localStorage.setItem('yourfavgenre_active_user', JSON.stringify(user));
            showToast(t("auth_suc_login"), "ph-check-circle");
            closeModal();
            checkSession();
        } else {
            showToast(t("auth_err_invalid"), "ph-warning-circle");
        }
    });
}

if(logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('yourfavgenre_active_user');
        showToast(t("auth_suc_logout"), "ph-info");
        checkSession();
    });
}

// Init on load
document.addEventListener('DOMContentLoaded', checkSession);
