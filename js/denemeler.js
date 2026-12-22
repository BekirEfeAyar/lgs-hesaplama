/* ==========================================================================
   Denemeler ekranı: liste, istatistik, deneme düzenleyici, fotoğraf arşivi
   ========================================================================== */

(function (LGS) {
  "use strict";

  const { el, $, kacis, bildir, pencere, puanBicim, netBicim, tarihBicim, puanSinif, turAd } = LGS.arayuz;
  const D = LGS.depo;
  const B = () => LGS.bulut;

  const IKON = {
    menu: '<svg class="satir-ikon" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
    ok: '<svg class="satir-ikon" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
    gor: '<svg class="satir-ikon" viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    karsilastir: '<svg class="satir-ikon" viewBox="0 0 24 24"><path d="M4 7h9M10 4l3 3-3 3"/><path d="M20 17h-9M14 14l-3 3 3 3"/></svg>',
    duzenle: '<svg class="satir-ikon" viewBox="0 0 24 24"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/></svg>',
    sil: '<svg class="satir-ikon" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
    lise: '<svg class="satir-ikon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/></svg>',
  };

  /** Giriş varsa true (bulut yazılabilir). */
  function bulutta() {
    return !!(B() && B().girisVar());
  }

  /** Tek ondalığa yuvarlar. */
  function ondaBir(x) {
    return Math.round((Number(x) || 0) * 10) / 10;
  }

  /** Kayıtlı hedef puanı okur; yoksa 350 döner. */
  function hedefPuanGetir() {
    const a = D.ayarlarGetir();
    const p = a.hedefPuan;
    return ondaBir(p === null || p === undefined ? 350 : p);
  }

  /** Bir puanın kayıtlı hedefe göre durumunu ve okunur metnini verir. */
  function hedefKarsilastir(puan, hedef) {
    const fark = ondaBir(puan - hedef);
    return {
      fark: fark,
      uzaklik: Math.abs(fark),
      sinif: fark >= 0 ? "ulasti" : "eksik",
      metin:
        fark > 0
          ? "Hedefin " + puanBicim(fark) + " puan üstünde"
          : fark < 0
            ? "Hedefe " + puanBicim(-fark) + " puan kaldı"
            : "Hedefe ulaştın",
    };
  }

  /* ---------------------------------------------------------------- liste */

  function ciz(kap) {
    const denemeler = D.denemeleriGetir();
    const ozet = LGS.puan.ozet(denemeler);

    kap.appendChild(istatistikKartlari(ozet));
    kap.appendChild(seriGrafigi(ozet));

    const baslik = el(
      "div",
      { class: "bolum-baslik" },
      "Kayıtlı denemeler",
      el("span", { class: "sayac", text: denemeler.length }),
      el("button", { class: "btn kucuk birincil", id: "yeni-deneme-btn", text: "+ Yeni deneme", onClick: () => denemePenceresi(null) })
    );
    kap.appendChild(baslik);

    if (!denemeler.length) {
      kap.appendChild(
        el(
          "div",
          { class: "bos" },
          el("div", { class: "bos-ikon", html: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/></svg>' }),
          el("h3", { text: "Henüz deneme kaydın yok" }),
          el("p", { text: "İlk denemeni ekle; doğru ve yanlışlarını gir, puanın otomatik hesaplansın." }),
          el("button", { class: "btn birincil", text: "+ Yeni deneme ekle", onClick: () => denemePenceresi(null) })
        )
      );
      return;
    }

    const hedef = hedefPuanGetir();
    const liste = el("div", { class: "liste" });
    denemeler.forEach((d, i) => liste.appendChild(denemeKarti(d, hedef, denemeler[i + 1] || null)));
    kap.appendChild(liste);
  }

  function istatistikKartlari(ozet) {
    const kart = el("div", { class: "istatistik" });
    const kutular = [
      { etiket: "Deneme sayısı", deger: ozet.adet, renk: "" },
      { etiket: "Ortalama puan", deger: ozet.adet ? puanBicim(ozet.ortalama) : "—", renk: "" },
      { etiket: "Ortalama net", deger: ozet.adet ? netBicim(ozet.ortalamaNet) : "—", renk: "" },
      { etiket: "En yüksek", deger: ozet.adet ? puanBicim(ozet.enYuksek) : "—", renk: "iyi" },
      { etiket: "En düşük", deger: ozet.adet ? puanBicim(ozet.enDusuk) : "—", renk: "" },
    ];
    kutular.forEach((k) => {
      kart.appendChild(
        el(
          "div",
          { class: "ist-kutu" },
          el("span", { class: "ist-etiket", text: k.etiket }),
          el("strong", { class: "ist-deger " + k.renk, text: String(k.deger) })
        )
      );
    });
    return kart;
  }

  /** Basit çizgi grafik (SVG). */
  function seriGrafigi(ozet) {
    if (ozet.seri.length < 2) return el("div");
    const veriler = ozet.seri;
    const g = 320;
    const y = 130;
    const pad = 24;
    const enFazla = Math.max.apply(
      null,
      veriler.map((s) => s.puan)
    );
    const enCok = Math.min.apply(
      null,
      veriler.map((s) => s.puan)
    );
    const taban = Math.max(0, Math.floor(enCok / 20) * 20 - 10);
    const tavan = Math.min(LGS.MAX_PUAN, Math.ceil(enFazla / 20) * 20 + 10);
    const aralik = Math.max(1, tavan - taban);
    // Noktalar viewBox genişliğine yayılır (pad'lik sol/sağ boşlukla): 24 … 296.
    // Eski hâlde noktalar pad aralığıyla ilerliyordu: az denemede sola sıkışıyor,
    // 12'den fazla denemede görünüm alanının dışına taşıp kesiliyordu.
    const yayilim = (g - pad * 2) / Math.max(1, veriler.length - 1);

    let noktalar = "";
    veriler.forEach((s, i) => {
      const x = pad + i * yayilim;
      const yy = y - ((s.puan - taban) / aralik) * (y - pad * 1.4) - pad * 0.6;
      noktalar += (i ? " L" : "M") + x.toFixed(1) + " " + yy.toFixed(1);
    });

    const svg =
      '<svg viewBox="0 0 ' + g + " " + y + '" class="grafik" preserveAspectRatio="none">' +
      '<path d="' + noktalar + '" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' +
      veriler
        .map((s, i) => {
          const x = pad + i * yayilim;
          const yy = y - ((s.puan - taban) / aralik) * (y - pad * 1.4) - pad * 0.6;
          return '<circle cx="' + x.toFixed(1) + '" cy="' + yy.toFixed(1) + '" r="3.5" fill="currentColor"/>';
        })
        .join("") +
      "</svg>";

    return el(
      "div",
      { class: "kart grafik-kart" },
      el("div", { class: "kart-bas", text: "Puan gelişimi" }),
      el("div", { class: "grafik-sar", html: svg }),
      el(
        "div",
        { class: "grafik-etiketler" },
        el("span", { text: veriler[0].tarih.slice(0, 10) }),
        el("span", { text: veriler[veriler.length - 1].tarih.slice(0, 10) })
      )
    );
  }

  /* ------------------------------------------------------ deneme karşılaştırma */

  function isaretliSayi(x) {
    const n = Math.round(Number(x) || 0);
    if (n > 0) return "+" + n;
    if (n < 0) return "−" + Math.abs(n);
    return "0";
  }

  function isaretliOndaBir(x) {
    const n = ondaBir(x);
    if (n > 0) return "+" + puanBicim(n);
    if (n < 0) return "−" + puanBicim(-n);
    return puanBicim(0);
  }

  function isaretliNet(x) {
    const n = Math.round((Number(x) || 0) * 100) / 100;
    if (n > 0) return "+" + netBicim(n);
    if (n < 0) return "−" + netBicim(-n);
    return netBicim(0);
  }

  function farkSinif(x, ters) {
    const n = ondaBir(x);
    if (n === 0) return "ayni";
    if (ters) return n < 0 ? "iyi" : "kotu";
    return n > 0 ? "iyi" : "kotu";
  }

  function denemeEtiketi(d) {
    const ad = d.ad || "İsimsiz deneme";
    return d.tarih ? tarihBicim(d.tarih) + " · " + ad : ad;
  }

  function denemeKarsilastirmaAc(id) {
    const denemeler = D.denemeleriGetir();
    if (denemeler.length < 2) {
      bildir("Karşılaştırmak için en az 2 deneme gerekli", "hata");
      return;
    }
    const indeks = denemeler.findIndex((d) => d.id === id);
    if (indeks < 0) {
      bildir("Deneme bulunamadı", "hata");
      return;
    }

    // Tıklanan deneme ile kronolojik olarak en yakın denemeyi karşılaştır.
    // Liste en yeniden eskiye sıralıdır.
    let aId;
    let bId;
    if (indeks >= denemeler.length - 1) {
      aId = denemeler[indeks].id;
      bId = denemeler[indeks - 1].id;
    } else {
      aId = denemeler[indeks + 1].id;
      bId = denemeler[indeks].id;
    }

    const panel = el("div", { class: "karsilastir-panel" });
    const aSec = el("select", { class: "secim", "aria-label": "Birinci deneme" });
    const bSec = el("select", { class: "secim", "aria-label": "İkinci deneme" });
    denemeler.forEach((d) => {
      const etiket = denemeEtiketi(d);
      aSec.appendChild(el("option", { value: d.id, text: etiket }));
      bSec.appendChild(el("option", { value: d.id, text: etiket }));
    });
    aSec.value = aId;
    bSec.value = bId;

    const sonuc = el("div", { class: "karsilastir-sonuc" });
    const secimSar = el(
      "div",
      { class: "karsilastir-secim" },
      el("label", { class: "alan" }, el("span", { class: "alan-etiket", text: "1. deneme (başlangıç)" }), aSec),
      el("span", { class: "karsilastir-ok", "aria-hidden": "true", text: "→" }),
      el("label", { class: "alan" }, el("span", { class: "alan-etiket", text: "2. deneme" }), bSec)
    );

    let oncekiA = aSec.value;
    let oncekiB = bSec.value;

    function cizSonuc() {
      const a = denemeler.find((d) => d.id === aSec.value) || denemeler[1];
      const b = denemeler.find((d) => d.id === bSec.value) || denemeler[0];
      sonuc.innerHTML = "";
      sonuc.appendChild(karsilastirmaOzeti(a, b));
      sonuc.appendChild(karsilastirmaDersleri(a, b));
      sonuc.appendChild(karsilastirmaKonulari(a, b));
    }

    function degisti(kaynak) {
      if (aSec.value === bSec.value) {
        if (kaynak === aSec) bSec.value = oncekiA;
        else aSec.value = oncekiB;
      }
      oncekiA = aSec.value;
      oncekiB = bSec.value;
      cizSonuc();
    }

    aSec.addEventListener("change", () => degisti(aSec));
    bSec.addEventListener("change", () => degisti(bSec));

    cizSonuc();
    panel.appendChild(secimSar);
    panel.appendChild(sonuc);

    pencere({
      baslik: "Denemeyi karşılaştır",
      icerik: panel,
      odak: true,
      eylemler: [{ metin: "Kapat", tur: "hayalet" }],
    });
    const kutu = document.querySelector("#modal .modal");
    if (kutu) kutu.classList.add("modal-karsilastir");
  }

  function karsilastirmaOzeti(a, b) {
    const ha = LGS.puan.hesapla(a);
    const hb = LGS.puan.hesapla(b);
    const puanFark = ondaBir(hb.puan - ha.puan);
    const netFark = Math.round((hb.toplamNet - ha.toplamNet) * 100) / 100;
    const dFark = hb.toplamD - ha.toplamD;
    const yFark = hb.toplamY - ha.toplamY;
    const bFark = hb.toplamB - ha.toplamB;

    const metrikler = [
      {
        etiket: "Puan",
        deger: isaretliOndaBir(puanFark),
        alt: puanBicim(ha.puan) + " → " + puanBicim(hb.puan),
        sinif: farkSinif(puanFark),
      },
      {
        etiket: "Net",
        deger: isaretliNet(netFark),
        alt: netBicim(ha.toplamNet) + " → " + netBicim(hb.toplamNet),
        sinif: farkSinif(netFark),
      },
      {
        etiket: "Doğru",
        deger: isaretliSayi(dFark),
        alt: ha.toplamD + " → " + hb.toplamD,
        sinif: farkSinif(dFark),
      },
      {
        etiket: "Yanlış",
        deger: isaretliSayi(yFark),
        alt: ha.toplamY + " → " + hb.toplamY,
        sinif: farkSinif(yFark, true),
      },
      {
        etiket: "Boş",
        deger: isaretliSayi(bFark),
        alt: ha.toplamB + " → " + hb.toplamB,
        sinif: "ayni",
      },
    ];

    const sar = el("div", { class: "karsilastir-ozet" });
    const izgara = el("div", { class: "karsilastir-metrikler" });
    metrikler.forEach((m) => {
      izgara.appendChild(
        el(
          "div",
          { class: "karsilastir-metrik" },
          el("span", { class: "karsilastir-metrik-etiket", text: m.etiket }),
          el("strong", { class: "karsilastir-metrik-deger " + m.sinif, text: m.deger }),
          el("span", { class: "karsilastir-metrik-alt", text: m.alt })
        )
      );
    });
    sar.appendChild(izgara);

    const cumle =
      puanFark === 0
        ? "İki denemenin puanı aynı."
        : "2. deneme, 1. denemeden " +
          isaretliOndaBir(puanFark) +
          " puan " +
          (puanFark > 0 ? "yüksek." : "düşük.");
    sar.appendChild(el("p", { class: "karsilastir-cumle", text: cumle }));
    return sar;
  }

  function karsilastirmaDersleri(a, b) {
    const ha = LGS.puan.hesapla(a);
    const hb = LGS.puan.hesapla(b);
    const sar = el("div", { class: "karsilastir-dersler" });
    sar.appendChild(el("div", { class: "karsilastir-alt-bas", text: "Ders bazlı net farkı" }));

    const tablo = el("div", {
      class: "karsilastir-tablo",
      role: "table",
      "aria-label": "Ders bazlı net karşılaştırması",
    });
    tablo.appendChild(
      el(
        "div",
        { class: "karsilastir-tablo-bas", role: "row" },
        el("span", { role: "columnheader", text: "Ders" }),
        el("span", { role: "columnheader", text: "1. deneme" }),
        el("span", { role: "columnheader", text: "2. deneme" }),
        el("span", { role: "columnheader", text: "Fark" })
      )
    );

    LGS.DERSLER.forEach((ders) => {
      const da = ha.dersler.find((x) => x.id === ders.id) || { d: 0, y: 0, net: 0 };
      const db = hb.dersler.find((x) => x.id === ders.id) || { d: 0, y: 0, net: 0 };
      const fark = Math.round((db.net - da.net) * 100) / 100;
      tablo.appendChild(
        el(
          "div",
          { class: "karsilastir-tablo-satir", role: "row" },
          el("span", { class: "karsilastir-ders", role: "cell", text: ders.kisa, title: ders.ad }),
          el("span", { role: "cell", text: netBicim(da.net), title: "D " + da.d + " · Y " + da.y }),
          el("span", { role: "cell", text: netBicim(db.net), title: "D " + db.d + " · Y " + db.y }),
          el("span", { class: "karsilastir-fark " + farkSinif(fark), role: "cell", text: isaretliNet(fark) })
        )
      );
    });
    sar.appendChild(tablo);
    return sar;
  }

  function karsilastirmaKonulari(a, b) {
    const aHarita = new Map();
    const bHarita = new Map();
    (a.yanlisKonular || []).forEach((k) => {
      if (k && k.ders && k.unite && k.konu) aHarita.set(konuAnahtari(k), k);
    });
    (b.yanlisKonular || []).forEach((k) => {
      if (k && k.ders && k.unite && k.konu) bHarita.set(konuAnahtari(k), k);
    });

    const yeni = [];
    const duzelen = [];
    const devam = [];
    bHarita.forEach((k, anahtar) => {
      if (aHarita.has(anahtar)) devam.push(k);
      else yeni.push(k);
    });
    aHarita.forEach((k, anahtar) => {
      if (!bHarita.has(anahtar)) duzelen.push(k);
    });

    const sar = el("div", { class: "karsilastir-konular" });
    sar.appendChild(el("div", { class: "karsilastir-alt-bas", text: "Yanlış yapılan konular" }));

    if (!aHarita.size && !bHarita.size) {
      sar.appendChild(
        el("p", {
          class: "ipucu",
          text: "Konu karşılaştırması için denemenin “Yanlışlarım → Yanlış Yaptığım Konular” bölümünden konu işaretle.",
        })
      );
      return sar;
    }

    const gruplar = [
      {
        anahtar: "yeni",
        baslik: "Yeni yanlışlar",
        aciklama: "2. denemede işaretlenen yeni konular",
        liste: yeni,
      },
      {
        anahtar: "duzelen",
        baslik: "Düzelen konular",
        aciklama: "1. denemede vardı, 2. denemede yok",
        liste: duzelen,
      },
      {
        anahtar: "devam",
        baslik: "Devam edenler",
        aciklama: "İki denemede de yanlış yapılan konular",
        liste: devam,
      },
    ];

    const izgara = el("div", { class: "konu-karsilastir-izgara" });
    gruplar.forEach((grup) => {
      const kutu = el("div", { class: "konu-karsilastir-grup " + grup.anahtar });
      kutu.appendChild(
        el(
          "div",
          { class: "konu-karsilastir-bas" },
          el("span", { text: grup.baslik }),
          el("span", { class: "sayac", text: String(grup.liste.length) })
        )
      );
      kutu.appendChild(el("p", { class: "konu-karsilastir-aciklama", text: grup.aciklama }));
      if (!grup.liste.length) {
        kutu.appendChild(el("p", { class: "konu-karsilastir-bos", text: "Yok" }));
      } else {
        const liste = el("div", { class: "konu-karsilastir-liste" });
        grup.liste.forEach((k) => {
          liste.appendChild(
            el(
              "div",
              { class: "konu-karsilastir-satir" },
              el("strong", { text: k.konu }),
              el("span", { text: dersAdi(k.ders) + " · " + k.unite })
            )
          );
        });
        kutu.appendChild(liste);
      }
      izgara.appendChild(kutu);
    });
    sar.appendChild(izgara);
    return sar;
  }

  /* ------------------------------------------------------ deneme menüsü / detay */

  function denemeMenusuAc(id) {
    const d = D.denemeGetir(id);
    if (!d) {
      bildir("Deneme bulunamadı", "hata");
      return;
    }
    const denemeler = D.denemeleriGetir();
    const h = LGS.puan.hesapla(d);
    const hedef = hedefPuanGetir();
    const hedefDurum = hedefKarsilastir(h.puan, hedef);
    const karsilastirilabilir = denemeler.length >= 2;

    const govde = el("div", { class: "deneme-menu" });
    govde.appendChild(
      el(
        "div",
        { class: "deneme-menu-ozet" },
        el(
          "p",
          { class: "deneme-menu-meta", text: tarihBicim(d.tarih) + (d.yayin ? " · " + d.yayin : "") }
        ),
        el(
          "div",
          { class: "deneme-menu-rozetler" },
          el("span", { class: "rozet vurgu", text: "Puan " + puanBicim(h.puan) }),
          el("span", { class: "rozet", text: "Net " + netBicim(h.toplamNet) }),
          el("span", { class: "rozet", text: "D " + h.toplamD + " · Y " + h.toplamY + " · B " + h.toplamB })
        ),
        el("span", {
          class: "deneme-menu-hedef " + hedefDurum.sinif,
          text: "Hedef " + puanBicim(hedef) + " · " + hedefDurum.metin,
        })
      )
    );

    const ogeler = [
      {
        anahtar: "gor",
        ikon: IKON.gor,
        baslik: "Denemeyi gör",
        aciklama: "Puan, ders dağılımı, notlar ve yanlış konular",
        tikla: () => denemeDetayAc(d.id),
      },
      {
        anahtar: "karsilastir",
        ikon: IKON.karsilastir,
        baslik: "Denemeyi karşılaştır",
        aciklama: karsilastirilabilir
          ? "Başka bir denemeyle farkları gör"
          : "Karşılaştırmak için en az 2 deneme gerekli",
        pasif: !karsilastirilabilir,
        tikla: () => denemeKarsilastirmaAc(d.id),
      },
      {
        anahtar: "duzenle",
        ikon: IKON.duzenle,
        baslik: "Denemeyi düzenle",
        aciklama: "Doğru, yanlış, tarih ve notları değiştir",
        tikla: () => denemePenceresi(d.id),
      },
      {
        anahtar: "sil",
        ikon: IKON.sil,
        baslik: "Denemeyi sil",
        aciklama: "Kaydı ve fotoğrafları kalıcı olarak kaldır",
        sil: true,
        tikla: () => silOnayla(d),
      },
    ];

    const liste = el("div", { class: "deneme-menu-liste" });
    ogeler.forEach((o, sira) => {
      const dugme = el(
        "button",
        {
          class: "deneme-menu-oge" + (o.sil ? " sil" : "") + (o.pasif ? " pasif" : ""),
          type: "button",
          "data-eylem": o.anahtar,
          disabled: o.pasif ? true : null,
          onClick: o.tikla,
        },
        el("span", { class: "deneme-menu-ikon", html: o.ikon }),
        el(
          "span",
          { class: "deneme-menu-metin" },
          el("strong", { text: o.baslik }),
          el("span", { text: o.aciklama })
        ),
        o.pasif ? null : el("span", { class: "deneme-menu-ok", html: IKON.ok })
      );
      dugme.style.setProperty("--sira", String(sira));
      liste.appendChild(dugme);
    });
    govde.appendChild(liste);

    pencere({ baslik: d.ad || "İsimsiz deneme", icerik: govde });
  }

  function denemeDetayAc(id) {
    const d = D.denemeGetir(id);
    if (!d) {
      bildir("Deneme bulunamadı", "hata");
      return;
    }
    const h = LGS.puan.hesapla(d);
    const hedef = hedefPuanGetir();
    const hedefDurum = hedefKarsilastir(h.puan, hedef);

    const kap = el("div", { class: "deneme-detay" });
    kap.appendChild(
      el(
        "div",
        { class: "deneme-detay-ust" },
        el(
          "div",
          { class: "deneme-detay-puan" },
          el("span", { class: "deneme-detay-etiket", text: "Tahmini LGS puanı" }),
          el("strong", { class: puanSinif(h.puan), text: puanBicim(h.puan) }),
          el("span", {
            class: "deneme-detay-hedef " + hedefDurum.sinif,
            text: "Hedef " + puanBicim(hedef) + " · " + hedefDurum.metin,
          })
        ),
        el(
          "div",
          { class: "deneme-detay-rozetler" },
          el("span", { class: "rozet vurgu", text: "Net " + netBicim(h.toplamNet) }),
          el("span", { class: "rozet", text: "Doğru " + h.toplamD }),
          el("span", { class: "rozet", text: "Yanlış " + h.toplamY }),
          el("span", { class: "rozet", text: "Boş " + h.toplamB })
        )
      )
    );

    const tablo = el("div", {
      class: "deneme-detay-tablo",
      role: "table",
      "aria-label": "Ders bazlı sonuçlar",
    });
    tablo.appendChild(
      el(
        "div",
        { class: "deneme-detay-satir deneme-detay-bas", role: "row" },
        el("span", { role: "columnheader", text: "Ders" }),
        el("span", { role: "columnheader", text: "D" }),
        el("span", { role: "columnheader", text: "Y" }),
        el("span", { role: "columnheader", text: "B" }),
        el("span", { role: "columnheader", text: "Net" })
      )
    );
    h.dersler.forEach((s) => {
      tablo.appendChild(
        el(
          "div",
          { class: "deneme-detay-satir", role: "row" },
          el("span", { class: "deneme-detay-ders", role: "cell", text: s.kisa, title: s.ad }),
          el("span", { role: "cell", text: String(s.d) }),
          el("span", { role: "cell", text: String(s.y) }),
          el("span", { role: "cell", text: String(s.b) }),
          el("span", { class: "deneme-detay-net", role: "cell", text: netBicim(s.net) })
        )
      );
    });
    kap.appendChild(
      el(
        "div",
        { class: "deneme-detay-bolum" },
        el("div", { class: "karsilastir-alt-bas", text: "Ders bazlı sonuçlar" }),
        tablo
      )
    );

    if (h.hatali && h.hatali.length) {
      kap.appendChild(el("p", { class: "uyari", text: h.hatali.join(" · ") }));
    }

    if (d.notlar) {
      kap.appendChild(
        el(
          "div",
          { class: "deneme-detay-bolum" },
          el("div", { class: "karsilastir-alt-bas", text: "Notlar" }),
          el("p", { class: "deneme-not", text: d.notlar })
        )
      );
    }

    const konular = Array.isArray(d.yanlisKonular) ? d.yanlisKonular : [];
    const konuBolum = el("div", { class: "deneme-detay-bolum" });
    konuBolum.appendChild(
      el("div", {
        class: "karsilastir-alt-bas",
        text: "Yanlış yapılan konular" + (konular.length ? " · " + konular.length : ""),
      })
    );
    if (!konular.length) {
      konuBolum.appendChild(
        el("p", {
          class: "ipucu",
          text: "Bu deneme için henüz yanlış konu işaretlenmemiş. “Yanlışlarım” bölümünden ekleyebilirsin.",
        })
      );
    } else {
      const izgara = el("div", { class: "deneme-detay-konular" });
      konular.forEach((k) => {
        izgara.appendChild(
          el(
            "div",
            { class: "deneme-detay-konu" },
            el("strong", { text: k.konu }),
            el("span", { text: dersAdi(k.ders) + " · " + k.unite })
          )
        );
      });
      konuBolum.appendChild(izgara);
    }
    kap.appendChild(konuBolum);

    pencere({
      baslik: d.ad || "İsimsiz deneme",
      icerik: kap,
      odak: true,
      eylemler: [
        { metin: "Kapat", tur: "hayalet" },
        {
          html: IKON.gor + " Yanlışlarım",
          tur: "hayalet",
          onTikla: () => {
            yanlislarAc(d.id);
            return false;
          },
        },
        {
          html: IKON.lise + " Bu puanla liseler",
          tur: "birincil",
          onTikla: () => {
            LGS.arayuz.pencereKapat();
            LGS.lise.puanaGit(h.puan, d.ad || "Deneme");
            return false;
          },
        },
      ],
    });
  }

  function denemeKarti(d, hedef, onceki) {
    const h = LGS.puan.hesapla(d);
    const hedefDurum = hedefKarsilastir(h.puan, hedef);

    // Hedefe yaklaşma/uzaklaşma, bir önceki (tarih olarak) denemeye göre ölçülür.
    let trend = null;
    if (onceki) {
      const oncekiDurum = hedefKarsilastir(LGS.puan.hesapla(onceki).puan, hedef);
      const degisim = ondaBir(oncekiDurum.uzaklik - hedefDurum.uzaklik);
      if (degisim > 0) {
        trend = { sinif: "yaklasti", metin: "Hedefe " + puanBicim(degisim) + " puan yaklaştın" };
      } else if (degisim < 0) {
        trend = { sinif: "uzaklasti", metin: "Hedeften " + puanBicim(-degisim) + " puan uzaklaştın" };
      } else {
        trend = { sinif: "ayni", metin: "Hedef mesafesi değişmedi" };
      }
    }

    return el(
      "article",
      {
        class: "kart deneme-kart deneme-kart-tiklanabilir",
        role: "button",
        tabindex: "0",
        "aria-haspopup": "dialog",
        "aria-label": (d.ad || "İsimsiz deneme") + " · deneme menüsünü aç",
        onClick: () => denemeMenusuAc(d.id),
        onKeydown: (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            denemeMenusuAc(d.id);
          }
        },
      },
      el(
        "div",
        { class: "deneme-ust" },
        el(
          "div",
          { class: "deneme-bilgi" },
          el("h3", { text: d.ad || "İsimsiz deneme" }),
          el(
            "p",
            { class: "deneme-meta" },
            tarihBicim(d.tarih),
            d.yayin ? " · " + kacis(d.yayin) : ""
          )
        ),
        el("div", { class: "puan-rozet " + puanSinif(h.puan) }, el("strong", { text: puanBicim(h.puan) }), el("span", { text: "puan" }))
      ),
      el(
        "div",
        { class: "deneme-hedef" },
        el(
          "span",
          { class: "hedef-rozet " + hedefDurum.sinif, title: "Kayıtlı hedef puan: " + puanBicim(hedef) },
          el("span", { class: "hedef-rozet-etiket", text: "Hedef " + puanBicim(hedef) }),
          " ",
          el("strong", { text: hedefDurum.metin })
        ),
        trend ? el("span", { class: "hedef-trend " + trend.sinif, text: trend.metin }) : null
      ),
      el(
        "div",
        { class: "deneme-satir" },
        el("span", { class: "rozet", text: "D " + h.toplamD }),
        el("span", { class: "rozet", text: "Y " + h.toplamY }),
        el("span", { class: "rozet", text: "B " + h.toplamB }),
        el("span", { class: "rozet vurgu", text: "Net " + netBicim(h.toplamNet) })
      ),
      d.notlar ? el("p", { class: "deneme-not", text: d.notlar }) : null,
      el(
        "div",
        { class: "deneme-menu-ipucu", "aria-hidden": "true" },
        el(
          "span",
          { class: "deneme-menu-ipucu-sol" },
          el("span", { class: "deneme-menu-ipucu-ikon", html: IKON.menu }),
          "Menüyü aç"
        ),
        el("span", { class: "deneme-menu-ipucu-ok", html: IKON.ok })
      )
    );
  }

  function silOnayla(d) {
    LGS.arayuz.onayla(
      "Denemeyi sil",
      '"' + (d.ad || "İsimsiz deneme") + '" ve buna ait bütün fotoğraflar kalıcı olarak silinecek. Emin misin?',
      "Evet, sil",
      () => {
        D.denemeSil(d.id);
        if (bulutta()) {
          B().denemeSilBulut(d.id).then(
            () => bildir("Deneme silindi"),
            () => {
              B().denemeSilArkaPlan(d.id);
              bildir("Deneme silindi (cihazda; bulut hatası — otomatik denenecek)");
            }
          );
        } else {
          bildir("Deneme silindi");
        }
        LGS.uygulama.ciz();
      }
    );
  }

  /* ---------------------------------------------------------------- düzenleyici */

  function denemePenceresi(id) {
    const deneme = id ? D.denemeGetir(id) : D.bosDeneme();
    if (!deneme) {
      bildir("Deneme bulunamadı", "hata");
      return;
    }
    const kopya = JSON.parse(JSON.stringify(deneme));
    const hedef = hedefPuanGetir();

    const form = el("div", { class: "form" });

    const adGir = el("input", { type: "text", value: kopya.ad, placeholder: "örn. 3D Yayınları - Deneme 4" });
    const yayinGir = el("input", { type: "text", value: kopya.yayin, placeholder: "örn. Apotemi, Bilgi Sarmal" });
    const tarihGir = el("input", { type: "date", value: kopya.tarih });
    const notGir = el("textarea", {
      rows: "3",
      placeholder: "Bu denemede neyi iyi / kötü yaptın? Gelecek denemeye not düş.",
    });
    notGir.value = kopya.notlar || "";

    form.appendChild(
      el("div", { class: "alan-izgara" }, alan("Deneme adı", adGir), alan("Yayın / kaynak", yayinGir))
    );
    form.appendChild(alan("Tarih", tarihGir));

    // Canlı puan kutusu
    const canli = el("div", { class: "canli-puan" });
    form.appendChild(canli);

    // Ders tablosu
    const tablo = el("div", { class: "tablo" });
    tablo.appendChild(
      el(
        "div",
        { class: "tablo-bas" },
        el("span", { class: "s-ders", text: "Ders" }),
        el("span", { class: "s-soru", text: "Soru" }),
        el("span", { class: "s-giris", text: "Doğru" }),
        el("span", { class: "s-giris", text: "Yanlış" }),
        el("span", { class: "s-sonuc", text: "Net" })
      )
    );

    const netHucreleri = {};
    const sayiGirleri = {};
    LGS.DERSLER.forEach((ders) => {
      const v = kopya.dersler[ders.id] || { d: 0, y: 0 };
      const netKutu = el("span", { class: "s-sonuc net-deger", text: "0" });
      netHucreleri[ders.id] = netKutu;

      const dGir = el("input", { type: "number", min: "0", max: String(ders.soru), value: String(v.d), class: "sayi-giris" });
      const yGir = el("input", { type: "number", min: "0", max: String(ders.soru), value: String(v.y), class: "sayi-giris" });
      sayiGirleri[ders.id] = { d: dGir, y: yGir };

      tablo.appendChild(
        el(
          "div",
          { class: "tablo-satir" },
          el("span", { class: "s-ders", text: ders.kisa, title: ders.ad }),
          el("span", { class: "s-soru", text: ders.soru }),
          el("span", { class: "s-giris" }, dGir),
          el("span", { class: "s-giris" }, yGir),
          el("span", { class: "s-sonuc" }, netKutu)
        )
      );
    });

    function tabloyuGuncelle() {
      const anlik = veriyiTopla();
      const h = LGS.puan.hesapla(anlik);
      const hedefDurum = hedefKarsilastir(h.puan, hedef);
      LGS.DERSLER.forEach((ders) => {
        const satir = h.dersler.find((x) => x.id === ders.id);
        netHucreleri[ders.id].textContent = netBicim(satir.net);
        netHucreleri[ders.id].className = "s-sonuc net-deger" + (satir.net > 0 ? " dolu" : "");
      });
      canli.innerHTML = "";
      canli.appendChild(
        el(
          "div",
          { class: "canli-ic" },
          el("span", { class: "canli-etiket", text: "Tahmini LGS puanın" }),
          el("strong", { class: "canli-puan-sayi " + puanSinif(h.puan), text: puanBicim(h.puan) }),
          el("div", { class: "canli-net", text: "Toplam net " + netBicim(h.toplamNet) + " / " + LGS.TOPLAM_SORU }),
          el("div", { class: "canli-ozet", text: "D " + h.toplamD + " · Y " + h.toplamY + " · B " + h.toplamB }),
          el(
            "div",
            { class: "canli-hedef " + hedefDurum.sinif },
            el("span", { class: "canli-hedef-etiket", text: "Hedef " + puanBicim(hedef) }),
            " ",
            el("strong", { text: hedefDurum.metin })
          )
        )
      );
      if (h.hatali.length) {
        canli.appendChild(el("p", { class: "uyari", text: h.hatali.join(" · ") }));
      }
    }

    function veriyiTopla() {
      const d = {
        id: kopya.id,
        ad: adGir.value,
        yayin: yayinGir.value,
        tarih: tarihGir.value,
        notlar: notGir.value,
        olusturma: kopya.olusturma,
        dersler: {},
      };
      LGS.DERSLER.forEach((ders) => {
        const g = sayiGirleri[ders.id];
        d.dersler[ders.id] = { d: Number(g.d.value) || 0, y: Number(g.y.value) || 0 };
      });
      return d;
    }

    tablo.querySelectorAll("input").forEach((g) => {
      g.addEventListener("input", () => {
        tabloyuGuncelle();
      });
    });

    form.appendChild(el("p", { class: "bolum-baslik yeni" }, "Ders bazlı sonuçlar"));
    form.appendChild(tablo);
    form.appendChild(
      el("p", {
        class: "ipucu",
        text: "Net = Doğru − (Yanlış ÷ 3). Puan = 194,75 + her dersin neti × katsayısı (Türkçe/Mat/Fen ×4 civarı). Bu bir tahmindir, resmî MEB puanı değildir.",
      })
    );

    form.appendChild(alan("Notlar", notGir));
    tabloyuGuncelle();

    pencere({
      baslik: id ? "Denemeyi düzenle" : "Yeni deneme",
      icerik: form,
      odak: !!id,
      eylemler: [
        { metin: "Vazgeç", tur: "hayalet" },
        {
          html: '<svg class="satir-ikon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/></svg> Liseler',
          tur: "hayalet",
          onTikla: () => {
            // Kaydetmeden: formdaki güncel değerlerle liselere bak
            const veri = veriyiTopla();
            const hh = LGS.puan.hesapla(veri);
            LGS.arayuz.pencereKapat();
            LGS.lise.puanaGit(hh.puan, (veri.ad || "").trim() || "Deneme");
            return false;
          },
        },
        {
          metin: "Kaydet",
          tur: "birincil",
          onTikla: async () => {
            const veri = veriyiTopla();
            if (!veri.ad.trim()) veri.ad = "İsimsiz deneme";
            D.denemeKaydet(veri);
            if (bulutta()) {
              try {
                await B().denemeYukle(veri);
                bildir("Deneme kaydedildi");
              } catch (e) {
                bildir("Deneme cihaza kaydedildi; bulut hatası — otomatik tekrar denenecek", "hata");
              }
            } else {
              bildir("Deneme kaydedildi");
            }
            LGS.uygulama.ciz();
          },
        },
      ],
    });
  }

  function alan(etiket, oge) {
    return el("label", { class: "alan" }, el("span", { class: "alan-etiket", text: etiket }), oge);
  }

  /* ---------------------------------------------------------------- fotoğraflar */

  /* ------------------------------------------------------- yanlışlarım */

  function yanlislarAc(denemeId, baslangic) {
    const deneme = D.denemeGetir(denemeId);
    if (!deneme) return;

    const kap = el("div", { class: "foto-bolum" });
    const sekmeCubugu = el("div", { class: "modal-sekmeler", role: "tablist" });
    const icerikSorular = el("div", { class: "modal-sekme-icerik" });
    const icerikKonular = el("div", { class: "modal-sekme-icerik" });
    kap.appendChild(sekmeCubugu);
    kap.appendChild(icerikSorular);
    kap.appendChild(icerikKonular);

    const sekmeler = [
      { id: "sorular", metin: '<svg class="satir-ikon" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8.5 7l1.5-2.5h4L15.5 7"/></svg> Yanlış Yaptığım Sorular', kap: icerikSorular },
      { id: "konular", metin: '<svg class="satir-ikon" viewBox="0 0 24 24"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14.5 6.5l3 3"/></svg> Yanlış Yaptığım Konular', kap: icerikKonular },
    ];
    const dugmeler = {};
    sekmeler.forEach((s) => {
      const b = el("button", {
        class: "modal-sekme",
        role: "tab",
        html: s.metin,
        onClick: () => sekmeGoster(s.id),
      });
      dugmeler[s.id] = b;
      sekmeCubugu.appendChild(b);
    });

    function sekmeGoster(id) {
      sekmeler.forEach((s) => {
        const acik = s.id === id;
        s.kap.hidden = !acik;
        dugmeler[s.id].classList.toggle("etkin", acik);
        dugmeler[s.id].setAttribute("aria-selected", acik ? "true" : "false");
      });
    }

    sorularSekmesiniCiz(deneme, icerikSorular);
    konularSekmesiniCiz(denemeId, icerikKonular);
    sekmeGoster(baslangic === "konular" ? "konular" : "sorular");

    pencere({
      baslik: (deneme.ad || "Deneme") + " · Yanlışlarım",
      icerik: kap,
      odak: true,
      eylemler: [{ metin: "Kapat", tur: "hayalet", onTikla: () => LGS.uygulama.ciz() }],
    });
  }

  function fotograflariAc(denemeId) {
    yanlislarAc(denemeId, "sorular");
  }

  function konulariKaydet(denemeId, liste) {
    const d = D.denemeGetir(denemeId);
    if (!d) return false;
    d.yanlisKonular = liste;
    D.denemeKaydet(d);
    if (bulutta()) B().denemeYukle(d).catch(() => {});
    return true;
  }

  function konuAnahtari(k) {
    return k.ders + "|" + k.unite + "|" + k.konu;
  }

  function dersAdi(dersId) {
    const d = (LGS.DERSLER || []).find((x) => x.id === dersId);
    if (!d) return dersId;
    return dersId === "yabanci" ? "Yabancı Dil (İngilizce)" : d.ad;
  }

  function konularSekmesiniCiz(denemeId, kap) {
    const tazeListe = () => (D.denemeGetir(denemeId) || {}).yanlisKonular || [];

    const form = el("div", { class: "konu-form" });
    const dersSec = el("select", { class: "secim", "aria-label": "Ders" });
    const uniteSec = el("select", { class: "secim", "aria-label": "Ünite" });
    const konuSec = el("select", { class: "secim", "aria-label": "Konu" });
    const ekleBtn = el("button", { class: "btn birincil", text: "+ Ekle" });

    function secDoldur(sec, secenekler, yerTutucu) {
      sec.innerHTML = "";
      sec.appendChild(el("option", { value: "", text: yerTutucu }));
      secenekler.forEach((s) => sec.appendChild(el("option", { value: s, text: s })));
    }

    function uniteListesi(dersId) {
      return ((typeof KONULAR !== "undefined" && KONULAR[dersId]) || []).map((u) => u.u);
    }

    function konuListesi(dersId, unite) {
      const u = ((typeof KONULAR !== "undefined" && KONULAR[dersId]) || []).find((x) => x.u === unite);
      return u ? u.k : [];
    }

    // option value'ları ders id'si olur
    dersSec.innerHTML = "";
    dersSec.appendChild(el("option", { value: "", text: "Ders seç" }));
    (LGS.DERSLER || []).forEach((d) => dersSec.appendChild(el("option", { value: d.id, text: dersAdi(d.id) })));

    dersSec.addEventListener("change", () => {
      secDoldur(uniteSec, uniteListesi(dersSec.value), "Ünite seç");
      secDoldur(konuSec, [], "Önce ünite seç");
    });
    uniteSec.addEventListener("change", () => {
      secDoldur(konuSec, konuListesi(dersSec.value, uniteSec.value), "Konu seç");
    });
    secDoldur(uniteSec, [], "Önce ders seç");
    secDoldur(konuSec, [], "Önce ünite seç");

    const listeKap = el("div", { class: "konu-liste" });

    function listeyiCiz() {
      listeKap.innerHTML = "";
      const liste = tazeListe();
      if (!liste.length) {
        listeKap.appendChild(el("p", { class: "ipucu ortalı", text: "Bu denemede yanlış yapılan konu eklemedin. Yukarıdan ders → ünite → konu seçip Ekle'ye bas." }));
        return;
      }
      liste.forEach((k, i) => {
        const satir = el(
          "div",
          { class: "konu-satir" },
          el(
            "div",
            { class: "konu-bilgi" },
            el("strong", { text: k.konu }),
            el("span", { text: dersAdi(k.ders) + " · " + k.unite })
          ),
          el("button", {
            class: "ikon-btn kucuk sil",
            title: "Konuyu kaldır",
            html: "&#215;",
            onClick: () => {
              const guncel = tazeListe().filter((_, j) => j !== i);
              konulariKaydet(denemeId, guncel);
              listeyiCiz();
              bildir("Konu kaldırıldı");
            },
          })
        );
        listeKap.appendChild(satir);
      });
    }

    ekleBtn.addEventListener("click", () => {
      const ders = dersSec.value;
      const unite = uniteSec.value;
      const konu = konuSec.value;
      if (!ders || !unite || !konu) {
        bildir("Önce ders, ünite ve konu seç", "hata");
        return;
      }
      const yeni = { ders: ders, unite: unite, konu: konu };
      const liste = tazeListe();
      if (liste.some((k) => konuAnahtari(k) === konuAnahtari(yeni))) {
        bildir("Bu konu zaten ekli", "hata");
        return;
      }
      liste.push(yeni);
      konulariKaydet(denemeId, liste);
      listeyiCiz();
      bildir("Konu eklendi");
    });

    form.appendChild(alan("Ders", dersSec));
    form.appendChild(alan("Ünite", uniteSec));
    form.appendChild(alan("Konu", konuSec));
    form.appendChild(ekleBtn);
    kap.appendChild(form);
    kap.appendChild(el("p", { class: "ipucu", text: "Eklediğin konular bu denemeye kaydedilir ve Konular sekmesinde hangi denemede yanlış yaptığını gösterir." }));
    kap.appendChild(listeKap);
    listeyiCiz();
  }

  function sorularSekmesiniCiz(deneme, kap) {
    const denemeId = deneme.id;

    const girdi = el("input", {
      type: "file",
      accept: "image/*",
      multiple: true,
      class: "gizli",
      id: "foto-girdi",
    });
    girdi.addEventListener("change", () => {
      const dosyalar = Array.prototype.slice.call(girdi.files || []);
      if (!dosyalar.length) return;
      girdi.disabled = true;
      bildir(dosyalar.length + " fotoğraf işleniyor…");
      let bitti = 0;
      let bulutHata = false;
      const bitir = () => {
        girdi.disabled = false;
        if (bulutta() && bulutHata) bildir("Fotoğraflar eklendi (cihaza; bulut hatası — otomatik denenecek)", "hata");
        else if (bulutta()) bildir("Fotoğraflar eklendi");
        else bildir("Fotoğraflar eklendi");
        LGS.uygulama.ciz();
        const g = document.getElementById("galeri");
        if (g) galeriyiCiz(denemeId, g);
      };
      dosyalar.forEach((dosya) => {
        D.resmiKucult(dosya)
          .then((kucuk) =>
            D.fotoEkle(denemeId, { ad: dosya.name.replace(/\.[^.]+$/, "") || "Yanlışlar", veri: kucuk.veri, tur: kucuk.tur, boyut: kucuk.boyut })
          )
          .then((tam) => {
            if (!bulutta()) return;
            return B().fotoYukle(denemeId, tam).catch(() => {
              bulutHata = true;
            });
          })
          .then(() => {
            bitti++;
            if (bitti === dosyalar.length) bitir();
          })
          .catch((e) => {
            console.error(e);
            bitti++;
            bildir("Fotoğraf eklenemedi: " + dosya.name, "hata");
            if (bitti === dosyalar.length) bitir();
          });
      });
    });

    kap.appendChild(girdi);
    kap.appendChild(
      el(
        "button",
        {
          class: "btn birincil genis",
          html: '<svg class="satir-ikon" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8.5 7l1.5-2.5h4L15.5 7"/></svg> Yanlış fotoğrafı yükle',
          onClick: () => girdi.click(),
        }
      )
    );
    kap.appendChild(el("p", { class: "ipucu", text: "Telefondan çektiğin fotoğrafları da seçebilirsin. Görseller cihazında kalır, internet'e yüklenmez." }));

    const galeri = el("div", { class: "galeri", id: "galeri" });
    kap.appendChild(galeri);

    galeriyiCiz(denemeId, galeri);
  }

  function galeriyiCiz(denemeId, galeri) {
    galeri.innerHTML = "";
    D.fotoListele(denemeId).then((fotolar) => {
      if (!fotolar.length) {
        galeri.appendChild(el("p", { class: "ipucu ortalı", text: "Bu denemeye henüz fotoğraf eklemedin." }));
        return;
      }
      fotolar.forEach((f) => {
        const kart = el("div", { class: "foto-kart" });
        const img = el("img", { src: f.veri, alt: f.ad, loading: "lazy" });
        img.addEventListener("click", () => LGS.arayuz.fotografGoster(f));
        kart.appendChild(img);
        kart.appendChild(
          el(
            "div",
            { class: "foto-etiket" },
            el("span", { text: f.ad }),
            el("button", {
              class: "ikon-btn kucuk sil",
              title: "Fotoğrafı sil",
              html: "&#215;",
              onClick: (ev) => {
                ev.stopPropagation();
                LGS.arayuz.onayla("Fotoğrafı sil", '"' + f.ad + '" silinecek.', "Sil", () => {
                  D.fotoSil(f.id).then(() => {
                    kart.remove();
                    if (bulutta()) {
                      B().fotoSilBulut(f.id).then(
                        () => bildir("Fotoğraf silindi"),
                        () => {
                          B().fotoSilArkaPlan(f.id);
                          bildir("Fotoğraf silindi (cihazda; bulut hatası — otomatik denenecek)");
                        }
                      );
                    } else {
                      bildir("Fotoğraf silindi");
                    }
                  });
                });
              },
            })
          )
        );
        galeri.appendChild(kart);
      });
    });
  }

  LGS.denemeler = { ciz, denemePenceresi, fotograflariAc, yanlislarAc, alan };
})(window.LGS);
