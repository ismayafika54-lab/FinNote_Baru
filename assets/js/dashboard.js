import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
    collection,
    addDoc,
    getDocs,
    doc,
    updateDoc,
    deleteDoc,
    getDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";


// =====================================
// ELEMENT HTML
// =====================================

const transactionForm = document.getElementById("transactionForm");

const jenisTransaksi = document.getElementById("jenisTransaksi");
const keterangan = document.getElementById("keterangan");
const jumlah = document.getElementById("jumlah");
const tanggal = document.getElementById("tanggal");

const transactionList = document.getElementById("transactionList");
const editTransactionId = document.getElementById("editTransactionId");

const submitTransaction = document.getElementById("submitTransaction");
const cancelEdit = document.getElementById("cancelEdit");

const searchInput = document.getElementById("searchTransaction");
const filterJenis = document.getElementById("filterTransaction");

const totalPemasukan = document.getElementById("totalPemasukan");
const totalPengeluaran = document.getElementById("totalPengeluaran");
const totalSaldo = document.getElementById("saldoSaatIni");

const logoutButton = document.getElementById("logoutButton");

const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");
const adminNav = document.getElementById("adminNav");

const transactionMessage = document.getElementById("transactionMessage");


// =====================================
// VARIABEL
// =====================================

let currentUser = null;
let transactions = [];


// =====================================
// FORMAT RUPIAH
// =====================================

function formatRupiah(value) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        minimumFractionDigits: 0
    }).format(Number(value) || 0);
}


// =====================================
// FORMAT TANGGAL
// =====================================

function formatTanggal(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}


// =====================================
// MENCEGAH HTML BERBAHAYA
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// =====================================
// PESAN TRANSAKSI
// =====================================

function showMessage(message, color = "red") {
    if (!transactionMessage) return;

    transactionMessage.textContent = message;
    transactionMessage.style.color = color;
}


// =====================================
// REFERENSI COLLECTION
// =====================================

function getTransactionCollection() {
    return collection(
        db,
        "users",
        currentUser.uid,
        "transactions"
    );
}


// =====================================
// CEK LOGIN
// =====================================

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    currentUser = user;

    if (userEmail) {
        userEmail.textContent = user.email || "-";
    }

    if (userName) {
        userName.textContent = user.displayName || "Pengguna";
    }

    await loadUserProfile();
    await loadTransactions();

});


// =====================================
// MEMUAT PROFIL PENGGUNA
// =====================================

async function loadUserProfile() {

    try {
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
            const data = userSnap.data();

            if (userName) {
                userName.textContent =
                    data.nama || currentUser.displayName || "Pengguna";
            }

            if (adminNav && data.role === "admin") {
                adminNav.style.display = "inline-block";
            }
        }

    } catch (error) {
        console.error("Gagal memuat profil pengguna:", error);
    }

}


// =====================================
// MEMUAT TRANSAKSI
// =====================================

async function loadTransactions() {

    try {

        const snapshot = await getDocs(
            getTransactionCollection()
        );

        transactions = snapshot.docs.map(item => ({
            id: item.id,
            ...item.data()
        }));

        transactions.sort((a, b) =>
            String(b.tanggal || "").localeCompare(
                String(a.tanggal || "")
            )
        );

        renderTransactions();
        calculateSummary();

    } catch (error) {

        console.error("Gagal memuat transaksi:", error);

        showMessage(
            "Gagal memuat transaksi: " + error.message
        );

    }

}


// =====================================
// MENAMPILKAN TRANSAKSI
// =====================================

