import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://lolxxhtktjnxwibyvhux.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxvbHh4aHRrdGpueHdpYnl2aHV4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc5ODIzMjksImV4cCI6MjA4MzU1ODMyOX0.BOKbaL3KU6aKaDToAJ8UNnb_1wg3_yP8lVx0MSxZCMQ";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- 1. KULLANICI LİSTESİ ---
const KULLANICI_SECENEKLERI = [
    { isim: "Ufuk", mail: "ufukpolat1047@gmail.com" },
    { isim: "Şevval", mail: "yavruturk2400@gmail.com" },
    { isim: "Yigit", mail: "akifveldi@gmail.com" }
];

// HTML ELEMENTLERİ
const app = document.getElementById("app");
const girisEkrani = document.getElementById("giris");
const setPasswordBox = document.getElementById("setPasswordBox");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const newPasswordInput = document.getElementById("newPassword");
const titleInput = document.getElementById("title");
const categoryInput = document.getElementById("category");
const amountInput = document.getElementById("amount");
const noteInput = document.getElementById("note");
const list = document.getElementById("list");
const kiminIcinAlani = document.getElementById("kiminIcinAlani");
const btnSignin = document.getElementById("btnSignin");
const btnSignout = document.getElementById("btnSignout");
const btnAdd = document.getElementById("btnAdd");
const btnRefresh = document.getElementById("btnRefresh");
const dateFilter = document.getElementById("dateFilter");
const loadingSpinner = document.getElementById("loadingSpinner");
const btnSetPassword = document.getElementById("btnSetPassword");
const btnCancelEdit = document.getElementById("btnCancelEdit");

let editingId = null; // Düzenleme modu için ID

// 2. OTURUM YÖNETİMİ
supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
        setPasswordBox.style.display = "block";
        girisEkrani.style.display = "none";
        app.style.display = "none";
    } else if (event === "SIGNED_IN" || session) {
        if (setPasswordBox.style.display === "block") return;
        girisEkrani.style.display = "none";
        app.style.display = "block";

        checkboxlariOlustur();
        getExpenses();
    } else {
        girisEkrani.style.display = "block";
        app.style.display = "none";
    }
});

// --- UI: ÇOKLU SEÇİM KUTULARI ---
function checkboxlariOlustur() {
    if (!kiminIcinAlani) return;

    kiminIcinAlani.innerHTML = "";
    let html = `<div style="margin-bottom:8px; font-weight:bold; font-size:14px; color:#555;">Bu harcamaya kimler dahil?</div>`;

    KULLANICI_SECENEKLERI.forEach(k => {
        html += `
            <label class="radio-item" style="display:inline-flex; align-items:center; margin-right:10px; padding:8px; background:#fff; border:1px solid #ddd; border-radius:6px; cursor:pointer;">
                <input type="checkbox" class="hedef-kisi" value="${k.isim}" style="margin-right:5px; width:16px; height:16px; cursor:pointer;">
                <span>${k.isim}</span>
            </label>
        `;
    });

    kiminIcinAlani.innerHTML = html;
}

btnSignin.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) showToast("Giriş Hatası: " + error.message, "error");
});

btnSignout.addEventListener("click", async () => {
    await supabase.auth.signOut();
    window.location.reload();
});

