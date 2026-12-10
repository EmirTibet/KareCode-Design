(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  function reducedMotion() {
    return motionQuery.matches;
  }

  function all(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function observe(target, callback, options) {
    if (!("IntersectionObserver" in window)) {
      callback(true);
      return null;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        callback(entry.isIntersecting, entry);
      });
    }, options || { threshold: 0 });
    io.observe(target);
    return io;
  }

  function writeYear() {
    all("[data-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  function headerMenu() {
    var header = document.getElementById("site-header");
    if (!header) return;
    var button = header.querySelector(".menu-btn");
    var nav = document.getElementById("nav");

    function onScroll() {
      header.classList.toggle("site-header--scrolled", window.scrollY > 24);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    if (!button || !nav) return;

    function setOpen(open) {
      button.setAttribute("aria-expanded", open ? "true" : "false");
      button.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
      nav.classList.toggle("is-open", open);
    }

    button.addEventListener("click", function () {
      setOpen(button.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        button.focus();
      }
    });

    document.addEventListener("click", function (e) {
      if (nav.classList.contains("is-open") && !header.contains(e.target)) {
        setOpen(false);
      }
    });

    all("a", nav).forEach(function (a) {
      a.addEventListener("click", function () {
        setOpen(false);
      });
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 960) setOpen(false);
    });
  }

  function activeLink() {
    var current = window.location.pathname.split("/").pop() || "index.html";
    all(".nav__link").forEach(function (a) {
      var href = a.getAttribute("href") || "";
      if (href.indexOf("http") === 0) return;
      var file = href.replace("./", "");
      if (file === current) {
        a.setAttribute("aria-current", "page");
      } else {
        a.removeAttribute("aria-current");
      }
    });
  }

  function reveals() {
    var items = all("[data-reveal], [data-bands]");
    if (reducedMotion() || !("IntersectionObserver" in window)) {
      items.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (el) {
      io.observe(el);
    });
  }

  function words() {
    if (reducedMotion()) return;
    var counter;
    function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var fragment = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              fragment.appendChild(document.createTextNode(part));
              return;
            }
            var outer = document.createElement("span");
            outer.className = "word";
            outer.setAttribute("aria-hidden", "true");
            var inner = document.createElement("span");
            inner.style.setProperty("--k", counter++);
            inner.textContent = part;
            outer.appendChild(inner);
            fragment.appendChild(outer);
          });
          node.replaceChild(fragment, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          wrap(child);
        }
      });
    }
    all("h1, h2.title-l, h2.title-xl").forEach(function (heading) {
      if (heading.closest(".dial__panel")) return;
      if (heading.tagName === "H2" && !heading.closest("[data-reveal]")) return;
      if (!heading.hasAttribute("aria-label")) heading.setAttribute("aria-label", heading.textContent.replace(/\s+/g, " ").trim());
      counter = 0;
      wrap(heading);
    });
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        document.body.classList.add("is-loaded");
      });
    });
  }

  function hero() {
    var box = document.querySelector("[data-hero]");
    if (!box) return;
    var layers = all("[data-depth]", box);
    var text = box.querySelector("[data-hero-text]");

    var targetX = 0;
    var targetY = 0;
    var x = 0;
    var y = 0;
    var visible = true;
    var running = false;

    var narrow = window.matchMedia("(max-width: 960px)");

    function applyScroll() {
      if (narrow.matches) {
        if (text) {
          text.style.transform = "";
          text.style.opacity = "";
        }
        return;
      }
      var h = box.offsetHeight || 1;
      var ratio = Math.min(Math.max(window.scrollY / h, 0), 1);
      if (text) {
        text.style.transform = "translate3d(0," + (ratio * 80).toFixed(1) + "px,0)";
        text.style.opacity = (1 - ratio * 1.1).toFixed(3);
      }
    }

    function frame() {
      if (!visible || reducedMotion()) {
        running = false;
        return;
      }
      x += (targetX - x) * 0.06;
      y += (targetY - y) * 0.06;
      layers.forEach(function (layer) {
        var d = parseFloat(layer.getAttribute("data-depth")) || 0;
        layer.style.transform = "translate3d(" + (x * d).toFixed(2) + "px," + (y * d).toFixed(2) + "px,0)";
      });
      applyScroll();
      window.requestAnimationFrame(frame);
    }

    function start() {
      if (running || reducedMotion()) return;
      running = true;
      window.requestAnimationFrame(frame);
    }

    box.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var r = box.getBoundingClientRect();
      targetX = ((e.clientX - r.left) / r.width - 0.5) * -1;
      targetY = ((e.clientY - r.top) / r.height - 0.5) * -1;
    });

    box.addEventListener("pointerleave", function () {
      targetX = 0;
      targetY = 0;
    });

    observe(box, function (isVisible) {
      visible = isVisible;
      box.classList.toggle("is-paused", !isVisible);
      if (isVisible) start();
    });

    window.addEventListener("scroll", function () {
      if (reducedMotion()) return;
      if (!running) applyScroll();
    }, { passive: true });

    motionQuery.addEventListener("change", function () {
      if (reducedMotion()) {
        layers.forEach(function (layer) {
          layer.style.transform = "";
        });
        if (text) {
          text.style.transform = "";
          text.style.opacity = "";
        }
      } else {
        start();
      }
    });

    start();
  }

  function honeycomb() {
    var wrapper = document.querySelector("[data-honeycomb]");
    if (!wrapper) return;
    var buttons = all("[data-target]", wrapper);
    var panel = document.getElementById("honeycomb-panel");
    if (!panel) return;
    var contents = all("[data-topic]", panel);
    var timer = null;

    function select(target) {
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-target") === target ? "true" : "false");
      });
      function show() {
        contents.forEach(function (c) {
          c.hidden = c.getAttribute("data-topic") !== target;
        });
        panel.classList.remove("is-changing");
      }
      if (reducedMotion()) {
        show();
        return;
      }
      panel.classList.add("is-changing");
      window.clearTimeout(timer);
      timer = window.setTimeout(show, 260);
    }

    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        select(b.getAttribute("data-target"));
      });
    });
  }

  function subnav() {
    var menu = document.querySelector("[data-subnav]");
    if (!menu) return;
    var links = all("a", menu);
    var sections = links.map(function (a) {
      return document.querySelector(a.getAttribute("href"));
    }).filter(Boolean);

    function update() {
      var line = window.innerHeight * 0.35;
      var active = null;
      sections.forEach(function (s) {
        if (s.getBoundingClientRect().top <= line) active = s.id;
      });
      links.forEach(function (a) {
        var match = a.getAttribute("href") === "#" + active;
        a.classList.toggle("is-active", match);
        if (match) {
          a.setAttribute("aria-current", "location");
        } else {
          a.removeAttribute("aria-current");
        }
      });
    }

    var pending = false;
    window.addEventListener("scroll", function () {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(function () {
        update();
        pending = false;
      });
    }, { passive: true });
    update();
  }

  function flow() {
    var wrapper = document.querySelector("[data-flow]");
    if (!wrapper) return;
    var steps = all("[data-step]", wrapper);
    var segments = all("[data-segment]", wrapper);
    var nodes = all("[data-node]", wrapper);
    var status = wrapper.querySelector("[data-net-status]");
    var packet = wrapper.querySelector("[data-net-packet]");
    var activeStep = 0;
    var visible = false;
    var running = false;
    var startTime = 0;

    function segment(n) {
      return segments.filter(function (s) {
        return s.getAttribute("data-segment") === String(n);
      })[0];
    }

    function setStep(n) {
      if (n === activeStep) return;
      activeStep = n;
      steps.forEach(function (s) {
        s.classList.toggle("is-active", s.getAttribute("data-step") === String(n));
      });
      segments.forEach(function (s) {
        var num = parseInt(s.getAttribute("data-segment"), 10);
        var lit = num === 1 ? n >= 1 : num === 2 ? n === 2 : num === 3 ? n >= 3 : n >= 4;
        s.classList.toggle("is-lit", lit);
      });
      nodes.forEach(function (node) {
        var num = parseInt(node.getAttribute("data-node"), 10);
        var target = n === 1 ? 1 : n === 2 ? 3 : n === 3 ? 3 : 4;
        node.classList.toggle("is-active", num === target);
        node.classList.toggle("is-passed", num < target || (n === 3 && num === 2));
      });
      var step = steps[n - 1];
      if (status && step) {
        status.innerHTML = "";
        var strong = document.createElement("strong");
        strong.textContent = step.getAttribute("data-status-title");
        status.appendChild(strong);
        status.appendChild(document.createTextNode(step.getAttribute("data-status")));
      }
      startTime = 0;
      if (reducedMotion()) placePacket(1);
    }

    function placePacket(t) {
      if (!packet) return;
      var path = segment(activeStep === 1 ? 1 : activeStep === 4 ? 4 : activeStep === 2 ? 2 : 3);
      if (!path) return;
      var length = path.getTotalLength();
      var point = path.getPointAtLength(length * t);
      packet.setAttribute("transform", "translate(" + point.x.toFixed(2) + " " + point.y.toFixed(2) + ")");
      packet.classList.add("is-lit");
    }

    function frame(now) {
      if (!visible || reducedMotion()) {
        running = false;
        return;
      }
      if (!startTime) startTime = now;
      var t = ((now - startTime) % 2400) / 2400;
      placePacket(t);
      window.requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      if (reducedMotion()) {
        placePacket(1);
        return;
      }
      running = true;
      window.requestAnimationFrame(frame);
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setStep(parseInt(entry.target.getAttribute("data-step"), 10));
        });
      }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
      steps.forEach(function (s) {
        io.observe(s);
      });
    }

    observe(wrapper, function (isVisible) {
      visible = isVisible;
      if (isVisible) start();
    });

    setStep(1);
  }

  function day() {
    var wrapper = document.querySelector("[data-day]");
    if (!wrapper) return;
    var toggle = wrapper.querySelector(".switch");
    var buttons = all("[data-mode-pick]", wrapper);
    var defs = all("[data-def]", wrapper);

    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        var mode = b.getAttribute("data-mode-pick");
        wrapper.setAttribute("data-mode", mode);
        if (toggle) toggle.setAttribute("data-mode", mode);
        buttons.forEach(function (other) {
          other.setAttribute("aria-pressed", other === b ? "true" : "false");
        });
        defs.forEach(function (d) {
          d.hidden = d.getAttribute("data-def") !== mode;
        });
      });
    });
  }

  function tabs() {
    all('[role="tablist"]').forEach(function (list) {
      var tabItems = all('[role="tab"]', list);
      var dial = list.closest("[data-dial]");
      var nameEl = dial ? dial.querySelector("[data-dial-name]") : null;
      var timer = null;

      function select(tab, focus) {
        tabItems.forEach(function (item) {
          var selected = item === tab;
          item.setAttribute("aria-selected", selected ? "true" : "false");
          item.setAttribute("tabindex", selected ? "0" : "-1");
          var panel = document.getElementById(item.getAttribute("aria-controls"));
          if (panel) {
            panel.hidden = !selected;
            if (selected && !reducedMotion()) {
              panel.classList.remove("is-entering");
              void panel.offsetWidth;
              panel.classList.add("is-entering");
            }
          }
        });
        if (nameEl && tab.getAttribute("data-name")) {
          if (reducedMotion()) {
            nameEl.textContent = tab.getAttribute("data-name");
          } else {
            nameEl.classList.add("is-changing");
            window.clearTimeout(timer);
            timer = window.setTimeout(function () {
              nameEl.textContent = tab.getAttribute("data-name");
              nameEl.classList.remove("is-changing");
            }, 220);
          }
        }
        if (focus) tab.focus();
      }

      tabItems.forEach(function (tab, i) {
        tab.addEventListener("click", function () {
          select(tab, false);
        });
        tab.addEventListener("keydown", function (e) {
          var target = null;
          if (e.key === "ArrowRight" || e.key === "ArrowDown") target = tabItems[(i + 1) % tabItems.length];
          if (e.key === "ArrowLeft" || e.key === "ArrowUp") target = tabItems[(i - 1 + tabItems.length) % tabItems.length];
          if (e.key === "Home") target = tabItems[0];
          if (e.key === "End") target = tabItems[tabItems.length - 1];
          if (target) {
            e.preventDefault();
            select(target, true);
          }
        });
      });
    });
  }

  function route() {
    var wrapper = document.querySelector("[data-route]");
    if (!wrapper) return;
    var path = wrapper.querySelector("[data-route-path]");
    var vehicle = wrapper.querySelector("[data-route-vehicle]");
    if (!path || !vehicle) return;
    var length = path.getTotalLength();
    var visible = false;
    var running = false;
    var startTime = 0;
    var duration = 9000;

    function place(t) {
      var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      var p = path.getPointAtLength(length * e);
      vehicle.setAttribute("transform", "translate(" + p.x.toFixed(2) + " " + p.y.toFixed(2) + ")");
    }

    function frame(now) {
      if (!visible || reducedMotion()) {
        running = false;
        return;
      }
      if (!startTime) startTime = now;
      place(((now - startTime) % duration) / duration);
      window.requestAnimationFrame(frame);
    }

    place(reducedMotion() ? 1 : 0);

    observe(wrapper, function (isVisible) {
      visible = isVisible;
      if (isVisible && !running && !reducedMotion()) {
        running = true;
        startTime = 0;
        window.requestAnimationFrame(frame);
      }
    });
  }

  function faq() {
    all(".faq__btn").forEach(function (b) {
      b.addEventListener("click", function () {
        var open = b.getAttribute("aria-expanded") === "true";
        var answer = document.getElementById(b.getAttribute("aria-controls"));
        b.setAttribute("aria-expanded", open ? "false" : "true");
        if (answer) {
          answer.hidden = open;
          if (!open && !reducedMotion()) {
            answer.classList.remove("is-entering");
            void answer.offsetWidth;
            answer.classList.add("is-entering");
          }
        }
      });
    });
  }

  function contactForm() {
    var form = document.querySelector("[data-form]");
    if (!form) return;
    var recipient = "info@karecode.com.tr";
    var name = form.querySelector("#name");
    var email = form.querySelector("#email");
    var company = form.querySelector("#company");
    var phone = form.querySelector("#phone");
    var subject = form.querySelector("#subject");
    var message = form.querySelector("#message");
    var counter = form.querySelector("[data-counter]");
    var errorBox = form.querySelector("[data-form-error]");
    var errorText = form.querySelector("[data-form-error-text]");
    var infoBox = form.querySelector("[data-form-info]");
    var fallback = form.querySelector("[data-mailto-fallback]");
    var attempted = false;
    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    var rules = [
      {
        el: name,
        check: function (v) {
          if (!v) return "Lütfen adınızı ve soyadınızı yazın.";
          if (v.length < 2) return "Ad soyad en az 2 karakter olmalı.";
          return "";
        }
      },
      {
        el: email,
        check: function (v) {
          if (!v) return "Size dönebilmemiz için e-posta adresinizi yazın.";
          if (!emailPattern.test(v)) return "E-posta adresi geçerli görünmüyor. Örnek: ad@alanadi.com";
          return "";
        }
      },
      {
        el: company,
        check: function (v) {
          if (v && v.length < 2) return "Şirket adı en az 2 karakter olmalı ya da boş bırakılmalı.";
          return "";
        }
      },
      {
        el: phone,
        check: function (v) {
          if (!v) return "Size ulaşabilmemiz için telefon numaranızı yazın.";
          if (!/^0\d{10}$/.test(v)) return "Telefon numarası 0 ile başlayan 11 haneden oluşmalı. Şu an " + v.length + " hane.";
          return "";
        }
      },
      {
        el: subject,
        check: function (v) {
          return v ? "" : "Lütfen mesajınızın konusunu seçin.";
        }
      },
      {
        el: message,
        check: function (v) {
          if (!v) return "Lütfen mesajınızı yazın.";
          if (v.length < 20) return "Mesajınız en az 20 karakter olmalı. Şu an " + v.length + " karakter.";
          if (v.length > 1000) return "Mesajınız en fazla 1000 karakter olabilir.";
          return "";
        }
      }
    ];

    function validateField(rule) {
      var value = rule.el.value.trim();
      var error = rule.check(value);
      var box = document.getElementById(rule.el.id + "-error");
      if (box) {
        box.innerHTML = "";
        if (error) {
          var icon = document.createElement("i");
          icon.className = "ti ti-alert-circle";
          icon.setAttribute("aria-hidden", "true");
          box.appendChild(icon);
          box.appendChild(document.createTextNode(" " + error));
        }
      }
      if (error) {
        rule.el.setAttribute("aria-invalid", "true");
      } else {
        rule.el.removeAttribute("aria-invalid");
      }
      return !error;
    }

    function writeCounter() {
      if (counter) counter.textContent = message.value.length + " / 1000";
    }

    rules.forEach(function (rule) {
      var eventName = rule.el.tagName === "SELECT" ? "change" : "input";
      rule.el.addEventListener(eventName, function () {
        if (attempted || rule.el.getAttribute("aria-invalid") === "true") validateField(rule);
      });
      rule.el.addEventListener("blur", function () {
        if (attempted && rule.el.value.trim()) validateField(rule);
      });
    });

    var masks = {
      letters: function (v) {
        return v.replace(/[0-9]/g, "").replace(/\s{2,}/g, " ").slice(0, 80);
      },
      company: function (v) {
        return v.replace(/^\s+/, "").replace(/\s{2,}/g, " ").slice(0, 80);
      },
      digits: function (v) {
        var d = v.replace(/\D/g, "");
        if (d && d.charAt(0) !== "0") d = "0" + d;
        return d.slice(0, 11);
      },
      email: function (v) {
        return v.replace(/\s/g, "").slice(0, 120);
      }
    };
    all("[data-mask]", form).forEach(function (field) {
      var apply = masks[field.getAttribute("data-mask")];
      if (!apply) return;
      field.addEventListener("input", function () {
        var next = apply(field.value);
        if (next !== field.value) field.value = next;
      });
    });

    message.addEventListener("input", writeCounter);
    writeCounter();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      attempted = true;
      infoBox.classList.remove("is-shown");
      var invalid = rules.filter(function (rule) {
        return !validateField(rule);
      });
      if (invalid.length) {
        errorText.textContent = invalid.length === 1 ? "Bir alanda düzeltme gerekiyor. Lütfen işaretli alanı kontrol edin." : invalid.length + " alanda düzeltme gerekiyor. Lütfen işaretli alanları kontrol edin.";
        errorBox.classList.add("is-shown");
        invalid[0].el.focus();
        return;
      }
      errorBox.classList.remove("is-shown");
      var body = "Ad Soyad: " + name.value.trim() + "\nŞirket: " + (company.value.trim() || "-") + "\nE-posta: " + email.value.trim() + "\nTelefon: " + phone.value.trim() + "\nKonu: " + subject.value + "\n\n" + message.value.trim();
      var link = "mailto:" + recipient + "?subject=" + encodeURIComponent("[KareCode] " + subject.value) + "&body=" + encodeURIComponent(body);
      if (fallback) fallback.setAttribute("href", link);
      infoBox.classList.add("is-shown");
      window.location.href = link;
    });
  }

  function init() {
    writeYear();
    headerMenu();
    activeLink();
    words();
    reveals();
    hero();
    honeycomb();
    subnav();
    flow();
    day();
    tabs();
    route();
    faq();
    contactForm();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