function renderTransactions() {

    if (!transactionList) return;

    const keyword = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    const selectedJenis = filterJenis
        ? filterJenis.value
        : "semua";

    const filtered = transactions.filter(item => {

        const cocokNama = String(item.keterangan || "")
            .toLowerCase()
            .includes(keyword);

        const cocokJenis =
            selectedJenis === "semua" ||
            item.jenis === selectedJenis;

        return cocokNama && cocokJenis;

    });

    if (filtered.length === 0) {

        transactionList.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center;">
                    Belum ada transaksi.
                </td>
            </tr>
        `;

        return;
    }

    transactionList.innerHTML = filtered.map(item => {

        const jenisLabel = item.jenis === "pemasukan"
            ? "Pemasukan"
            : "Pengeluaran";

        return `
            <tr>
                <td>${formatTanggal(item.tanggal)}</td>

                <td>${escapeHTML(item.keterangan)}</td>

                <td>${jenisLabel}</td>

                <td>${formatRupiah(item.jumlah)}</td>

                <td>
                    <button
                        type="button"
                        onclick="editTransaction('${item.id}')">
                        Edit
                    </button>

                    <button
                        type="button"
                        onclick="deleteTransaction('${item.id}')">
                        Hapus
                    </button>
                </td>
            </tr>
        `;

    }).join("");

}


// =====================================
// MENGHITUNG TOTAL KEUANGAN
// =====================================

function calculateSummary() {

    let pemasukan = 0;
    let pengeluaran = 0;

    // Menghitung semua transaksi,
    // tidak terpengaruh pencarian dan filter.

    transactions.forEach(item => {

        const nominal = Number(item.jumlah) || 0;

        if (item.jenis === "pemasukan") {
            pemasukan += nominal;
        }

        if (item.jenis === "pengeluaran") {
            pengeluaran += nominal;
        }

    });

    const saldo = pemasukan - pengeluaran;

    if (totalPemasukan) {
        totalPemasukan.textContent = formatRupiah(pemasukan);
    }

    if (totalPengeluaran) {
        totalPengeluaran.textContent = formatRupiah(pengeluaran);
    }

    if (totalSaldo) {
        totalSaldo.textContent = formatRupiah(saldo);
    }

}


// =====================================
// TAMBAH DAN EDIT TRANSAKSI
// =====================================

transactionForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    if (!currentUser) {
        showMessage("Silakan login terlebih dahulu.");
        return;
    }

    const jenis = jenisTransaksi.value;
    const keteranganValue = keterangan.value.trim();
    const jumlahValue = Number(jumlah.value);
    const tanggalValue = tanggal.value;

    if (!jenis || !keteranganValue || !tanggalValue) {
        showMessage("Semua kolom wajib diisi.");
        return;
    }

    if (!["pemasukan", "pengeluaran"].includes(jenis)) {
        showMessage("Jenis transaksi tidak valid.");
        return;
    }

    if (!Number.isFinite(jumlahValue) || jumlahValue <= 0) {
        showMessage("Jumlah harus lebih dari nol.");
        return;
    }

    const dataTransaksi = {
        uid: currentUser.uid,
        jenis: jenis,
        keterangan: keteranganValue,
        jumlah: jumlahValue,
        tanggal: tanggalValue
    };

    submitTransaction.disabled = true;
    submitTransaction.textContent = "Menyimpan...";

    try {

        if (editTransactionId.value) {

            // MEMPERBARUI TRANSAKSI

            const transactionRef = doc(
                db,
                "users",
                currentUser.uid,
                "transactions",
                editTransactionId.value
            );

            await updateDoc(transactionRef, dataTransaksi);

            showMessage(
                "Transaksi berhasil diperbarui!",
                "green"
            );

        } else {

            // MENAMBAHKAN TRANSAKSI

            await addDoc(
                getTransactionCollection(),
                {
                    ...dataTransaksi,
                    createdAt: serverTimestamp()
                }
            );

            showMessage(
                "Transaksi berhasil ditambahkan!",
                "green"
            );

        }

        transactionForm.reset();
        editTransactionId.value = "";

        submitTransaction.textContent = "Simpan Transaksi";
        cancelEdit.style.display = "none";

        await loadTransactions();

    } catch (error) {

        console.error("Gagal menyimpan transaksi:", error);

        showMessage(
            "Gagal menyimpan transaksi: " + error.message
        );

    } finally {

        submitTransaction.disabled = false;

        if (editTransactionId.value) {
            submitTransaction.textContent = "Perbarui Transaksi";
        } else {
            submitTransaction.textContent = "Simpan Transaksi";
        }

    }

});


// =====================================
// EDIT TRANSAKSI
// =====================================

window.editTransaction = function(id) {

    const item = transactions.find(data => data.id === id);

    if (!item) return;

    jenisTransaksi.value = item.jenis;
    keterangan.value = item.keterangan;
    jumlah.value = item.jumlah;
    tanggal.value = item.tanggal;

    editTransactionId.value = item.id;

    submitTransaction.textContent = "Perbarui Transaksi";

    cancelEdit.style.display = "inline-block";

    showMessage("Silakan ubah data transaksi.");

    transactionForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

};


// =====================================
// BATAL EDIT
// =====================================

cancelEdit.addEventListener("click", function() {

    transactionForm.reset();

    editTransactionId.value = "";

    submitTransaction.textContent = "Simpan Transaksi";

    cancelEdit.style.display = "none";

    showMessage("");

});


// =====================================
// HAPUS TRANSAKSI
// =====================================

window.deleteTransaction = async function(id) {

    const konfirmasi = confirm(
        "Apakah kamu yakin ingin menghapus transaksi ini?"
    );

    if (!konfirmasi) return;

    try {

        await deleteDoc(
            doc(
                db,
                "users",
                currentUser.uid,
                "transactions",
                id
            )
        );

        showMessage(
            "Transaksi berhasil dihapus!",
            "green"
        );

        await loadTransactions();

    } catch (error) {

        console.error("Gagal menghapus transaksi:", error);

        showMessage(
            "Gagal menghapus transaksi: " + error.message
        );

    }

};


// =====================================
// PENCARIAN
// =====================================

if (searchInput) {
    searchInput.addEventListener("input", renderTransactions);
}


// =====================================
// FILTER
// =====================================

if (filterJenis) {
    filterJenis.addEventListener("change", renderTransactions);
}


// =====================================
// LOGOUT
// =====================================

if (logoutButton) {

    logoutButton.addEventListener("click", async function() {

        const konfirmasi = confirm("Yakin ingin logout?");

        if (!konfirmasi) return;

        try {
            await signOut(auth);
            window.location.href = "login.html";
        } catch (error) {
            alert("Gagal logout: " + error.message);
        }

    });

}