// 3. VERİ EKLEME / GÜNCELLEME
btnAdd.addEventListener("click", async () => {
    const title = titleInput.value.trim();
    const category = categoryInput.value;
    const amount = amountInput.value.trim();
    let note = noteInput.value.trim();

    if (!title || !amount || !category) { showToast("Başlık, Kategori ve Tutar giriniz.", "warning"); return; }

    const secilenKutular = document.querySelectorAll('.hedef-kisi:checked');
    const secilenIsimler = Array.from(secilenKutular).map(cb => cb.value);

    // Not: Artık zorunlu hedef seçimi yok, boşsa "Herkes" mantığı backend/hesaplama tarafında
    if (secilenIsimler.length === 0) {
        showToast("Lütfen en az 1 kişi seçin.", "warning");
        return;
    }

    const hedefEtiketi = `{${secilenIsimler.join(',')}}`;
    note = note ? `${note} ${hedefEtiketi}` : `${hedefEtiketi}`;

    const { data: { user } } = await supabase.auth.getUser();

    let error = null;

    if (editingId) {
        // GÜNCELLEME İŞLEMİ
        console.log("Updating Expense ID:", editingId);
        const { error: updError } = await supabase
            .from('expenses')
            .update({
                title: title,
                category: category,
                amount: amount,
                note: note
            })
            .eq('id', editingId);

        if (updError) console.error("Update Error:", updError);
        error = updError;
    } else {
        // EKLEME İŞLEMİ
        const { error: insError } = await supabase.from('expenses').insert({
            title: title,
            category: category,
            amount: amount,
            note: note,
            paid_by: user.email
        });
        error = insError;
    }

    if (error) {
        console.error("Operation Error:", error);
        showToast("Hata: " + error.message, "error");
    } else {
        showToast(editingId ? "Harcama güncellendi!" : "Harcama eklendi!", "success");
        resetForm();
        getExpenses();
    }
});

function resetForm() {
    titleInput.value = "";
    categoryInput.value = "";
    amountInput.value = "";
    noteInput.value = "";
    document.querySelectorAll('.hedef-kisi').forEach(cb => cb.checked = false);

    editingId = null;
    btnAdd.textContent = "Kaydet";
    btnAdd.style.background = "linear-gradient(135deg, #43bef6 0%, #2980b9 100%)";
    btnCancelEdit.style.display = "none";
}

btnCancelEdit.addEventListener("click", resetForm);

// --- GLOBAL FONKSİYONLAR ---

// Borç Ödeme Fonksiyonu
window.borcOde = async (borcluIsim, alacakliIsim, maksMiktar) => {
    let girilenMiktar = prompt(`${borcluIsim} -> ${alacakliIsim} kişisine ne kadar ödüyor? (Maks: ${maksMiktar} TL)`, maksMiktar);

    if (girilenMiktar === null || girilenMiktar === "") return;

    girilenMiktar = girilenMiktar.replace(',', '.');
    const sayiGirilen = parseFloat(girilenMiktar);
    const sayiLimit = parseFloat(maksMiktar);

    if (isNaN(sayiGirilen) || sayiGirilen <= 0) {
        showToast("Lütfen geçerli bir sayı girin.", "warning");
        return;
    }

    if (sayiGirilen > sayiLimit) {
        showToast(`Hata: Borçtan fazla ödeme yapamazsınız! (Maks: ${sayiLimit} TL)`, "error");
        return;
    }

    let aciklama = prompt("Açıklama (Opsiyonel):", "Borç Ödemesi");
    if (aciklama === null) aciklama = "Borç Ödemesi";

    const borcluBilgi = KULLANICI_SECENEKLERI.find(k => k.isim === borcluIsim);
    if (!borcluBilgi) { showToast("Kullanıcı hatası.", "error"); return; }

    const { error } = await supabase.from('expenses').insert({
        title: 'Ödeme',
        amount: sayiGirilen,
        paid_by: borcluBilgi.mail,
        note: `${aciklama} {${alacakliIsim}}`
    });

    if (error) showToast("Hata: " + error.message, "error");
    else { showToast("Ödeme başarıyla kaydedildi!", "success"); getExpenses(); }
};

// Harcama Silme Fonksiyonu
// Harcama Silme Fonksiyonu
window.deleteExpense = async (id) => {
    if (!confirm("Bu harcamayı silmek istediğinize emin misiniz?")) return;

    console.log("Deleting ID:", id); // Debug log

    // Safely cast to integer for Supabase int8 column
    const idInt = parseInt(id, 10);

    // .select() ekleyerek silinen kayıt sayısını kontrol ediyoruz
    const { data, error } = await supabase.from('expenses').delete().eq('id', idInt).select();

    if (error) {
        console.error("Delete Error:", error);
        showToast("Silme Hatası: " + error.message, "error");
    } else if (!data || data.length === 0) {
        // Hata yok ama silinen de yok -> RLS veya ID sorunu
        console.warn("Delete returned 0 rows. RLS might be blocking or ID not found.");
        showToast("Silinemedi! Yetkiniz olmayabilir (RLS engeli).", "error");
    } else {
        showToast("Harcama silindi.", "success");
        getExpenses();
    }
};

