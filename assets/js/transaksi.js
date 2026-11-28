import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
    collection,
    onSnapshot,
    query,
    orderBy,
    deleteDoc,
    doc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";


const transactionList = document.getElementById("transactionList");

const searchInput = document.getElementById("searchTransaction");

const filterInput = document.getElementById("filterTransaction");

const logoutButton = document.getElementById("logoutButton");

const transactionMessage = document.getElementById("transactionMessage");


let currentUser = null;

let allTransactions = [];


// FORMAT RUPIAH

function formatRupiah(angka) {

    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(angka);

}


// LOGOUT

logoutButton.addEventListener("click", async () => {

    await signOut(auth);

    window.location.href = "login.html";

});


// CEK LOGIN

onAuthStateChanged(auth, (user) => {

    if (!user) {

        window.location.href = "login.html";

        return;

    }

    currentUser = user;

    loadTransactions();

});


// AMBIL DATA FIRESTORE

function loadTransactions() {

    const transactionRef = collection(
        db,
        "users",
        currentUser.uid,
        "transactions"
    );

    const transactionQuery = query(
        transactionRef,
        orderBy("tanggal", "desc")
    );


    onSnapshot(transactionQuery, (snapshot) => {

        allTransactions = [];

        snapshot.forEach((item) => {

            allTransactions.push({
                id: item.id,
                ...item.data()
            });

        });

        updateSummary();

        displayTransactions();

    }, (error) => {

        console.error(error);

        transactionMessage.textContent =
            "Gagal mengambil data transaksi.";

    });

}


// HITUNG SALDO

function updateSummary() {

    let pemasukan = 0;

    let pengeluaran = 0;


    allTransactions.forEach((data) => {

        if (data.jenis === "pemasukan") {

            pemasukan += Number(data.jumlah);

        } else if (data.jenis === "pengeluaran") {

            pengeluaran += Number(data.jumlah);

        }

    });


    document.getElementById("totalPemasukan").textContent =
        formatRupiah(pemasukan);

    document.getElementById("totalPengeluaran").textContent =
        formatRupiah(pengeluaran);

    document.getElementById("saldoSaatIni").textContent =
        formatRupiah(pemasukan - pengeluaran);

}


// TAMPILKAN DATA

function displayTransactions() {

    transactionList.innerHTML = "";

    const keyword = searchInput.value.toLowerCase();

    const filter = filterInput.value;


    const filteredData = allTransactions.filter((data) => {

        const cocokNama = String(data.keterangan || "")
            .toLowerCase()
            .includes(keyword);

        const cocokJenis =
            filter === "semua" || data.jenis === filter;

        return cocokNama && cocokJenis;

    });


    if (filteredData.length === 0) {

        transactionList.innerHTML = `
            <tr>
                <td colspan="5">
                    Belum ada transaksi ditemukan.
                </td>
            </tr>
        `;

        return;

    }


    filteredData.forEach((data) => {

        const row = document.createElement("tr");


        const tanggal = document.createElement("td");
        tanggal.textContent = data.tanggal;


        const keterangan = document.createElement("td");
        keterangan.textContent = data.keterangan;


        const jenis = document.createElement("td");
        jenis.textContent =
            data.jenis === "pemasukan"
                ? "Pemasukan"
                : "Pengeluaran";


        const jumlah = document.createElement("td");

        jumlah.textContent = formatRupiah(data.jumlah);


        const aksi = document.createElement("td");


        const hapusButton = document.createElement("button");

        hapusButton.textContent = "Hapus";

        hapusButton.className = "button secondary";


        hapusButton.addEventListener("click", () => {

            hapusTransaksi(data.id);

        });


        aksi.appendChild(hapusButton);


        row.appendChild(tanggal);

        row.appendChild(keterangan);

        row.appendChild(jenis);

        row.appendChild(jumlah);

        row.appendChild(aksi);


        transactionList.appendChild(row);

    });

}


// HAPUS TRANSAKSI

async function hapusTransaksi(id) {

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

        transactionMessage.textContent =
            "Transaksi berhasil dihapus.";

    } catch (error) {

        console.error(error);

        transactionMessage.textContent =
            "Gagal menghapus transaksi.";

    }

}


// PENCARIAN

searchInput.addEventListener("input", displayTransactions);


// FILTER

filterInput.addEventListener("change", displayTransactions);