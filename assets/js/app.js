/* ============================================================================
   LUXURY MEN — سكربت الموقع
   بيبني الصفحات من ملف البيانات (data/store.js)، وبيوصل زر الواتساب بالمنتج
   والمقاس والسعر.
   ========================================================================== */
(function () {
  "use strict";

  var S = window.STORE;
  if (!S) return;

  var IMG = window.IMAGES || {};

  /* الصور: لو الحقل مفتاح (زي "p01") بنجيبه من data/images.js،
     ولو مسار أو رابط أو data URI بنسيبه زي ما هو */
  function imgSrc(value) {
    if (!value) return "";
    return IMG[value] || value;
  }

  /* ------------------------------------------------------------- أدوات صغيرة */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  function money(value) {
    return value.toLocaleString("en-US") + " " + (S.brand.currency || "ج.م");
  }

  function moneyHTML(value) {
    return '<span class="price__num">' + value.toLocaleString("en-US") + "</span>" +
      '<span class="price__cur">' + (S.brand.currency || "ج.م") + "</span>";
  }

  var orderingOpen = !S.brand || S.brand.orderingOpen !== false;

  /* زر الطلب قبل ما رقم البراند يتحدد: بيتشال منه اللينك وبيبان غير مفعّل */
  function closeOrderLink(node) {
    node.removeAttribute("href");
    node.removeAttribute("target");
    node.removeAttribute("rel");
    node.setAttribute("aria-disabled", "true");
    node.classList.add("is-off");
  }

  function addOrderNote(host) {
    if (!host || host.querySelector(".wa-note")) return;
    var p = document.createElement("p");
    p.className = "wa-note";
    p.textContent = (S.brand && S.brand.orderClosedNote) || "";
    host.appendChild(p);
  }

  function digits(num) {
    return String(num || "").replace(/\D/g, "");
  }

  function waUrl(text) {
    return "https://wa.me/" + digits(S.brand.whatsapp) + "?text=" + encodeURIComponent(text);
  }

  function pageLink() {
    return /^https?:/i.test(location.href) ? location.href : "";
  }

  function productBySlug(slug) {
    for (var i = 0; i < S.products.length; i++) {
      if (S.products[i].id === slug) return S.products[i];
    }
    return null;
  }

  function firstImage(p) {
    return imgSrc((p.images && p.images[0]) || "");
  }

  function orderText(p, size) {
    var lines = ["مرحبًا، عايز أطلب من " + S.brand.name + ":", ""];
    lines.push("القطعة: " + p.name);
    lines.push("المقاس: " + size);
    lines.push("السعر: " + money(p.price));
    var link = pageLink();
    if (link) {
      lines.push("");
      lines.push(link);
    }
    return lines.join("\n");
  }

  function generalText() {
    return "مرحبًا، عايز أعرف المتاح من مجموعة " + S.brand.name + ".";
  }

  /* --------------------------------------------------------- الهيدر والقائمة */
  var hdr = document.querySelector(".hdr");
  if (hdr) {
    var onScroll = function () {
      hdr.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  var menu = document.querySelector(".menu");
  var openBtn = document.querySelector("[data-menu-open]");
  var closeBtn = document.querySelector("[data-menu-close]");

  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle("is-open", open);
    document.body.classList.toggle("is-locked", open);
    if (openBtn) openBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  if (openBtn) openBtn.addEventListener("click", function () { setMenu(true); });
  if (closeBtn) closeBtn.addEventListener("click", function () { setMenu(false); });
  if (menu) {
    menu.addEventListener("click", function (e) {
      if (e.target === menu) setMenu(false);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });

  /* ------------------------------------------------------------- الظهور بالتمرير */
  var revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealItems.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    revealItems.forEach(function (item) { io.observe(item); });
  } else {
    revealItems.forEach(function (item) { item.classList.add("is-in"); });
  }

  /* ------------------------------------------------------------- كارت المنتج */
  function productCard(p, index) {
    var a = el("a", "pcard reveal");
    a.href = "product.html?id=" + encodeURIComponent(p.id);
    a.style.transitionDelay = Math.min(index, 6) * 60 + "ms";

    var media = el("div", "pcard__media");
    var img = new Image();
    img.src = firstImage(p);
    img.alt = p.name;
    img.loading = index < 4 ? "eager" : "lazy";
    img.decoding = "async";
    media.appendChild(img);
    if (p.badge) media.appendChild(el("span", "pcard__badge", p.badge));
    a.appendChild(media);

    var cap = el("div", "pcard__cap");
    cap.appendChild(el("h3", "pcard__name", p.name));
    cap.appendChild(el("span", "pcard__latin", p.latin));
    cap.appendChild(el("span", "pcard__price", moneyHTML(p.price)));
    a.appendChild(cap);

    return a;
  }

  /* -------------------------------------------------------------- الصفحة الرئيسية */
  var grid = document.querySelector("[data-products]");
  if (grid) {
    var frag = document.createDocumentFragment();
    S.products.forEach(function (p, i) { frag.appendChild(productCard(p, i)); });
    grid.appendChild(frag);
  }

  /* --------------------------------------------------------------- صفحة المنتج */
  var pdp = document.querySelector("[data-product]");
  if (pdp) {
    var slug = new URLSearchParams(location.search).get("id");
    var product = productBySlug(slug) || S.products[0];
    if (product) {
      document.title = product.name + " · " + S.brand.name;

      /* الجاليري */
      var track = pdp.querySelector("[data-gallery-track]");
      var dotsWrap = pdp.querySelector("[data-gallery-dots]");
      var counter = pdp.querySelector("[data-gallery-count]");
      var images = product.images && product.images.length ? product.images : [firstImage(product)];

      images.forEach(function (src, i) {
        var slide = el("figure", "gallery__slide");
        var im = new Image();
        im.src = imgSrc(src);
        im.alt = product.name + " — صورة " + (i + 1);
        im.loading = i === 0 ? "eager" : "lazy";
        slide.appendChild(im);
        track.appendChild(slide);

        if (dotsWrap && images.length > 1) {
          var dot = el("span", "gallery__dot" + (i === 0 ? " is-active" : ""));
          dotsWrap.appendChild(dot);
        }
      });

      if (counter) {
        if (images.length > 1) counter.textContent = "1 / " + images.length;
        else counter.style.display = "none";
      }

      if (images.length > 1) {
        var dots = dotsWrap ? Array.prototype.slice.call(dotsWrap.children) : [];
        track.addEventListener("scroll", function () {
          /* في RTL بتبقى قيم scrollLeft سالبة، فبناخد القيمة المطلقة ونحصرها في حدود الصور */
          var index = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
          index = Math.max(0, Math.min(images.length - 1, index));
          dots.forEach(function (d, i) { d.classList.toggle("is-active", i === index); });
          if (counter) counter.textContent = (index + 1) + " / " + images.length;
        }, { passive: true });
      }

      /* البيانات */
      pdp.querySelector("[data-name]").textContent = product.name;
      pdp.querySelector("[data-latin]").textContent = product.latin;
      pdp.querySelector("[data-category]").textContent = product.category;
      pdp.querySelector("[data-price]").innerHTML = moneyHTML(product.price);
      pdp.querySelector("[data-desc]").textContent = product.description;

      /* المقاسات */
      var sizesWrap = pdp.querySelector("[data-sizes]");
      var hint = pdp.querySelector("[data-size-hint]");
      var selected = "";

      product.sizes.forEach(function (size, i) {
        var b = el("button", "size", size);
        b.type = "button";
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", function () {
          selected = size;
          Array.prototype.forEach.call(sizesWrap.children, function (c) {
            var on = c === b;
            c.classList.toggle("is-active", on);
            c.setAttribute("aria-pressed", on ? "true" : "false");
          });
          sizesWrap.classList.remove("is-warn");
          if (hint) hint.classList.remove("is-on");
          var bar = pdp.querySelector("[data-buybar-size]");
          if (bar) bar.textContent = "المقاس: " + size;
          var waBtn = pdp.querySelector("[data-order]");
          if (waBtn && orderingOpen) waBtn.setAttribute("href", waUrl(orderText(product, size)));
        });
        sizesWrap.appendChild(b);
      });

      /* زر الواتساب */
      var orderBtn = pdp.querySelector("[data-order]");
      orderBtn.addEventListener("click", function (e) {
        if (!orderingOpen) { e.preventDefault(); return; }
        if (!selected) {
          e.preventDefault();
          sizesWrap.classList.add("is-warn");
          if (hint) hint.classList.add("is-on");
          sizesWrap.scrollIntoView({ block: "center", behavior: "smooth" });
          return;
        }
        orderBtn.setAttribute("href", waUrl(orderText(product, selected)));
      });

      /* الأكورديون */
      var accBody = pdp.querySelector("[data-acc-details]");
      if (accBody) {
        var list = el("ul", "acc__content");
        (product.details || []).forEach(function (d) {
          var li = el("li", null, d);
          list.appendChild(li);
        });
        accBody.appendChild(list);
      }

      var careBody = pdp.querySelector("[data-acc-care]");
      if (careBody) careBody.textContent = product.care || S.brand.shipping;

      var shipBody = pdp.querySelector("[data-acc-shipping]");
      if (shipBody) shipBody.textContent = S.brand.shipping;

      pdp.querySelectorAll(".acc__btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var item = btn.closest(".acc__item");
          var open = item.classList.contains("is-open");
          pdp.querySelectorAll(".acc__item").forEach(function (other) {
            other.classList.remove("is-open");
            other.querySelector(".acc__btn").setAttribute("aria-expanded", "false");
          });
          if (!open) {
            item.classList.add("is-open");
            btn.setAttribute("aria-expanded", "true");
          }
        });
      });

      /* الشريط السفلي */
      var buybar = pdp.querySelector(".buybar");
      if (buybar) {
        var barPrice = buybar.querySelector("[data-buybar-price]");
        if (barPrice) barPrice.innerHTML = moneyHTML(product.price);
        var toggleBar = function () {
          buybar.classList.toggle("is-on", window.scrollY > 300);
        };
        toggleBar();
        window.addEventListener("scroll", toggleBar, { passive: true });
        if (orderingOpen) buybar.querySelector("[data-order]").setAttribute("href", waUrl(orderText(product, "—")));
        buybar.querySelector("[data-order]").addEventListener("click", function (e) {
          if (!selected) {
            e.preventDefault();
            sizesWrap.classList.add("is-warn");
            if (hint) hint.classList.add("is-on");
            sizesWrap.scrollIntoView({ block: "center", behavior: "smooth" });
          }
        });
      }

      /* قطع تانية */
      var related = pdp.querySelector("[data-related]");
      if (related) {
        var others = S.products.filter(function (p) { return p.id !== product.id; });
        var sameCat = others.filter(function (p) { return p.category === product.category; });
        var picks = sameCat.concat(others.filter(function (p) { return p.category !== product.category; })).slice(0, 3);
        picks.forEach(function (p, i) { related.appendChild(productCard(p, i)); });
      }
    }
  }

  /* ------------------------------------------------------------ صفحة البراند */
  var valuesWrap = document.querySelector("[data-values]");
  if (valuesWrap && S.about) {
    S.about.values.forEach(function (v) {
      var row = el("div", "value reveal");
      row.appendChild(el("span", "value__k", v.k));
      row.appendChild(el("span", "value__t", v.t));
      row.appendChild(el("span", "value__d", v.d));
      valuesWrap.appendChild(row);
    });
  }

  var duo = document.querySelector("[data-duo]");
  if (duo && S.about) {
    S.about.images.forEach(function (src, i) {
      var fig = el("figure", "reveal");
      var im = new Image();
      im.src = imgSrc(src);
      im.alt = "من داخل الورشة، صورة " + (i + 1);
      im.loading = "lazy";
      fig.appendChild(im);
      duo.appendChild(fig);
    });
  }

  /* ------------------------------------------------------ روابط الواتساب العامة */
  document.querySelectorAll("[data-wa]").forEach(function (link) {
    if (!orderingOpen) { closeOrderLink(link); return; }
    link.setAttribute("href", waUrl(link.getAttribute("data-wa") || generalText()));
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener");
  });

  /* رقم الواتساب المعروض في صفحة التواصل */
  document.querySelectorAll("[data-wa-display]").forEach(function (node) {
    if (!orderingOpen) { node.textContent = "هيتفعّل قريبًا"; return; }
    var d = digits(S.brand.whatsapp);
    var shown = d.indexOf("20") === 0 ? "+20 " + d.slice(2, 5) + " " + d.slice(5, 8) + " " + d.slice(8) : "+" + d;
    node.textContent = shown;
  });

  /* الزر غير مفعّل: ملاحظة قصيرة تحت زر الطلب في كل صفحة */
  if (!orderingOpen) {
    document.querySelectorAll("[data-order]").forEach(closeOrderLink);
    addOrderNote(document.querySelector(".pdp__actions"));
    addOrderNote(document.querySelector(".hero__cta"));
    addOrderNote(document.querySelector(".contact__cta"));
    var barHint = document.querySelector("[data-buybar-size]");
    if (barHint) barHint.textContent = "الطلب لسه مش مفعّل";
    /* صفحة مفيهاش زر طلب (زي صفحة البراند): الملاحظة بتتحط في الفوتر */
    if (!document.querySelector(".wa-note")) {
      var footWa = document.querySelector(".ftr [data-wa]");
      if (footWa) addOrderNote(footWa.parentNode);
    }
  }

  document.querySelectorAll("[data-instagram]").forEach(function (node) {
    node.setAttribute("href", S.brand.instagram);
  });

  document.querySelectorAll("[data-city]").forEach(function (node) {
    node.textContent = S.brand.city;
  });

  document.querySelectorAll("[data-hours]").forEach(function (node) {
    node.textContent = S.brand.hours;
  });

  document.querySelectorAll("[data-demo]").forEach(function (node) {
    node.textContent = S.brand.demoNotice;
  });

  document.querySelectorAll("[data-tagline]").forEach(function (node) {
    node.textContent = S.brand.tagline;
  });

  /* الصور الثابتة في الصفحة (الهيرو وصفحة البراند) */
  document.querySelectorAll("[data-img]").forEach(function (node) {
    var v = node.getAttribute("data-img");
    if (v) node.src = imgSrc(v);
  });

  /* نصوص الهيرو */
  document.querySelectorAll("[data-hero-eyebrow]").forEach(function (n) { n.textContent = S.hero.eyebrow; });
  document.querySelectorAll("[data-hero-line]").forEach(function (n) { n.textContent = S.hero.line; });
  document.querySelectorAll("[data-hero-cta]").forEach(function (n) {
    n.textContent = S.hero.ctaText;
    n.setAttribute("href", S.hero.ctaHref);
  });
})();
