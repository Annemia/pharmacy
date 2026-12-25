import { auth, db, initFirebase } from './firebase-config.js';

import {
    onAuthStateChanged,
    signOut
} from 'firebase/auth';

import {
    collection,
    addDoc,
    getDocs,
    getDoc,
    doc,
    updateDoc,
    deleteDoc
} from 'firebase/firestore';

const adminPanel = document.getElementById('adminPanel');
const accessMessage = document.getElementById('accessMessage');

const form = document.getElementById('medicineForm');
const nameInput = document.getElementById('name');
const manufacturerInput = document.getElementById('manufacturer');
const priceInput = document.getElementById('price');
const expiryDateInput = document.getElementById('expiryDate');

const medicineList = document.getElementById('medicineList');
const formTitle = document.getElementById('formTitle');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const logoutBtn = document.getElementById('logoutBtn');
const message = document.getElementById('message');

let editingId = null;

// Вывод сообщений
function showMessage(text, isError = false) {
    message.textContent = text;

    message.classList.toggle('text-danger', isError);
    message.classList.toggle('text-primary', !isError);
}

// Проверка доступа
async function checkAccess(user) {
    adminPanel.classList.add('hidden');

    try {
        if (!user) {
            window.location.href = '/';
            return;
        }

        const userDoc = await getDoc(
            doc(db, 'users', user.uid)
        );

        if (!userDoc.exists() || userDoc.data().role !== 'admin') {
            accessMessage.textContent = 'Нет доступа. Вы не являетесь администратором';
            accessMessage.classList.remove('hidden');
            return;
        }

        accessMessage.classList.add('hidden');
        adminPanel.classList.remove('hidden');

        await loadMedicines();

    } catch (error) {
        accessMessage.textContent = 'Ошибка проверки доступа';
        accessMessage.classList.remove('hidden');
        console.error(error);
    }
}

// Загрузка препаратов
async function loadMedicines() {
    try {
        const snapshot = await getDocs(
            collection(db, 'medicines')
        );

        medicineList.replaceChildren();

        if (snapshot.empty) {
            const row = medicineList.insertRow();
            const cell = row.insertCell();

            cell.colSpan = 5;
            cell.className = 'p-4 text-center';
            cell.textContent = 'Препараты отсутствуют';

            return;
        }

        snapshot.forEach((document) => {
            renderMedicine(document.id, document.data());
        });

    } catch (error) {
        showMessage('Ошибка загрузки препаратов', true);
        console.error(error);
    }
}

// Создание строки таблицы
function renderMedicine(id, medicine) {
    const row = medicineList.insertRow();

    row.className = 'border-b';

    const values = [
        medicine.name,
        medicine.manufacturer,
        medicine.price,
        medicine.expiryDate
    ];

    values.forEach((value) => {
        const cell = row.insertCell();

        cell.className = 'p-3';
        cell.textContent = value;
    });

    const actions = row.insertCell();
    actions.className = 'p-3';

    const editBtn = document.createElement('button');

    editBtn.textContent = 'Изменить';
    editBtn.className = 'bg-accent text-white px-3 py-2 rounded-lg mr-2 cursor-pointer';

    editBtn.addEventListener('click', () => {
        editMedicine(id, medicine);
    });

    const deleteBtn = document.createElement('button');

    deleteBtn.textContent = 'Удалить';
    deleteBtn.className = 'bg-danger text-white px-3 py-2 rounded-lg cursor-pointer';

    deleteBtn.addEventListener('click', () => {
        removeMedicine(id);
    });

    actions.append(editBtn, deleteBtn);
}

// Добавление и изменение препарата
async function saveMedicine(event) {
    event.preventDefault();

    if (!form.reportValidity()) {
        return;
    }

    const medicine = {
        name: nameInput.value.trim(),
        manufacturer: manufacturerInput.value.trim(),
        price: Number(priceInput.value),
        expiryDate: expiryDateInput.value
    };

    if (
        !medicine.name ||
        !medicine.manufacturer ||
        !Number.isFinite(medicine.price) ||
        medicine.price <= 0 ||
        !medicine.expiryDate
    ) {
        showMessage('Проверьте правильность заполнения полей', true);
        return;
    }

    saveBtn.disabled = true;

    try {
        if (editingId === null) {
            await addDoc(
                collection(db, 'medicines'),
                medicine
            );

            showMessage('Препарат успешно добавлен');

        } else {
            await updateDoc(
                doc(db, 'medicines', editingId),
                medicine
            );

            showMessage('Препарат успешно изменён');
        }

        resetForm();

        await loadMedicines();

    } catch (error) {
        showMessage('Ошибка сохранения препарата', true);
        console.error(error);

    } finally {
        saveBtn.disabled = false;
    }
}

// Переход в режим редактирования
function editMedicine(id, medicine) {
    editingId = id;

    nameInput.value = medicine.name;
    manufacturerInput.value = medicine.manufacturer;
    priceInput.value = medicine.price;
    expiryDateInput.value = medicine.expiryDate;

    formTitle.textContent = 'Редактирование препарата';
    saveBtn.textContent = 'Сохранить';

    cancelBtn.classList.remove('hidden');

    nameInput.focus();
}

// Сброс формы
function resetForm() {
    editingId = null;

    form.reset();

    formTitle.textContent = 'Добавление препарата';
    saveBtn.textContent = 'Добавить';

    cancelBtn.classList.add('hidden');
}

// Удаление препарата
async function removeMedicine(id) {
    if (!confirm('Вы действительно хотите удалить препарат?')) {
        return;
    }

    try {
        await deleteDoc(
            doc(db, 'medicines', id)
        );

        if (editingId === id) {
            resetForm();
        }

        showMessage('Препарат успешно удалён');

        await loadMedicines();

    } catch (error) {
        showMessage('Ошибка удаления препарата', true);
        console.error(error);
    }
}

// Выход из аккаунта
async function logout() {
    try {
        await signOut(auth);

        window.location.href = '/';

    } catch (error) {
        showMessage('Ошибка выхода', true);
        console.error(error);
    }
}

// Запуск приложения
async function start() {
    try {
        await initFirebase();

        form.addEventListener('submit', saveMedicine);
        cancelBtn.addEventListener('click', resetForm);
        logoutBtn.addEventListener('click', logout);

        onAuthStateChanged(auth, checkAccess);

    } catch (error) {
        accessMessage.textContent = 'Ошибка подключения Firebase';
        console.error(error);
    }
}

start();