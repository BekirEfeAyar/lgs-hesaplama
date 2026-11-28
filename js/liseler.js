/* ==========================================================================
   Lise Rehberi ekranı
   - 81 il / 973 ilçe filtresi (veri/il-ilce.js)
   - Puanına göre yerleşebileceğin liseler
   - Arama, sıralama, tür filtresi
   ========================================================================== */

(function (LGS) {
  "use strict";

  const { el, bildir, puanBicim, puanSinif, turAd } = LGS.arayuz;
  const D = LGS.depo;

  // Ekran ölçekleri — sekme değişince korunur
  let durum = {
    puan: null,
    bolge: "",
    sehir: "",
    ilce: "",
    turler: [],
    arama: "",
    siralama: "taban-desc",
    sadeceYerlesir: false,
    sadeceHedefler: false,
  };

  /** Listede kaç kayıt gösteriliyor (sayfalama). */
  let gosterilen = 100;
  const SAYFA_BOYUTU = 100;

  /** Hedef puanı tek ondalığa yuvarlar (kayan nokta artıklarını gizler). */
  function puanYuvarla(p) {
    return Math.round((Number(p) || 0) * 10) / 10;
  }

  /** Kayıtlı hedef puanı okur; yoksa 350 döner. */
  function hedefPuanGetir() {
    const ayarlar = D.ayarlarGetir();
    const p = ayarlar.hedefPuan;
    return puanYuvarla(p === null || p === undefined ? 350 : p);
  }

  /** Kullanıcının seçtiği lise id'leri. Eski veya bozuk kayıtlar güvenle ayıklanır. */
  function hedefLiselerGetir() {
    const hedefler = D.ayarlarGetir().hedefLiseler;
    return Array.isArray(hedefler) ? [...new Set(hedefler.filter((id) => typeof id === "string"))] : [];
  }

  function hedefLiseSecili(lise) {
    return hedefLiselerGetir().includes(lise.id);
  }

  function hedefLiseDegistir(lise) {
    const hedefler = hedefLiselerGetir();
    const sira = hedefler.indexOf(lise.id);
    if (sira === -1) {
      hedefler.push(lise.id);
      bildir(lise.ad + " hedef liselerine eklendi.");
    } else {
      hedefler.splice(sira, 1);
      bildir(lise.ad + " hedef liselerinden çıkarıldı.");
    }
    D.ayarlarYaz(Object.assign(D.ayarlarGetir(), { hedefLiseler: hedefler }));
    yenidenCiz();
  }

  function ciz(kap) {
    if (durum.puan === null || durum.puan === undefined) durum.puan = hedefPuanGetir();
    kap.appendChild(puanKutusu());
    kap.appendChild(
      el(
        "div",
        { class: "uyari-kutu" },
        el("strong", { text: "2025 taban puanları. " }),
        "Bu liste 2025 ilk yerleştirme sonuçlarına dayanır (taban: unsalim.com rehberi; yüzdelik dilim: tabanpuanlari.net + terapotikakademi.com, taban eşleşmesiyle doğrulandı). 2026 puanları henüz açıklanmadı. Tercih yaparken MEB'in güncel duyurularını teyit et."
      )
    );
    kap.appendChild(hedefLiselerKutusu());
    kap.appendChild(filtreler());
    kap.appendChild(sonuclar());
  }

  /* ------------------------------------------------------------ hedef liseler */

  function hedefLiselerKutusu() {
    const tumLiseler = D.liseleriGetir();
    const hedefIdleri = hedefLiselerGetir();
    const hedefler = hedefIdleri.map((id) => tumLiseler.find((l) => l.id === id)).filter(Boolean);
    const kart = el("section", { class: "kart hedef-liseler-kutusu", "aria-labelledby": "hedef-liseler-baslik" });
    const baslik = el("div", { class: "hedef-liseler-baslik" },
      el("div", null,
        el("div", { class: "kart-bas", id: "hedef-liseler-baslik", text: "Hedef liselerim" }),
        el("p", { class: "ipucu", text: "Listeden istediğin kadar lise seç; seçimlerin bu tarayıcıda saklanır." })
      ),
      el("span", { class: "sayac", text: String(hedefler.length) })
    );
    kart.appendChild(baslik);

    if (!hedefler.length) {
      kart.appendChild(el("p", { class: "hedef-lise-bos", text: "Henüz hedef lise seçmedin. Lise listesindeki “Hedefe ekle” düğmesini kullanabilirsin." }));
      return kart;
    }

    const liste = el("div", { class: "hedef-lise-listesi" });
    hedefler.forEach((l) => {
      const tabanYok = l.taban === null || l.taban === undefined;
      const yeter = !tabanYok && durum.puan >= l.taban;
      const durumMetni = tabanYok ? "Taban puan yok" : yeter ? "Puanın yeterli" : (l.taban - durum.puan).toFixed(1).replace(".", ",") + " puan gerek";
      liste.appendChild(el("div", { class: "hedef-lise" },
        el("div", { class: "hedef-lise-bilgi" },
          el("strong", { text: l.ad }),
          el("span", { text: l.sehir + " · " + l.ilce + " · " + (tabanYok ? "—" : puanBicim(l.taban)) })
        ),
        el("span", { class: "hedef-lise-durum " + (tabanYok ? "notr" : yeter ? "tamam" : "eksik"), text: durumMetni }),
        el("button", { class: "btn kucuk hayalet hedef-lise-cikar", type: "button", text: "Çıkar", "aria-label": l.ad + " hedef liselerinden çıkar", onClick: () => hedefLiseDegistir(l) })
      ));
    });
    kart.appendChild(liste);
    kart.appendChild(el("button", {
      class: "btn kucuk hayalet", type: "button", text: "Tüm hedefleri temizle",
      onClick: () => {
        D.ayarlarYaz(Object.assign(D.ayarlarGetir(), { hedefLiseler: [] }));
        bildir("Hedef liselerin temizlendi.");
        yenidenCiz();
      },
    }));
    return kart;
  }

  /* ---------------------------------------------------------------- puan kutusu */

  function puanKutusu() {
    const ozet = LGS.puan.ozet(D.denemeleriGetir());

    const kart = el("div", { class: "kart puan-kutusu" });
    kart.appendChild(el("div", { class: "kart-bas", text: "Hangi puanı hedefliyorsun?" }));

    const satir = el("div", { class: "puan-satir" });
    const sayi = el("input", {
      type: "number", min: "0", max: String(LGS.MAX_PUAN), step: "0.1",
      value: String(durum.puan), class: "puan-giris", id: "puan-giris",
      "aria-label": "Hedef puan",
    });
    const kaydirici = el("input", {
      type: "range", min: "0", max: String(LGS.MAX_PUAN), step: "1",
      value: String(Math.round(durum.puan)), class: "puan-kaydirici", id: "puan-kaydirici",
      "aria-label": "Hedef puan kaydırıcısı",
    });

    satir.appendChild(el("div", { class: "puan-girdi" }, sayi, el("span", { class: "puan-birim", text: "/ " + LGS.MAX_PUAN })));
    satir.appendChild(el("div", { class: "puan-araligi" }, kaydirici));
    kart.appendChild(satir);

    const kayitSatir = el("div", { class: "hedef-kayit" });
    const kayitBtn = el("button", {
      class: "btn kucuk hayalet",
      type: "button",
      id: "hedef-kaydet",
      text: "Hedefi kaydet",
      title: "Hedef puanı bu tarayıcıya kaydet",
    });
    const kayitDurum = el("span", { class: "hedef-kayit-durum", "aria-live": "polite" });
    kayitSatir.appendChild(kayitBtn);
    kayitSatir.appendChild(kayitDurum);
    kart.appendChild(kayitSatir);

    const hizli = el("div", { class: "hizli-butonlar" });
    const hedefChip = el("button", {
      class: "btn kucuk hayalet",
      type: "button",
      text: "Hedefim (" + puanBicim(hedefPuanGetir()) + ")",
      title: "Kayıtlı hedef puana dön",
      "data-puan": String(hedefPuanGetir()),
      onClick: () => {
        durum.puan = hedefPuanGetir();
        sayi.value = durum.puan;
        kaydirici.value = Math.round(durum.puan);
        kayitDurumunuGuncelle();
        goster();
      },
    });
    hizli.appendChild(hedefChip);
    [
      { etiket: "Son denemem", puan: ozet.sonPuan },
      { etiket: "Ortalamam", puan: ozet.adet ? ozet.ortalama : null },
    ].forEach((h) => {
      if (h.puan === null || h.puan === undefined) return;
      const p = puanYuvarla(h.puan);
      hizli.appendChild(
        el("button", {
          class: "btn kucuk hayalet",
          type: "button",
          text: h.etiket + " (" + puanBicim(p) + ")",
          "data-puan": String(p),
          onClick: () => {
            durum.puan = p;
            sayi.value = p;
            kaydirici.value = Math.round(p);
            kayitDurumunuGuncelle();
            goster();
          },
        })
      );
    });
    kart.appendChild(hizli);

    function hedefiKaydet() {
      const p = puanYuvarla(durum.puan);
      const ayarlar = Object.assign(D.ayarlarGetir(), { hedefPuan: p });
      if (!D.ayarlarYaz(ayarlar)) {
        bildir("Hedef puan kaydedilemedi.", "hata");
        return;
      }
      kayitDurumunuGuncelle();
      bildir("Hedef puan " + puanBicim(p) + " olarak kaydedildi.");
    }

    function kayitDurumunuGuncelle() {
      const kayitli = hedefPuanGetir();
      const ayni = Math.abs(kayitli - durum.puan) < 0.05;
      kayitBtn.disabled = ayni;
      kayitBtn.classList.toggle("birincil", !ayni);
      kayitBtn.classList.toggle("hayalet", ayni);
      kayitBtn.textContent = ayni ? "Hedef kayıtlı" : "Hedefi kaydet";
      kayitDurum.textContent =
        "Kayıtlı hedef: " + puanBicim(kayitli) + (ayni ? "" : " · yeni değer kaydedilmedi");
      hedefChip.textContent = "Hedefim (" + puanBicim(kayitli) + ")";
      hedefChip.dataset.puan = String(kayitli);
      hizli.querySelectorAll("button").forEach((b) => {
        const aktif = Math.abs(Number(b.dataset.puan) - durum.puan) < 0.05;
        b.classList.toggle("birincil", aktif);
        b.classList.toggle("hayalet", !aktif);
      });
    }

    sayi.addEventListener("input", () => {
      durum.puan = puanYuvarla(Math.max(0, Math.min(LGS.MAX_PUAN, Number(sayi.value) || 0)));
      kayitDurumunuGuncelle();
      goster();
    });
    sayi.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (Math.abs(hedefPuanGetir() - durum.puan) >= 0.05) hedefiKaydet();
      }
    });
    kaydirici.addEventListener("input", () => {
      durum.puan = Number(kaydirici.value);
      sayi.value = durum.puan;
      kayitDurumunuGuncelle();
      goster();
    });
    kayitBtn.addEventListener("click", hedefiKaydet);

    kayitDurumunuGuncelle();
    return kart;
  }

  /* ---------------------------------------------------------------- filtreler */

  function filtreler() {
    const liseler = D.liseleriGetir();
    const kart = el("div", { class: "kart filtre-kart" });
    const izgara = el("div", { class: "filtre-izgara" });

    // Bölge
    const bolgeler = [...new Set(IL_ILCE_TUMU.map((x) => x.bolge).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "tr")
    );
    izgara.appendChild(
      secici("Bölge", bolgeler, durum.bolge, (v) => {
        durum.bolge = v;
        durum.sehir = "";
        durum.ilce = "";
        yenidenCiz();
      }, "Tüm bölgeler")
    );

    // İl — bölge seçildiyse yalnızca o bölgedeki illeri gösterir.
    // Böylece 81 illik uzun listeyle uğraşmak gerekmez.
    const sayac = {};
    liseler.forEach((l) => (sayac[l.sehir] = (sayac[l.sehir] || 0) + 1));
    const ilAdlari = IL_ILCE_TUMU
      .filter((x) => !durum.bolge || x.bolge === durum.bolge)
      .map((x) => x.il)
      .sort((a, b) => a.localeCompare(b, "tr"));
    const secenekler = ilAdlari.map((ad) => ({ ad, sayi: sayac[ad] || 0 }));
    secenekler.sort((a, b) => b.sayi - a.sayi || a.ad.localeCompare(b.ad, "tr"));

    const ilSec = el("select", { class: "secim" });
    ilSec.appendChild(el("option", { value: "", text: durum.bolge ? "Tüm " + durum.bolge + " illeri" : "Tüm 81 il" }));
    secenekler.forEach((o) => {
      const metin = o.sayi ? o.ad + " (" + o.sayi + ")" : o.ad + " — veri yok";
      ilSec.appendChild(el("option", { value: o.ad, text: metin, selected: o.ad === durum.sehir }));
    });
    ilSec.addEventListener("change", () => {
      durum.sehir = ilSec.value;
      durum.ilce = "";
      yenidenCiz();
    });
    izgara.appendChild(el("label", { class: "alan" }, el("span", { class: "alan-etiket", text: "İl" }), ilSec));

    // İlçe adları birden fazla ilde bulunabildiği için önce il seçilmesini isteriz.
    const ilceKaynak = durum.sehir ? LGS.ilceler(durum.sehir) : [];
    const ilceSec = secici("İlçe", ilceKaynak, durum.ilce, (v) => {
      durum.ilce = v;
      yenidenCiz();
    }, durum.sehir ? "Tüm ilçeler (" + ilceKaynak.length + ")" : "Önce il seç");
    const ilceSelect = ilceSec.querySelector("select");
    ilceSelect.disabled = !durum.sehir;
    izgara.appendChild(ilceSec);

    // Arama
    const arama = el("input", { type: "search", value: durum.arama, placeholder: "Lise adı ara…", class: "arama" });
    arama.addEventListener("input", () => {
      durum.arama = arama.value;
      gosterilen = SAYFA_BOYUTU;
      goster();
    });
    izgara.appendChild(el("label", { class: "alan" }, el("span", { class: "alan-etiket", text: "Ara" }), arama));

    kart.appendChild(izgara);

    const turKutusu = el("div", { class: "tur-filtre-kutusu" },
      el("div", { class: "alan-etiket", text: "Okul türü" })
    );
    const turButonlar = el("div", { class: "tur-filtreleri", role: "group", "aria-label": "Okul türü filtresi" });
    turButonlar.appendChild(el("button", {
      class: "tur-filtre " + (!durum.turler.length ? "etkin" : ""), type: "button", text: "Tümü",
      "aria-pressed": !durum.turler.length,
      onClick: () => {
        durum.turler = [];
        yenidenCiz();
      },
    }));
    LGS.LISE_TURLERI.forEach((tur) => {
      const secili = durum.turler.includes(tur.id);
      turButonlar.appendChild(el("button", {
        class: "tur-filtre " + (secili ? "etkin" : ""), type: "button", text: tur.ad,
        "aria-pressed": secili,
        onClick: () => {
          durum.turler = secili
            ? durum.turler.filter((id) => id !== tur.id)
            : durum.turler.concat(tur.id);
          yenidenCiz();
        },
      }));
    });
    turKutusu.appendChild(turButonlar);
    kart.appendChild(turKutusu);

    /* ---- alt satır ---- */
    const satirlar = el("div", { class: "filtre-alt" });

    const siralama = el("select", { class: "secim" });
    [
      { v: "taban-desc", ad: "Taban puana göre (yüksek → düşük)" },
      { v: "taban-asc", ad: "Taban puana göre (düşük → yüksek)" },
      { v: "sehir", ad: "Şehre göre (A → Z)" },
      { v: "ilce", ad: "İlçeye göre (A → Z)" },
      { v: "ad", ad: "Lise adına göre (A → Z)" },
    ].forEach((s) => siralama.appendChild(el("option", { value: s.v, text: s.ad, selected: durum.siralama === s.v })));
    siralama.addEventListener("change", () => {
      durum.siralama = siralama.value;
      gosterilen = SAYFA_BOYUTU;
      goster();
    });
    satirlar.appendChild(el("label", { class: "alan dar" }, el("span", { class: "alan-etiket", text: "Sıralama" }), siralama));

    const onay = el(
      "label",
      { class: "anahtar" },
      el("input", { type: "checkbox", checked: durum.sadeceYerlesir }),
      el("span", { class: "anahtar-govde" }),
      el("span", { class: "anahtar-etiket", text: "Sadece puanıma yeten liseleri göster" })
    );
    onay.querySelector("input").addEventListener("change", (ev) => {
      durum.sadeceYerlesir = ev.target.checked;
      goster();
    });
    satirlar.appendChild(onay);

    const hedefOnay = el(
      "label",
      { class: "anahtar" },
      el("input", { type: "checkbox", checked: durum.sadeceHedefler }),
      el("span", { class: "anahtar-govde" }),
      el("span", { class: "anahtar-etiket", text: "Yalnızca hedef liselerim" })
    );
    hedefOnay.querySelector("input").addEventListener("change", (ev) => {
      durum.sadeceHedefler = ev.target.checked;
      goster();
    });
    satirlar.appendChild(hedefOnay);

    // "Filtreleri temizle" her zaman DOM'da durur; görünürlüğü güncellenir.
    // Böylece arama kutusuna yazarken odak kaybolmaz, filtre kartı yeniden kurulmaz.
    const temizleBtn = el("button", {
      class: "btn kucuk hayalet",
      id: "filtre-temizle",
      text: "Filtreleri temizle",
      onClick: () => {
        durum.bolge = "";
        durum.sehir = "";
        durum.ilce = "";
        durum.turler = [];
        durum.arama = "";
        durum.sadeceYerlesir = false;
        durum.sadeceHedefler = false;
        yenidenCiz();
      },
    });
    satirlar.appendChild(temizleBtn);
    kart.appendChild(satirlar);
    temizleBtn.hidden = !(
      durum.bolge || durum.sehir || durum.ilce || durum.turler.length || durum.arama || durum.sadeceYerlesir || durum.sadeceHedefler
    );
    return kart;
  }

  function secici(etiket, secenekler, secili, degisim, bosMetin) {
    const s = el("select", { class: "secim" });
    s.appendChild(el("option", { value: "", text: bosMetin }));
    secenekler.forEach((o) => s.appendChild(el("option", { value: o, text: o, selected: o === secili })));
    s.addEventListener("change", () => degisim(s.value));
    return el("label", { class: "alan" }, el("span", { class: "alan-etiket", text: etiket }), s);
  }

  /* ---------------------------------------------------------------- sonuçlar */

  /** Kaydırma / filtreleme sırasında yalnızca sonuç alanını yeniler. */
  function goster() {
    // Filtre kartındaki "temizle" butonunun görünürlüğünü güncelle
    const temizle = document.getElementById("filtre-temizle");
    if (temizle) {
      const aktif = !!(durum.bolge || durum.sehir || durum.ilce || durum.turler.length || durum.arama || durum.sadeceYerlesir || durum.sadeceHedefler);
      temizle.hidden = !aktif;
    }
    const kap = document.getElementById("sonuc-alan");
    if (!kap) return;
    kap.innerHTML = "";
    kap.appendChild(sonuclar());
  }

  /** Filtre değiştiğinde liste başa döner. */
  function yenidenCiz() {
    gosterilen = SAYFA_BOYUTU;
    LGS.uygulama.ciz();
  }

  /**
   * Dışarıdan (örn. deneme kartı) verilen puanla Lise Rehberi'ni açar.
   * Sayfalama sıfırlanır, kullanıcıya hangi puana bakıldığı söylenir.
   */
  function puanaGit(puan, etiket) {
    durum.puan = puanYuvarla(Math.max(0, Math.min(LGS.MAX_PUAN, Number(puan) || 0)));
    gosterilen = SAYFA_BOYUTU;
    LGS.uygulama.sayfayaGit("lise");
    bildir((etiket || "Deneme") + " puanı (" + puanBicim(durum.puan) + ") ile girilebilen liseler");
  }

  function sonuclar() {
    const kap = el("div", { id: "sonuc-alan" });
    const tumu = D.liseleriGetir();
    const hedefIdleri = hedefLiselerGetir();

    let liste = tumu.filter((l) => {
      if (durum.sehir && l.sehir !== durum.sehir) return false;
      if (durum.ilce && l.ilce !== durum.ilce) return false;
      if (durum.bolge && LGS.bolge(l.sehir) !== durum.bolge) return false;
      if (durum.turler.length && !durum.turler.includes(l.tur)) return false;
      if (durum.sadeceHedefler && !hedefIdleri.includes(l.id)) return false;
      if (durum.arama) {
        const q = durum.arama.toLocaleLowerCase("tr");
        if (!(l.ad + " " + l.sehir + " " + l.ilce).toLocaleLowerCase("tr").includes(q)) return false;
      }
      return true;
    });

    const yerlesir = liste.filter((l) => l.taban !== null && l.taban !== undefined && durum.puan >= l.taban);
    if (durum.sadeceYerlesir) liste = yerlesir;
    liste.sort(sirala);

    kap.appendChild(
      el(
        "div",
        { class: "bolum-baslik" },
        durum.sadeceHedefler ? "Hedef liselerim" : durum.sadeceYerlesir ? "Puanına yeten liseler" : "Lise listesi",
        el("span", { class: "sayac", text: liste.length })
      )
    );

    if (!durum.sadeceYerlesir) {
      kap.appendChild(
        el(
          "div",
          { class: "ozet-serit" },
          ozetKutu("Puanın", puanBicim(durum.puan), puanSinif(durum.puan)),
          ozetKutu("Yeten lise", String(yerlesir.length), "iyi"),
          ozetKutu("En yakın hedef", enYakin(tumu, durum.puan)),
          ozetKutu("Listelenen", String(liste.length))
        )
      );
    }

    if (!liste.length) {
      kap.appendChild(veriYokEkrani());
      return kap;
    }

    const tablo = el("div", { class: "lise-tablo" });
    tablo.appendChild(
      el("div", { class: "lise-bas" },
        el("span", { text: "Lise" }),
        el("span", { text: "İlçe" }),
        el("span", { text: "Taban" }),
        el("span", { text: "Durum" }),
        el("span", { text: "Hedef" })
      )
    );
    // Sayfalama: ilk 100 kayıt, gerisi butonla
    const gosterilecek = liste.slice(0, gosterilen);
    gosterilecek.forEach((l) => tablo.appendChild(liseSatiri(l)));
    kap.appendChild(tablo);

    if (liste.length > gosterilen) {
      const kalan = liste.length - gosterilen;
      kap.appendChild(
        el(
          "button",
          {
            class: "btn hayalet genis",
            id: "daha-fazla",
            style: { marginTop: "10px" },
            onClick: () => {
              gosterilen += SAYFA_BOYUTU;
              goster();
              // Butonun yerine kaydırma yapma, kullanıcı kaldığı yerden devam eder
            },
          },
          "Daha fazla göster (" + kalan + " kayıt kaldı)"
        )
      );
    } else if (liste.length > SAYFA_BOYUTU) {
      kap.appendChild(
        el("p", { class: "ipucu ortalı", style: { marginTop: "10px" }, text: "Tüm " + liste.length + " kayıt gösteriliyor." })
      );
    }
    return kap;
  }

  function veriYokEkrani() {
    const kutu = el("div", { class: "bos" });
    kutu.appendChild(el("div", { class: "bos-ikon", html: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4a3 3 0 0 1 6 0"/></svg>' }));

    if (durum.arama) {
      kutu.appendChild(el("h3", { text: "Sonuç bulunamadı" }));
      kutu.appendChild(el("p", { text: '"' + durum.arama + '" için lise kaydı yok. Filtreleri gevşetmeyi dene.' }));
      return kutu;
    }

    kutu.appendChild(el("h3", { text: "Bu filtrede lise bulunamadı" }));
    kutu.appendChild(el("p", { text: durum.sadeceHedefler ? "Henüz hedef lise seçmedin veya diğer filtreler seçimini gizliyor." : "Filtreleri gevşetmeyi dene." }));
    return kutu;
  }

  function ozetKutu(etiket, deger, sinif) {
    return el("div", { class: "ozet-kutu" }, el("span", { text: etiket }), el("strong", { class: sinif || "", text: deger }));
  }

  function enYakin(liseler, puan) {
    if (!liseler.length) return "—";
    const uygun = liseler
      .filter((l) => l.taban !== null && l.taban !== undefined && l.taban > puan)
      .sort((a, b) => a.taban - b.taban)[0];
    if (!uygun) return "Hepsi yeter";
    return "+" + (uygun.taban - puan).toFixed(1).replace(".", ",") + " puan";
  }

  function tabanDeger(l) {
    // Tabanı olmayanın sıralama değeri -1: her yönde en sonda
    if (l.taban === null || l.taban === undefined) return -1;
    return l.taban;
  }

  function sirala(a, b) {
    switch (durum.siralama) {
      case "taban-asc": {
        const ta = tabanDeger(a);
        const tb = tabanDeger(b);
        if (ta === -1 && tb === -1) return 0;
        if (ta === -1) return 1;
        if (tb === -1) return -1;
        return ta - tb;
      }
      case "sehir":
        return a.sehir.localeCompare(b.sehir, "tr") || a.ilce.localeCompare(b.ilce, "tr") || tabanDeger(b) - tabanDeger(a);
      case "ilce":
        return a.ilce.localeCompare(b.ilce, "tr") || tabanDeger(b) - tabanDeger(a);
      case "ad":
        return a.ad.localeCompare(b.ad, "tr");
      default: {
        const ta = tabanDeger(a);
        const tb = tabanDeger(b);
        if (ta === -1 && tb === -1) return 0;
        if (ta === -1) return 1;
        if (tb === -1) return -1;
        return tb - ta;
      }
    }
  }

  /** Kaynak etiketi: resmî (kullanıcı) / 2025 listesi / örnek. */
  function kaynakEtiket(l) {
    if (l.resmi) return null;
    if (l.kaynak === "unsalim2025")
      return el("em", { class: "kaynak", text: "2025", title: "2025 taban puanı (unsalim.com rehberi, MEB verilerine dayanır)" });
    return el("em", { class: "tahmini", text: "örnek veri", title: "Resmî olmayan örnek değer" });
  }

  function liseSatiri(l) {
    const tabanYok = l.taban === null || l.taban === undefined;
    const yeter = !tabanYok && durum.puan >= l.taban;
    const fark = tabanYok ? 0 : l.taban - durum.puan;
    return el(
      "div",
      { class: "lise-satir " + (tabanYok ? "bilinmiyor" : yeter ? "yeter" : "yetersiz") },
      el(
        "div",
        { class: "lise-ad" },
        el("strong", { text: l.ad }),
        el(
          "span",
          { class: "lise-etiketler" },
          el("em", { class: "tur", text: turAd(l.tur) }),
          el("em", { class: "sehir", text: l.sehir }),
          l.alan ? el("em", { class: "alan", text: l.alan, title: "Alan / dal" }) : null,
          kaynakEtiket(l)
        )
      ),
      el("div", { class: "lise-ilce", text: l.ilce }),
      el(
        "div",
        { class: "lise-taban" },
        tabanYok ? el("strong", { class: "yok", text: "—" }) : el("strong", { text: puanBicim(l.taban) }),
        !tabanYok && l.dilim ? el("span", { class: "dilim", text: "%" + String(l.dilim).replace(".", ","), title: "2025 yüzdelik dilimi" }) : null,
        !tabanYok && l.taban2024 ? el("span", { class: "gecmis", text: "2024: " + puanBicim(l.taban2024), title: "2024 taban puanı" }) : null
      ),
      tabanYok
        ? el("div", { class: "lise-durum notr", text: "puan yok", title: "Bu programın 2025 taban puanı oluşmadı" })
        : el("div", { class: "lise-durum " + (yeter ? "tamam" : "eksik") }, yeter ? "Yeterli ✓" : fark.toFixed(1).replace(".", ",") + " puan gerek"),
      el("button", {
        class: "btn kucuk " + (hedefLiseSecili(l) ? "birincil" : "hayalet") + " lise-hedef-btn",
        type: "button",
        text: hedefLiseSecili(l) ? "Hedefim ✓" : "Hedefe ekle",
        title: hedefLiseSecili(l) ? "Hedef liselerimden çıkar" : "Hedef liselerime ekle",
        "aria-pressed": hedefLiseSecili(l),
        onClick: () => hedefLiseDegistir(l),
      })
    );
  }

  LGS.lise = { ciz, durum: () => durum, puanaGit };
})(window.LGS);

