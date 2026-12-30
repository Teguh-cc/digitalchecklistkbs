// Generate contoh formulir Excel untuk menguji fitur Import Form (.xlsx)
const XLSX = require("xlsx");
const fs = require("fs");
fs.mkdirSync("sample-form", { recursive: true });

const rows = [
  ["Nama Formulir", "Pemeriksaan Kebersihan Area Dapur Pasien"],
  ["No Dok", "FTM/KBS/005", "Revisi", "01"],
  ["Tanggal Efektif", "2026-01-01", "Halaman", "Hal 1 / 1"],
  [],
  ["No", "Item Pemeriksaan", "Standar", "Suhu (°C)", "Jam", "Keterangan"],
  [1, "Lantai & Saluran Air", "Bersih, tidak ada genangan", "", "07:00", ""],
  [2, "Meja Persiapan Makanan", "Bersih & steril", "", "07:00", ""],
  [3, "Suhu Chiller", "2 - 5 °C", 4, "07:00", "Sesuai"],
  [4, "Peralatan Masak", "Bersih", "", "07:00", ""],
  [],
  ["Keterangan: ✓ = Bersih / Sesuai Standar | X = Kotor / Tidak Sesuai"],
  ["Frekuensi 1/H = sekali sehari. Standar suhu chiller 2-5°C. Wajib ditandatangani Petugas & Supervisor."],
];

const ws = XLSX.utils.aoa_to_sheet(rows);
ws["!cols"] = [{ wch: 8 }, { wch: 34 }, { wch: 28 }, { wch: 12 }, { wch: 10 }, { wch: 20 }];
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, "Form Dapur Pasien");
XLSX.writeFile(wb, "sample-form/FTM - Area Dapur Pasien.xlsx");
console.log("Created sample-form/FTM - Area Dapur Pasien.xlsx");