// Harcama Düzenleme Fonksiyonu
window.editExpense = (id, title, amount, note, category) => {
    console.log("Editing ID:", id); // Debug log

    // Safely cast to integer just in case logic needs it, usually string is fine for assignment but consistency matters
    editingId = parseInt(id, 10);

    titleInput.value = title;
    amountInput.value = amount;

    // Notun içindeki {Isim,Isim} kısmını temizle (Sadece notu göster)
    // Regex'i biraz daha güvenli yapalım
    const temizNot = note ? note.replace(/\{[^}]+\}/, "").trim() : "";
    noteInput.value = temizNot;

    categoryInput.value = category || "";

    // Hedef kişileri seçili hale getir
    const match = note ? note.match(/\{([^}]+)\}/) : null;
    document.querySelectorAll('.hedef-kisi').forEach(cb => cb.checked = false);
    if (match) {
        const isimler = match[1].split(',');
        isimler.forEach(isim => {
            const cb = document.querySelector(`.hedef-kisi[value="${isim.trim()}"]`);
            if (cb) cb.checked = true;
        });
    }

    btnAdd.textContent = "Güncelle";
    btnAdd.style.background = "#f39c12"; // Turuncu renk
    btnCancelEdit.style.display = "block";

    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// 4. VERİ ÇEKME
