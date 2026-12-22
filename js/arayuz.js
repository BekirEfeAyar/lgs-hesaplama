/* ==========================================================================
   Arayüz yardımcıları: DOM kurma, bildirim, pencere, fotoğraf görüntüleyici
   ========================================================================== */

(function (LGS) {
  "use strict";

  /* ------------------------------------------------------------ DOM kurma */

  /**
   * Etiket + öznitelik + çocuklardan öğe kurar.
   * el("div", {class:"kart"}, "metin", digerOge)
   */
  function el(etiket, oznitelikler) {
    const oge = document.createElement(etiket);
    if (oznitelikler) {
      Object.keys(oznitelikler).forEach((k) => {
        const v = oznitelikler[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") oge.className = v;
        else if (k === "html") oge.innerHTML = v;
        else if (k === "text") oge.textContent = v;
        // addEventListener olay adları küçük harf duyarlıdır: onClick -> "click"
        else if (k.startsWith("on") && typeof v === "function")
          oge.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === "style" && typeof v === "object") Object.assign(oge.style, v);
        else oge.setAttribute(k, v === true ? "" : v);
      });
    }
    for (let i = 2; i < arguments.length; i++) {
      const c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) c.forEach((x) => x && oge.appendChild(typeof x === "string" ? document.createTextNode(x) : x));
      else oge.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return oge;
  }

  /** HTML kaçışı — kullanıcı girdisini güvenle basar. */
  function kacis(s) {
    return String(s === null || s === undefined ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const $ = (sec) => document.querySelector(sec);
  const $$ = (sec) => Array.prototype.slice.call(document.querySelectorAll(sec));

  /* ------------------------------------------------------------ bildirim */

  let toastZaman = null;
  function bildir(mesaj, tur) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = mesaj;
    t.className = "toast gor" + (tur ? " " + tur : "");
    clearTimeout(toastZaman);
    toastZaman = setTimeout(() => (t.className = "toast"), 2600);
  }

  /* ------------------------------------------------------------ pencere */

  let kapatmaDuzenleyici = null;

  /**
   * Modal pencere açar.
   * @param {Object} secenekler {baslik, icerik(HTMLElement|string), eylemler:[{metin,tur,onTikla}], odak?:boolean}
   *   odak true ise arka plan biraz daha karartılır ve modal öne çıkarılır.
   */
  function pencere(secenekler) {
    secimKapat(false);
    const katman = $("#modal");
    katman.innerHTML = "";
    katman.hidden = false;
    katman.classList.toggle("modal-odak", !!secenekler.odak);
    kapatmaDuzenleyici = secenekler.kapatildiginda || null;

    const kutu = el("div", { class: "modal", role: "dialog", "aria-modal": "true" });
    kutu.appendChild(
      el(
        "div",
        { class: "modal-bas" },
        el("h3", { text: secenekler.baslik || "" }),
        el("button", { class: "modal-x", "aria-label": "Kapat", onClick: pencereKapat, html: "&#215;" })
      )
    );

    const govde = el("div", { class: "modal-govde" });
    if (typeof secenekler.icerik === "string") govde.innerHTML = secenekler.icerik;
    else govde.appendChild(secenekler.icerik);
    kutu.appendChild(govde);

    if (secenekler.eylemler && secenekler.eylemler.length) {
      const satir = el("div", { class: "modal-alt" });
      secenekler.eylemler.forEach((e) => {
        satir.appendChild(
          el("button", {
            class: "btn " + (e.tur || "hayalet"),
            ...(e.html ? { html: e.html } : { text: e.metin }),
            onClick: () => {
              if (!e.onTikla) return pencereKapat();
              const sonuc = e.onTikla();
              if (sonuc !== false) pencereKapat();
            },
          })
        );
      });
      kutu.appendChild(satir);
    }

    katman.appendChild(kutu);
    secimleriGelistir(govde);
    katman.onclick = (ev) => {
      if (ev.target === katman) pencereKapat();
    };
    const kapat = kutu.querySelector(".modal-x");
    if (kapat) kapat.focus();
  }

  function pencereKapat() {
    secimKapat(false);
    const katman = $("#modal");
    katman.hidden = true;
    katman.classList.remove("modal-odak");
    katman.innerHTML = "";
    if (kapatmaDuzenleyici) kapatmaDuzenleyici();
    kapatmaDuzenleyici = null;
  }

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      const katman = $("#modal");
      if (katman && !katman.hidden) pencereKapat();
    }
  });

  /** Onay penceresi. */
  function onayla(baslik, mesaj, onayMetni, geriCagir) {
    pencere({
      baslik: baslik,
      icerik: el("p", { class: "modal-mesaj", text: mesaj }),
      eylemler: [
        { metin: "Vazgeç", tur: "hayalet" },
        {
          metin: onayMetni || "Evet, sil",
          tur: "tehlike",
          onTikla: () => {
            geriCagir();
          },
        },
      ],
    });
  }

  /* ------------------------------------------------------------ özel seçim */

  let secimSayac = 0;
  let acikSecim = null;
  let secimDinleyiciKuruldu = false;

  function secimHareketAzaltilsin() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /** Açık olan özel seçim listesini kapatır. */
  function secimKapat(odagaDon) {
    if (!acikSecim) return;
    const k = acikSecim;
    acikSecim = null;
    k.kapat(!!odagaDon);
  }

  function secimDinleyicileriniKur() {
    if (secimDinleyiciKuruldu) return;
    secimDinleyiciKuruldu = true;

    document.addEventListener(
      "pointerdown",
      (ev) => {
        if (!acikSecim) return;
        if (acikSecim.icinde(ev.target)) return;
        secimKapat(false);
      },
      true
    );

    document.addEventListener(
      "keydown",
      (ev) => {
        if (ev.key !== "Escape" || !acikSecim) return;
        ev.preventDefault();
        ev.stopPropagation();
        secimKapat(true);
      },
      true
    );

    window.addEventListener("resize", () => secimKapat(false));

    window.addEventListener(
      "scroll",
      (ev) => {
        if (!acikSecim) return;
        if (ev.target && ev.target.nodeType && acikSecim.liste.contains(ev.target)) return;
        secimKapat(false);
      },
      true
    );
  }

  /**
   * Yerel <select> öğesini temaya uygun, Dock tarzı büyüyen özel
   * açılır menüye dönüştürür. Yerel select DOM'da kalır; değer ve change
   * olayları iki yönlü eşitlenir.
   */
  function secimGelistir(select) {
    if (!select || select.dataset.secimHazir === "1" || select.classList.contains("secim-yerel")) return;
    select.dataset.secimHazir = "1";
    secimDinleyicileriniKur();

    const listeId = "secim-liste-" + ++secimSayac;
    const kutu = document.createElement("span");
    kutu.className = "secim-kutu";

    const dugme = document.createElement("button");
    dugme.type = "button";
    dugme.className = "secim-dugme";
    dugme.setAttribute("aria-haspopup", "listbox");
    dugme.setAttribute("aria-expanded", "false");
    dugme.setAttribute("aria-controls", listeId);
    const etiket = select.getAttribute("aria-label");
    if (etiket) dugme.setAttribute("aria-label", etiket);
    dugme.innerHTML =
      '<span class="secim-deger"></span><span class="secim-ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span>';
    const deger = dugme.querySelector(".secim-deger");

    const liste = document.createElement("div");
    liste.className = "secim-liste";
    liste.id = listeId;
    liste.setAttribute("role", "listbox");
    if (etiket) liste.setAttribute("aria-label", etiket);
    liste.hidden = true;

    select.parentNode.insertBefore(kutu, select);
    kutu.appendChild(dugme);
    kutu.appendChild(select);
    select.classList.add("secim-yerel");
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");

    let satirlar = [];
    let olcumler = [];
    let etkin = -1;
    let acik = false;
    let raf = 0;
    let sonY = 0;
    let sonVar = false;
    let yazilan = "";
    let yazmaZaman = 0;
    let imza = "";

    const opsiyonlar = () => Array.prototype.slice.call(select.options || []);
    const imzaHesapla = () =>
      opsiyonlar()
        .map((o) => o.value + "\u0001" + o.text + "\u0001" + (o.disabled ? "1" : "0"))
        .join("\u0002");

    function degeriGuncelle() {
      const opts = opsiyonlar();
      const idx = select.selectedIndex;
      const secili = idx >= 0 ? opts[idx] : null;
      deger.textContent = secili ? secili.text : "";
      dugme.title = secili ? secili.text : "";
      dugme.disabled = !!select.disabled;
      satirlar.forEach((s, i) => {
        const aktif = i === idx;
        s.classList.toggle("secili", aktif);
        s.setAttribute("aria-selected", aktif ? "true" : "false");
        if (opts[i]) s.disabled = !!opts[i].disabled;
      });
      if (select.disabled && acik) kapat(false);
    }

    function satirlariKur() {
      liste.innerHTML = "";
      satirlar = [];
      olcumler = [];
      etkin = -1;
      opsiyonlar().forEach((opt, i) => {
        const satir = document.createElement("button");
        satir.type = "button";
        satir.className = "secim-sec";
        satir.id = listeId + "-" + i;
        satir.setAttribute("role", "option");
        satir.setAttribute("tabindex", "-1");
        satir.dataset.deger = opt.value;
        if (opt.disabled) satir.disabled = true;
        const nokta = document.createElement("span");
        nokta.className = "secim-sec-nokta";
        nokta.setAttribute("aria-hidden", "true");
        const metin = document.createElement("span");
        metin.className = "secim-sec-metin";
        metin.textContent = opt.text;
        satir.appendChild(nokta);
        satir.appendChild(metin);
        satir.addEventListener("click", () => sec(i));
        liste.appendChild(satir);
        satirlar.push(satir);
      });
      imza = imzaHesapla();
      degeriGuncelle();
    }

    function degerSenkron() {
      if (!select.isConnected) return;
      if (select.options.length !== satirlar.length) satirlariKur();
      else degeriGuncelle();
    }

    // Programatik `select.value = ...` atamalarında özel arayüzü eşitle.
    const proto = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
    if (proto && proto.get && proto.set) {
      try {
        Object.defineProperty(select, "value", {
          configurable: true,
          enumerable: false,
          get() {
            return proto.get.call(this);
          },
          set(v) {
            proto.set.call(this, v);
            degerSenkron();
          },
        });
      } catch (e) {}
    }

    const gozlemci = new MutationObserver(() => {
      if (!kutu.isConnected) return;
      if (imzaHesapla() !== imza) satirlariKur();
      else degeriGuncelle();
    });
    gozlemci.observe(select, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["disabled", "label", "selected"],
    });

    function olcumAl() {
      olcumler = satirlar.map((s) => s.offsetTop + s.offsetHeight / 2);
    }

    function konumlandir() {
      const r = dugme.getBoundingClientRect();
      liste.style.left = "0px";
      liste.style.top = "0px";
      liste.style.bottom = "auto";
      liste.style.minWidth = Math.max(0, Math.round(r.width)) + "px";
      liste.style.maxHeight = "none";
      liste.classList.remove("yukari");

      // offsetWidth/Height transformdan etkilenmez; açılış animasyonu sırasında güvenli ölçüm.
      const dogalYukseklik = liste.offsetHeight;
      const genislik = liste.offsetWidth;
      const bosluk = 6;
      const altAlan = window.innerHeight - r.bottom - 12;
      const ustAlan = r.top - 12;
      let yukari = false;
      if (altAlan < Math.min(dogalYukseklik, 220) && ustAlan > altAlan) yukari = true;
      const maxYukseklik = Math.max(120, Math.min(340, yukari ? ustAlan : altAlan));
      liste.style.maxHeight = Math.round(maxYukseklik) + "px";
      const yukseklik = Math.min(dogalYukseklik, maxYukseklik);
      let ust = yukari ? r.top - yukseklik - bosluk : r.bottom + bosluk;
      ust = Math.max(8, Math.min(window.innerHeight - yukseklik - 8, ust));

      let sol = r.left;
      if (sol + genislik > window.innerWidth - 12) sol = window.innerWidth - 12 - genislik;
      sol = Math.max(12, sol);

      liste.style.left = Math.round(sol) + "px";
      liste.style.top = Math.round(ust) + "px";
      liste.classList.toggle("yukari", yukari);
      olcumAl();
    }

    function satiraKaydir(satir) {
      const ust = satir.offsetTop;
      const alt = ust + satir.offsetHeight;
      if (ust < liste.scrollTop + 4) liste.scrollTop = Math.max(0, ust - 6);
      else if (alt > liste.scrollTop + liste.clientHeight - 4) liste.scrollTop = alt - liste.clientHeight + 6;
    }

    function etkinGuncelle(kaydir) {
      satirlar.forEach((s, i) => {
        s.classList.toggle("etkin", i === etkin);
        s.style.transform = "";
      });
      if (etkin >= 0 && satirlar[etkin]) {
        dugme.setAttribute("aria-activedescendant", satirlar[etkin].id);
        if (kaydir) satiraKaydir(satirlar[etkin]);
      } else {
        dugme.removeAttribute("aria-activedescendant");
      }
    }

    function kapat(odagaDon) {
      if (!acik) return;
      acik = false;
      kutu.classList.remove("acik");
      dugme.setAttribute("aria-expanded", "false");
      dugme.removeAttribute("aria-activedescendant");
      liste.hidden = true;
      liste.classList.remove("yukari");
      if (liste.parentNode) liste.parentNode.removeChild(liste);
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      satirlar.forEach((s) => {
        s.style.transform = "";
        s.classList.remove("etkin");
      });
      sonVar = false;
      if (acikSecim && acikSecim.kapat === kapat) acikSecim = null;
      if (odagaDon && dugme.isConnected) dugme.focus({ preventScroll: true });
    }

    function ac() {
      if (acik || dugme.disabled || !select.isConnected) return;
      secimKapat(false);
      if (!satirlar.length) satirlariKur();
      if (!satirlar.length) return;
      acik = true;
      kutu.classList.add("acik");
      dugme.setAttribute("aria-expanded", "true");
      document.body.appendChild(liste);
      liste.hidden = false;
      liste.scrollTop = 0;
      etkin = select.selectedIndex >= 0 ? select.selectedIndex : 0;
      etkinGuncelle(false);
      konumlandir();
      if (satirlar[etkin]) satiraKaydir(satirlar[etkin]);
      sonVar = false;
      acikSecim = {
        kapat,
        liste,
        icinde(t) {
          return kutu.contains(t) || liste.contains(t);
        },
      };
    }

    function dockHesapla() {
      raf = 0;
      if (!acik || !sonVar || secimHareketAzaltilsin()) return;
      const lr = liste.getBoundingClientRect();
      const py = sonY - lr.top - liste.clientTop + liste.scrollTop;
      const yaricap = 76;
      const buyume = 0.09;
      for (let i = 0; i < satirlar.length; i++) {
        const orta = olcumler[i];
        if (orta === undefined) continue;
        const oran = Math.max(0, 1 - Math.abs(py - orta) / yaricap);
        const yumusak = oran * oran * (3 - 2 * oran);
        const olcek = 1 + buyume * yumusak;
        satirlar[i].style.transform = olcek > 1.002 ? "scale(" + olcek.toFixed(3) + ")" : "";
      }
    }

    function dockIste() {
      if (!raf) raf = requestAnimationFrame(dockHesapla);
    }

    liste.addEventListener("pointermove", (ev) => {
      if (ev.pointerType === "touch" || secimHareketAzaltilsin()) return;
      sonY = ev.clientY;
      sonVar = true;
      if (dugme.hasAttribute("aria-activedescendant")) {
        satirlar.forEach((s) => s.classList.remove("etkin"));
        dugme.removeAttribute("aria-activedescendant");
      }
      dockIste();
    });

    liste.addEventListener("pointerleave", () => {
      sonVar = false;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      satirlar.forEach((s) => (s.style.transform = ""));
    });

    liste.addEventListener("scroll", () => {
      if (sonVar) dockIste();
    });

    function secEtkinYon(yon) {
      const n = satirlar.length;
      if (!n) return;
      let i = etkin;
      for (let k = 0; k < n; k++) {
        i = (i + yon + n) % n;
        if (!satirlar[i].disabled) {
          etkin = i;
          break;
        }
      }
      etkinGuncelle(true);
    }

    function secEtkinSinir(ilk) {
      for (let i = 0; i < satirlar.length; i++) {
        const j = ilk ? i : satirlar.length - 1 - i;
        if (!satirlar[j].disabled) {
          etkin = j;
          break;
        }
      }
      etkinGuncelle(true);
    }

    function sec(i) {
      const opts = opsiyonlar();
      if (!opts[i] || opts[i].disabled) return;
      const eski = select.value;
      const yeni = opts[i].value;
      kapat(false);
      if (yeni !== eski) {
        select.value = yeni;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      if (dugme.isConnected) dugme.focus({ preventScroll: true });
    }

    dugme.addEventListener("click", () => {
      if (acik) kapat(true);
      else ac();
    });

    dugme.addEventListener("keydown", (ev) => {
      if (dugme.disabled) return;
      const k = ev.key;
      if (!acik) {
        if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || k === " ") {
          ev.preventDefault();
          ac();
        }
        return;
      }
      if (k === "ArrowDown") {
        ev.preventDefault();
        secEtkinYon(1);
      } else if (k === "ArrowUp") {
        ev.preventDefault();
        secEtkinYon(-1);
      } else if (k === "Home") {
        ev.preventDefault();
        secEtkinSinir(true);
      } else if (k === "End") {
        ev.preventDefault();
        secEtkinSinir(false);
      } else if (k === "Enter" || k === " ") {
        ev.preventDefault();
        if (etkin >= 0) sec(etkin);
      } else if (k === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        kapat(true);
      } else if (k === "Tab") {
        kapat(false);
      } else if (k.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        const simdi = Date.now();
        yazilan = simdi - yazmaZaman > 600 ? k : yazilan + k;
        yazmaZaman = simdi;
        const q = yazilan.toLocaleLowerCase("tr");
        const opts = opsiyonlar();
        const basla = (etkin >= 0 ? etkin : 0) + 1;
        for (let adim = 0; adim < opts.length; adim++) {
          const i = (basla + adim) % opts.length;
          if (satirlar[i].disabled) continue;
          if ((opts[i].text || "").toLocaleLowerCase("tr").startsWith(q)) {
            etkin = i;
            etkinGuncelle(true);
            break;
          }
        }
      }
    });

    satirlariKur();
  }

  /** Kök içindeki geliştirilmemiş tüm .secim select'lerini geliştirir. */
  function secimleriGelistir(kok) {
    if (!kok) return;
    if (kok.nodeType === 1 && kok.matches && kok.matches("select.secim:not(.secim-yerel)")) secimGelistir(kok);
    if (!kok.querySelectorAll) return;
    Array.prototype.forEach.call(kok.querySelectorAll("select.secim:not(.secim-yerel)"), secimGelistir);
  }

  /* ------------------------------------------------------------ fotoğraf görüntüleyici */

  function fotografGoster(foto) {
    const buyuk = el("img", { src: foto.veri, alt: foto.ad || "Yanlışlar fotoğrafı" });
    const kap = el(
      "div",
      { class: "foto-sahne", onClick: () => pencereKapat() },
      buyuk,
      el("div", { class: "foto-alt", text: (foto.ad || "") + (foto.olcu ? " · " + foto.olcu : "") })
    );
    pencere({ baslik: foto.ad || "Fotoğraf", icerik: kap });
  }

  /* ------------------------------------------------------------ biçimlendirme */

  function puanBicim(p) {
    if (p === null || p === undefined || isNaN(p)) return "—";
    return p.toFixed(1).replace(".", ",");
  }

  function netBicim(n) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    return (Math.round(n * 100) / 100).toString().replace(".", ",");
  }

  function tarihBicim(iso) {
    if (!iso) return "";
    const parca = iso.split("-");
    if (parca.length !== 3) return iso;
    const aylar = [
      "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
      "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
    ];
    return parseInt(parca[2], 10) + " " + aylar[parseInt(parca[1], 10) - 1] + " " + parca[0];
  }

  /** Puanı renk sınıfına çevirir (grafik/etiket için). */
  function puanSinif(p) {
    if (p >= 450) return "seviye-ust";
    if (p >= 400) return "seviye-yuksek";
    if (p >= 350) return "seviye-orta";
    if (p >= 300) return "seviye-dusuk";
    return "seviye-cok-dusuk";
  }

  /** Tür etiketini döndürür. */
  function turAd(tur) {
    const t = LGS.LISE_TURLERI.find((x) => x.id === tur);
    return t ? t.ad : "Diğer";
  }

  LGS.arayuz = {
    el,
    $,
    $$,
    kacis,
    bildir,
    pencere,
    pencereKapat,
    onayla,
    fotografGoster,
    secimleriGelistir,
    secimKapat,
    puanBicim,
    netBicim,
    tarihBicim,
    puanSinif,
    turAd,
  };
})(window.LGS);
