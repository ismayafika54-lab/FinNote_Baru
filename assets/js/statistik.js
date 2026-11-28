import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

import {
    collection,
    onSnapshot,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";


// ELEMENT HTML
const logoutButton = document.getElementById("logoutButton");
const adminNav = document.getElementById("adminNav");

const statPemasukan = document.getElementById("statPemasukan");
const statPengeluaran = document.getElementById("statPengeluaran");
const statSaldo = document.getElementById("statSaldo");

const chartYear = document.getElementById("chartYear");
const chartMessage = document.getElementById("chartMessage");

const canvas = document.getElementById("financialChart");

let financialChart = null;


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
    try {
        await signOut(auth);
        window.location.href = "login.html";
    } catch (error) {
        console.error("Gagal logout:", error);
        alert("Gagal logout. Silakan coba lagi.");
    }
});


// CEK LOGIN
onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.href = "login.html";
        return;
    }

    // CEK ROLE ADMIN
    try {
        const profileRef = doc(db, "users", user.uid);
        const profile = await getDoc(profileRef);

        if (
            profile.exists() &&
            profile.data().role === "admin"
        ) {
            adminNav.style.display = "inline-block";
        }

    } catch (error) {
        console.error("Gagal mengambil profil:", error);
    }

    // AMBIL DATA STATISTIK
    loadStatistics(user.uid);
});


// AMBIL TRANSAKSI DARI FIRESTORE
function loadStatistics(uid) {

    const transactionRef = collection(
        db,
        "users",
        uid,
        "transactions"
    );

    onSnapshot(transactionRef, (snapshot) => {

        let pemasukan = 0;
        let pengeluaran = 0;

        const tahunSekarang = new Date().getFullYear();

        const dataPemasukan = Array(12).fill(0);
        const dataPengeluaran = Array(12).fill(0);

        snapshot.forEach((item) => {

            const data = item.data();

            const jumlah = Number(data.jumlah || 0);

            // HITUNG TOTAL
            if (data.jenis === "pemasukan") {
                pemasukan += jumlah;
            }

            if (data.jenis === "pengeluaran") {
                pengeluaran += jumlah;
            }

            // HITUNG DATA PER BULAN
            if (!data.tanggal) return;

            const tanggal = new Date(data.tanggal + "T00:00:00");

            if (isNaN(tanggal.getTime())) return;

            if (tanggal.getFullYear() === tahunSekarang) {

                const bulan = tanggal.getMonth();

                if (data.jenis === "pemasukan") {
                    dataPemasukan[bulan] += jumlah;
                }

                if (data.jenis === "pengeluaran") {
                    dataPengeluaran[bulan] += jumlah;
                }
            }

        });

        // TAMPILKAN TOTAL
        statPemasukan.textContent = formatRupiah(pemasukan);

        statPengeluaran.textContent = formatRupiah(pengeluaran);

        statSaldo.textContent = formatRupiah(
            pemasukan - pengeluaran
        );

        // TAHUN GRAFIK
        chartYear.textContent =
            "Periode Januari – Desember " + tahunSekarang;

        chartMessage.textContent = "";

        // TAMPILKAN GRAFIK
        tampilkanGrafik(
            dataPemasukan,
            dataPengeluaran
        );

    }, (error) => {

        console.error("Gagal mengambil transaksi:", error);

        chartMessage.textContent =
            "Gagal mengambil data statistik: " + error.message;

    });

}


// TAMPILKAN GRAFIK
function tampilkanGrafik(pemasukan, pengeluaran) {

    if (typeof Chart === "undefined") {

        chartMessage.textContent =
            "Grafik gagal dimuat. Periksa koneksi internet.";

        return;
    }

    if (financialChart) {
        financialChart.destroy();
    }

    financialChart = new Chart(canvas, {

        type: "bar",

        data: {

            labels: [
                "Jan", "Feb", "Mar", "Apr",
                "Mei", "Jun", "Jul", "Agu",
                "Sep", "Okt", "Nov", "Des"
            ],

            datasets: [

                {
                    label: "Pemasukan",
                    data: pemasukan,
                    backgroundColor: "#83CFAE",
                    borderRadius: 7
                },

                {
                    label: "Pengeluaran",
                    data: pengeluaran,
                    backgroundColor: "#F4A6B8",
                    borderRadius: 7
                }

            ]
        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    position: "bottom"
                }

            },

            scales: {

                y: {

                    beginAtZero: true,

                    ticks: {

                        callback: function(value) {

                            return "Rp " +
                                Number(value).toLocaleString("id-ID");

                        }

                    }

                }

            }

        }

    });

}