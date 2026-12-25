import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

let auth;
let db;

async function initFirebase() {
    try {
        const response = await fetch('/api/config');

        if (!response.ok) {
            throw new Error('Ошибка получения конфигурации');
        }

        const firebaseConfig = await response.json();

        const app = initializeApp(firebaseConfig);

        auth = getAuth(app);
        db = getFirestore(app);

    } catch (error) {
        console.error('Ошибка подключения Firebase:', error);
        throw error;
    }
}

export { auth, db, initFirebase };