async function getExpenses() {
    list.innerHTML = "";
    loadingSpinner.style.display = "block";

    // Filtre Seçimi
    const filterType = dateFilter.value;
    let query = supabase
        .from('expenses')
        .select('*')
        .order('created_at', { ascending: false });

    // Tarih Filtresi Uygula
    const now = new Date();
    if (filterType === "thisMonth") {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        query = query.gte('created_at', firstDay);
    } else if (filterType === "lastMonth") {
        const firstDayLast = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
        const firstDayThis = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        const lastDayLast = new Date(now.getFullYear(), now.getMonth(), 0).toISOString(); // Geçen ayın son günü
        // gt/lt mantığını düzeltelim:
        // Geçen ayın 1'inden, bu ayın 1'ine kadar (hariç)
        query = query.gte('created_at', firstDayLast).lt('created_at', firstDayThis);
    }
    // "all" seçilirse ekstra filtre yok

    const { data, error } = await query;

    loadingSpinner.style.display = "none";

    if (error) { console.error(error); showToast("Veri çekilemedi!", "error"); return; }

    if (!data || data.length === 0) {
        list.innerHTML = "<li style='text-align:center;'>Kayıt bulunamadı.</li>";
        hesaplaVeCiz([], null);
        kategoriGrafigiCiz([]);
        return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    const myEmail = user?.email;

    list.innerHTML = "";

    data.forEach(item => {
        const li = document.createElement("li");
        const odeyenIsim = ismiDuzelt(item.paid_by);

        let temizNot = item.note || "";
        const ortaklarMatch = temizNot.match(/\{([^}]+)\}/);
        let ortaklarText = "Herkes";

        if (ortaklarMatch) {
            ortaklarText = ortaklarMatch[1].replace(/,/g, ", ");
            temizNot = temizNot.replace(ortaklarMatch[0], "").trim();
        }

        let stilOzel = "";
        let icon = "📦";

        switch (item.category) {
            case 'Market': icon = "🛒"; break;
            case 'Fatura': icon = "💡"; break;
            case 'Kira': icon = "🏠"; break;
            case 'Eğlence': icon = "🎉"; break;
            case 'Ulaşım': icon = "🚕"; break;
            case 'Diğer': icon = "📦"; break;
        }

        if (item.title === "Ödeme" || item.title === "Borç Ödemesi") {
            stilOzel = "background-color: #e8f8f5; border-left-color: #2ecc71;";
            icon = "✅";
            ortaklarText = "Alan: " + ortaklarText;
        }

        li.style.cssText = stilOzel;

        // Güvenli string oluşturma
        // replaceall kullanılabilir veya regex global flag
        const safeTitle = (item.title || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;").replace(/\n/g, " ");
        const safeNote = (item.note || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;").replace(/\n/g, " ");
        const safeCategory = (item.category || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;").replace(/\n/g, " ");

        li.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong>${icon} ${item.title}</strong>
                    <span style="font-weight:bold; color:#2c3e50;"> ${item.amount} TL</span>
                </div>
                <div>
                   <button onclick="window.editExpense('${item.id}', '${safeTitle}', '${item.amount}', '${safeNote}', '${safeCategory}')" style="background:none; border:none; color:#f39c12; cursor:pointer; font-size:16px; padding:5px;">✏️</button>
                   <button onclick="window.deleteExpense('${item.id}')" style="background:none; border:none; color:#e74c3c; cursor:pointer; font-size:16px; padding:5px;">🗑️</button>
                </div>
            </div>
            <div style="font-size:12px; color:#666; margin-top:4px;">
                Ödeyen: <b>${odeyenIsim}</b> 
                <span style="color:#2980b9; background:#eaf2f8; padding:2px 5px; border-radius:4px;"> ${ortaklarText}</span>
                ${temizNot ? ` • <i>${temizNot}</i>` : ''}
            </div>
        `;
        list.appendChild(li);
    });

    hesaplaVeCiz(data, myEmail);
    kategoriGrafigiCiz(data);
}

// YARDIMCI: İSİM DÜZELTME
function ismiDuzelt(hamVeri) {
    if (!hamVeri) return "Bilinmeyen";
    const veri = hamVeri.toLowerCase();

    const tanimli = KULLANICI_SECENEKLERI.find(k => k.mail.toLowerCase() === veri);
    if (tanimli) return tanimli.isim;

    if (veri.includes("ufuk")) return "Ufuk";
    if (veri.includes("akif")) return "Yigit";
    if (veri.includes("yavru")) return "Şevval";

    return hamVeri.split('@')[0];
}

// 5. HESAPLAMA MOTORU
function hesaplaVeCiz(data, myEmail) {
    const benimIsmim = ismiDuzelt(myEmail);

    const bakiyeler = {};
    KULLANICI_SECENEKLERI.forEach(k => bakiyeler[k.isim] = 0);

    let toplamHarcama = 0;

    data.forEach(item => {
        const miktar = parseFloat(item.amount);

        if (item.title !== "Ödeme" && item.title !== "Borç Ödemesi") {
            toplamHarcama += miktar;
        }

        const odeyen = ismiDuzelt(item.paid_by);
        if (bakiyeler[odeyen] === undefined) bakiyeler[odeyen] = 0;
        bakiyeler[odeyen] += miktar;

        let borclular = [];
        const not = item.note || "";
        const match = not.match(/\{([^}]+)\}/);

        if (match) {
            borclular = match[1].split(',');
        } else {
            borclular = KULLANICI_SECENEKLERI.map(k => k.isim);
        }

        const kisiBasiBorc = miktar / borclular.length;
        borclular.forEach(kisi => {
            const temizIsim = kisi.trim();
            if (bakiyeler[temizIsim] !== undefined) {
                bakiyeler[temizIsim] -= kisiBasiBorc;
            }
        });
    });

    let alacaklilar = [];
    let borclular = [];

    for (const [isim, bakiye] of Object.entries(bakiyeler)) {
        if (bakiye > 0.1) alacaklilar.push({ isim, miktar: bakiye });
        else if (bakiye < -0.1) borclular.push({ isim, miktar: Math.abs(bakiye) });
    }

    alacaklilar.sort((a, b) => b.miktar - a.miktar);
    borclular.sort((a, b) => b.miktar - a.miktar);

    let transferler = [];
    let i = 0, j = 0;

    while (i < alacaklilar.length && j < borclular.length) {
        let alacak = alacaklilar[i];
        let borc = borclular[j];
        let transfer = Math.min(alacak.miktar, borc.miktar);

        if (transfer > 0) {
            let islemHTML = "";

            if (borc.isim === benimIsmim) {
                islemHTML = `
                    <button 
                        onclick="window.borcOde('${borc.isim}', '${alacak.isim}', ${transfer.toFixed(2)})"
                        style="margin-left:10px; padding:5px 10px; font-size:12px; background:#2ecc71; color:white; border:none; border-radius:4px; cursor:pointer;"
                    >
                    💸 Öde
                    </button>
                `;
            } else {
                islemHTML = `<span style="font-size:12px; color:#95a5a6; margin-left:10px;">(Bekleniyor)</span>`;
            }

            transferler.push(`
                <div style="display:flex; align-items:center; justify-content:space-between; width:100%;">
                    <span><b>${borc.isim}</b> ➔ <b>${alacak.isim}</b>: <span style="color:#c0392b">${transfer.toFixed(2)} TL</span></span>
                    ${islemHTML}
                </div>
            `);
        }

        alacak.miktar -= transfer;
        borc.miktar -= transfer;

        if (alacak.miktar < 0.01) i++;
        if (borc.miktar < 0.01) j++;
    }

    const kutu = document.getElementById("borcDurumu");
    let htmlContent = `
        <div style="background:#f0f8ff; padding:15px; border-radius:12px; margin-bottom:20px; text-align:center;">
            <div style="font-size:16px; color:#555;">Genel Harcama</div>
            <div style="font-size:24px; font-weight:bold; color:#2c3e50;">${toplamHarcama.toFixed(2)} TL</div>
        </div>
    `;

    if (transferler.length > 0) {
        htmlContent += `
            <div style="margin-top:10px; padding:15px; background:#fff3cd; border-radius:8px; border:1px solid #ffeeba;">
                <h3 style="margin-top:0; color:#856404; font-size:16px;">🤝 Ödeme Planı</h3>
                <ul style="padding-left:0; margin:0; list-style:none;">
                    ${transferler.map(t => `<li style="padding:8px 0; border-bottom:1px dashed #eecd86;">${t}</li>`).join('')}
                </ul>
            </div>
        `;
    } else {
        htmlContent += `<div style="text-align:center; color:#27ae60; font-weight:bold; margin:20px;">Herkesin hesabı denk! ✅</div>`;
    }

    kutu.innerHTML = htmlContent;
    grafikGuncelle(bakiyeler);
}

// --- GRAFİK (YATAY BAR) ---
let myChart = null;
function grafikGuncelle(bakiyeler) {
    const ctx = document.getElementById('myChart');
    if (!ctx) return;

    const labels = Object.keys(bakiyeler);
    const data = Object.values(bakiyeler);
    const colors = data.map(v => v >= 0 ? '#2ecc71' : '#e74c3c');

    if (myChart) myChart.destroy();

    myChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Net Bakiye',
                data: data,
                backgroundColor: colors,
                borderWidth: 0,
                borderRadius: 5
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                x: { beginAtZero: true },
                y: { grid: { display: false } }
            }
        }
    });
}

// --- KATEGORİ GRAFİĞİ (PASTA) ---
let categoryChart = null;
function kategoriGrafigiCiz(data) {
    const ctx = document.getElementById('categoryChart');
    if (!ctx) return;

    const harcamalar = {};
    data.forEach(item => {
        if (item.title === "Ödeme" || item.title === "Borç Ödemesi") return;

        const cat = item.category || 'Diğer';
        if (!harcamalar[cat]) harcamalar[cat] = 0;
        harcamalar[cat] += parseFloat(item.amount);
    });

    const labels = Object.keys(harcamalar);
    const values = Object.values(harcamalar);

    const colors = [
        '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#8e44ad', '#34495e'
    ];

    if (categoryChart) categoryChart.destroy();

    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

// --- TOAST HELPER ---
function showToast(message, type = "info") {
    let bg = "#3498db";
    if (type === "success") bg = "linear-gradient(to right, #00b09b, #96c93d)";
    if (type === "error") bg = "linear-gradient(to right, #ff5f6d, #ffc371)";
    if (type === "warning") bg = "#f39c12";

    Toastify({
        text: message,
        duration: 3000,
        close: true,
        gravity: "top",
        position: "right",
        style: { background: bg },
    }).showToast();
}

btnRefresh.addEventListener("click", getExpenses);
dateFilter.addEventListener("change", getExpenses);
