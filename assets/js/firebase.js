import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-storage.js";

// Konfigurasi Firebase FinNote
const firebaseConfig = {
    apiKey: "AIzaSyAi03cDKmld-DIBRJ9f-IJOyS3WI2N0JxI",
    authDomain: "finnote-41ec2.firebaseapp.com",
    projectId: "finnote-41ec2",
    storageBucket: "finnote-41ec2.firebasestorage.app",
    messagingSenderId: "659426572596",
    appId: "1:659426572596:web:2651bdfcc4252e80548d61"
};

// Inisialisasi Firebase
const app = initializeApp(firebaseConfig);

// Authentication
export const auth = getAuth(app);

// Firestore
export const db = getFirestore(app);

// Storage
export const storage = getStorage(app);