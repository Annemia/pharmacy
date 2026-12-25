import { auth, db, initFirebase } from './firebase-config.js';

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from 'firebase/auth';

import {
    doc,
    setDoc,
    getDoc
} from 'firebase/firestore';

const form = document.getElementById('authForm');
const email = document.getElementById('email');
const password = document.getElementById('password');
const registerBtn = document.getElementById('registerBtn');
const logoutBtn = document.getElementById('logoutBtn');
const togglePassword = document.getElementById('togglePassword');
const message = document.getElementById('message');

function showMessage(text, isError = true) {
    message.textContent = text;

    message.classList.toggle('text-danger', isError);
    message.classList.toggle('text-primary', !isError);
}

function showError(error) {
    const errors = {
        'auth/invalid-email': 'Некорректная электронная почта',
        'auth/email-already-in-use': 'Пользователь уже существует',
        'auth/weak-password': 'Слишком короткий пароль',
        'auth/invalid-credential': 'Неверная почта или пароль',
        'auth/wrong-password': 'Неверный пароль',
        'auth/user-not-found': 'Пользователь не найден',
        'auth/network-request-failed': 'Ошибка подключения к интернету',
        'auth/too-many-requests': 'Слишком много попыток',
        'permission-denied': 'Нет доступа к базе данных'
    };

    showMessage(errors[error.code] || 'Произошла ошибка');
    console.error(error);
}

async function checkRole(user) {
    try {
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userRef);

        if (userDoc.exists() && userDoc.data().role === 'admin') {
            window.location.href = '/admin.html';
        } else {
            showMessage('Нет доступа. Вы не являетесь администратором');

            form.classList.add('hidden');
            logoutBtn.classList.remove('hidden');
        }
    } catch (error) {
        showError(error);
    }
}

async function register() {
    if (!form.reportValidity()) {
        return;
    }

    try {
        const result = await createUserWithEmailAndPassword(
            auth,
            email.value.trim(),
            password.value
        );

        await setDoc(doc(db, 'users', result.user.uid), {
            email: result.user.email,
            role: 'user'
        });

        await checkRole(result.user);

    } catch (error) {
        showError(error);
    }
}

async function login(event) {
    event.preventDefault();

    if (!form.reportValidity()) {
        return;
    }

    try {
        const result = await signInWithEmailAndPassword(
            auth,
            email.value.trim(),
            password.value
        );

        await checkRole(result.user);

    } catch (error) {
        showError(error);
    }
}

async function logout() {
    try {
        await signOut(auth);

        form.classList.remove('hidden');
        logoutBtn.classList.add('hidden');

        form.reset();
        showMessage('Вы вышли из аккаунта', false);

    } catch (error) {
        showError(error);
    }
}

togglePassword.addEventListener('click', () => {
    const isHidden = password.type === 'password';

    password.type = isHidden ? 'text' : 'password';

    togglePassword.textContent = isHidden
        ? 'Скрыть пароль'
        : 'Показать пароль';
});

async function start() {
    try {
        await initFirebase();

        form.addEventListener('submit', login);
        registerBtn.addEventListener('click', register);
        logoutBtn.addEventListener('click', logout);

        const unsubscribe = onAuthStateChanged(auth, (user) => {
            unsubscribe();

            if (user) {
                checkRole(user);
            }
        });

    } catch (error) {
        showError(error);
    }
}

start();