import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";


// ELEMENT HTML
const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");
const authMessage = document.getElementById("authMessage");


// REGISTER
if (registerForm) {

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const nama = document.getElementById("registerName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const password = document.getElementById("registerPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (password !== confirmPassword) {
            authMessage.textContent = "Password tidak sama.";
            return;
        }

        if (password.length < 6) {
            authMessage.textContent = "Password minimal 6 karakter.";
            return;
        }

        try {

            authMessage.textContent = "Sedang membuat akun...";

            // Membuat akun Authentication
            const userCredential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            const user = userCredential.user;

            // Menyimpan nama pengguna
            await updateProfile(user, {
                displayName: nama
            });

            // Menyimpan data pengguna ke Firestore
            await setDoc(doc(db, "users", user.uid), {

                uid: user.uid,
                nama: nama,
                email: email,
                role: "user",
                createdAt: serverTimestamp()

            });

            alert("Pendaftaran berhasil!");

            window.location.href = "dashboard.html";

        } catch (error) {

            console.error("Register Error:", error);

            if (error.code === "auth/email-already-in-use") {

                authMessage.textContent = "Email sudah digunakan.";

            } else if (error.code === "auth/weak-password") {

                authMessage.textContent = "Password terlalu lemah.";

            } else if (error.code === "auth/invalid-email") {

                authMessage.textContent = "Format email tidak valid.";

            } else {

                authMessage.textContent = "Pendaftaran gagal: " + error.message;

            }

        }

    });

}


// LOGIN
if (loginForm) {

    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        try {

            authMessage.textContent = "Sedang login...";

            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            window.location.href = "dashboard.html";

        } catch (error) {

            console.error("Login Error:", error);

            authMessage.textContent = "Email atau password salah.";

        }

    });

}