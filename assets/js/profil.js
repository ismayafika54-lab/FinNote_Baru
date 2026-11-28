import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
    doc,
    getDoc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";


// =====================================
// ELEMENT HTML
// =====================================

const profileForm = document.getElementById("profileForm");

const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");
const profilePhone = document.getElementById("profilePhone");
const profileBirth = document.getElementById("profileBirth");
const profileAddress = document.getElementById("profileAddress");
const profileUID = document.getElementById("profileUID");

const photoInput = document.getElementById("photoInput");
const profilePreview = document.getElementById("profilePreview");

const saveButton = document.getElementById("saveProfile");
const profileMessage = document.getElementById("profileMessage");


// =====================================
// VARIABEL
// =====================================

let currentUser = null;
let selectedPhoto = null;


// =====================================
// LOCAL STORAGE FOTO
// =====================================

function photoKey(uid) {
    return `finnote_profile_photo_${uid}`;
}


// =====================================
// PESAN
// =====================================

function showMessage(message, color = "red") {

    profileMessage.textContent = message;
    profileMessage.style.color = color;

}


// =====================================
// MEMUAT FOTO PROFIL
// =====================================

function loadProfilePhoto(uid) {

    const savedPhoto = localStorage.getItem(photoKey(uid));

    if (savedPhoto) {

        profilePreview.src = savedPhoto;

    } else {

        profilePreview.src = "https://via.placeholder.com/120";

    }

}


// =====================================
// CEK LOGIN DAN AMBIL DATA PROFIL
// =====================================

onAuthStateChanged(auth, async (user) => {

    if (!user) {

        window.location.href = "login.html";
        return;

    }

    currentUser = user;

    profileEmail.value = user.email || "";
    profileUID.value = user.uid;

    // Tampilkan foto yang sudah tersimpan
    loadProfilePhoto(user.uid);

    try {

        const userRef = doc(db, "users", user.uid);

        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {

            const data = userSnap.data();

            profileName.value =
                data.nama || user.displayName || "";

            profilePhone.value =
                data.noTelp || "";

            profileBirth.value =
                data.tanggalLahir || "";

            profileAddress.value =
                data.alamat || "";

        } else {

            profileName.value = user.displayName || "";

        }

    } catch (error) {

        console.error("Gagal memuat profil:", error);

        showMessage("Gagal memuat profil: " + error.message);

    }

});


// =====================================
// MEMILIH FOTO PROFIL
// =====================================

photoInput.addEventListener("change", function () {

    const file = this.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {

        showMessage("File harus berupa gambar.");

        this.value = "";

        return;

    }

    if (file.size > 1024 * 1024) {

        showMessage("Ukuran foto maksimal 1 MB.");

        this.value = "";

        return;

    }

    const reader = new FileReader();

    reader.onload = function (event) {

        selectedPhoto = event.target.result;

        profilePreview.src = selectedPhoto;

        showMessage(
            "Foto berhasil dipilih. Klik Simpan Perubahan.",
            "green"
        );

    };

    reader.onerror = function () {

        showMessage("Gagal membaca foto.");

    };

    reader.readAsDataURL(file);

});


// =====================================
// SIMPAN PERUBAHAN PROFIL
// =====================================

profileForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (!currentUser) {

        showMessage("Pengguna belum terdeteksi.");

        return;

    }

    const nama = profileName.value.trim();

    const noTelp = profilePhone.value.trim();

    const tanggalLahir = profileBirth.value;

    const alamat = profileAddress.value.trim();


    if (nama.length < 2) {

        showMessage("Nama lengkap minimal 2 karakter.");

        return;

    }


    saveButton.disabled = true;

    saveButton.textContent = "Menyimpan...";


    try {

        // SIMPAN FOTO KE LOCAL STORAGE

        if (selectedPhoto) {

            localStorage.setItem(
                photoKey(currentUser.uid),
                selectedPhoto
            );

        }


        // UPDATE NAMA FIREBASE AUTHENTICATION

        await updateProfile(currentUser, {

            displayName: nama

        });


        // SIMPAN DATA KE FIRESTORE

        const userRef = doc(db, "users", currentUser.uid);

        await setDoc(userRef, {

            uid: currentUser.uid,

            nama: nama,

            email: currentUser.email,

            noTelp: noTelp,

            tanggalLahir: tanggalLahir,

            alamat: alamat,

            updatedAt: serverTimestamp()

        }, {

            merge: true

        });


        // TAMPILKAN FOTO TERBARU

        loadProfilePhoto(currentUser.uid);


        selectedPhoto = null;

        photoInput.value = "";


        showMessage(
            "Profil berhasil disimpan!",
            "green"
        );


    } catch (error) {

        console.error("Gagal menyimpan profil:", error);

        showMessage(
            "Gagal menyimpan: " + error.message
        );

    } finally {

        saveButton.disabled = false;

        saveButton.textContent = "Simpan Perubahan";

    }

});