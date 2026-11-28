import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
    collection,
    getDoc,
    getDocs,
    doc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";


const logoutButton = document.getElementById("logoutButton");
const totalUsers = document.getElementById("totalUsers");
const userTableBody = document.getElementById("userTableBody");
const adminSearch = document.getElementById("adminSearch");
const adminMessage = document.getElementById("adminMessage");

let allUsers = [];


// LOGOUT ADMIN

logoutButton.addEventListener("click", async () => {

    try {

        await signOut(auth);

        window.location.href = "login.html";

    } catch (error) {

        console.error(error);
        adminMessage.textContent = "Gagal logout.";

    }

});


// CEK AKSES ADMIN

onAuthStateChanged(auth, async (user) => {

    if (!user) {

        window.location.href = "login.html";
        return;

    }

    try {

        const profile = await getDoc(
            doc(db, "users", user.uid)
        );

        if (!profile.exists() || profile.data().role !== "admin") {

            alert("Halaman ini hanya bisa diakses Admin.");

            window.location.href = "../dashboard.html";
            return;

        }

        loadUsers();

    } catch (error) {

        console.error(error);

        adminMessage.textContent =
            "Gagal memeriksa hak akses Admin.";

    }

});


// AMBIL DATA PENGGUNA

async function loadUsers() {

    try {

        const snapshot = await getDocs(
            collection(db, "users")
        );

        allUsers = [];

        snapshot.forEach((item) => {

            allUsers.push({
                id: item.id,
                ...item.data()
            });

        });

        totalUsers.textContent = allUsers.length;

        displayUsers();

    } catch (error) {

        console.error(error);

        adminMessage.textContent =
            "Gagal mengambil daftar pengguna.";

    }

}


// FORMAT TANGGAL

function formatTanggal(timestamp) {

    if (!timestamp || !timestamp.toDate) {
        return "-";
    }

    return timestamp.toDate().toLocaleDateString("id-ID", {

        day: "numeric",
        month: "long",
        year: "numeric"

    });

}


// TAMPILKAN PENGGUNA

function displayUsers() {

    userTableBody.innerHTML = "";

    const keyword = adminSearch.value.toLowerCase().trim();

    const filteredUsers = allUsers.filter((user) => {

        const nama = String(user.nama || "").toLowerCase();

        const email = String(user.email || "").toLowerCase();

        return nama.includes(keyword) || email.includes(keyword);

    });


    if (filteredUsers.length === 0) {

        userTableBody.innerHTML = `
            <tr>
                <td colspan="5">Pengguna tidak ditemukan.</td>
            </tr>
        `;

        return;

    }


    filteredUsers.forEach((user, index) => {

        const row = document.createElement("tr");

        const values = [
            index + 1,
            user.nama || "-",
            user.email || "-",
            user.role || "user",
            formatTanggal(user.createdAt)
        ];

        values.forEach((value) => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        userTableBody.appendChild(row);

    });

}


// PENCARIAN PENGGUNA

adminSearch.addEventListener("input", displayUsers);