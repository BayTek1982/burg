/* Fingersteuerung für die 3D-Rundgänge: linke Bildhälfte gehen, rechte umsehen, dazu Knöpfe.
   Übersetzt die Finger in Tasten und Maus, deshalb muss die App selbst nichts davon wissen. Am Computer passiert hier nichts.
   Muss vor js/main.js geladen werden. data-tasten="KeyE:Tür,KeyQ:Schnelle Grafik" legt zusätzliche Knöpfe an. */
(function () {
  var ICH = document.currentScript, extra = ((ICH && ICH.getAttribute("data-tasten")) || "").split(",").filter(Boolean).map(function (t) { return t.split(":"); });
  if (!matchMedia("(pointer: coarse)").matches) return;
  /* Handys können die Maus nicht einfangen: der App vorspielen, dass es geklappt hat */
  var ziel = null;
  function melde() { document.dispatchEvent(new Event("pointerlockchange")); zeigen(!!ziel); }
  Element.prototype.requestPointerLock = function () { var neu = ziel !== this; ziel = this; if (neu) melde(); return Promise.resolve(); };
  Document.prototype.exitPointerLock = function () { if (ziel) { ziel = null; melde(); } };
  Object.defineProperty(document, "pointerLockElement", { configurable: true, get: function () { return ziel; } });

  var st = document.createElement("style");
  st.textContent = "html,body,canvas,#start,#hFeld{touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}" +
    "#start .tasten,#start .hilfe{display:none!important}#start .hHilfe{font:15px/1.8 'Segoe UI',Roboto,sans-serif;margin-top:1em;opacity:.92}" +
    "#start a,.hHilfe a{touch-action:manipulation}" +
    "#hFeld{position:fixed;inset:0;z-index:50;font:600 13px 'Segoe UI',Roboto,sans-serif}#hFeld.weg{display:none}" +
    "#hFeld .ring{position:absolute;left:calc(92px + env(safe-area-inset-left));bottom:calc(36px + env(safe-area-inset-bottom));width:112px;height:112px;margin-left:-56px;border:2px solid rgba(243,234,214,.55);border-radius:50%;box-sizing:border-box;opacity:.55;pointer-events:none}" +
    "#hFeld .ring i{position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px;border-radius:50%;background:rgba(243,234,214,.6)}" +
    "#hFeld button{position:absolute;box-sizing:border-box;font:inherit;line-height:1.15;color:#f3ead6;background:rgba(8,7,5,.5);border:1.5px solid rgba(243,234,214,.5);border-radius:40px;padding:0;width:72px;height:72px}" +
    "#hFeld button.an{background:rgba(255,213,146,.85);color:#1a150c}" +
    "#hFeld .oben{position:absolute;right:calc(12px + env(safe-area-inset-right));top:calc(44px + env(safe-area-inset-top));display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;max-width:calc(100% - 24px)}#hFeld .oben button{position:static;width:auto;min-width:64px;height:42px;padding:0 12px}" +
    "@media(orientation:landscape){#hFeld .oben{top:calc(12px + env(safe-area-inset-top));max-width:46%}}" +
    "#hFeld [data-k=Space]{right:calc(16px + env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom))}" +
    "#hFeld [data-k=ShiftLeft]{right:calc(16px + env(safe-area-inset-right));bottom:calc(96px + env(safe-area-inset-bottom))}" +
    "#hFeld [data-k=KeyC]{right:calc(96px + env(safe-area-inset-right));bottom:calc(16px + env(safe-area-inset-bottom))}";
  document.head.appendChild(st);

  var feld = document.createElement("div"); feld.id = "hFeld"; feld.className = "weg";
  feld.innerHTML = '<div class="ring"><i></i></div><div class="oben">' + extra.map(function (t) { return '<button type="button" data-t="' + t[0] + '">' + t[1] + "</button>"; }).join("") +
    '<button type="button" data-t="pause">Pause</button></div><button type="button" data-k="ShiftLeft">Rennen</button><button type="button" data-k="Space">Springen</button><button type="button" data-k="KeyC">Ducken</button>';
  document.body.appendChild(feld);
  var start = document.getElementById("start");
  if (start) { var h = document.createElement("div"); h.className = "hHilfe"; h.innerHTML = "<b>Links</b> Finger auflegen und schieben: gehen<br><b>Rechts</b> wischen: umsehen<br><b>Quer halten</b> ist am schönsten"; start.appendChild(h);
    start.querySelectorAll("a").forEach(function (a) { if (a.closest(".tasten,.hilfe")) { h.appendChild(document.createElement("br")); h.appendChild(a); } }); }
  var m = document.getElementById("meldung");
  if (m) new MutationObserver(function () { var t = m.textContent.replace(/Klicken/g, "Tippen"); if (t !== m.textContent) m.textContent = t; }).observe(m, { childList: true, characterData: true, subtree: true });

  var ring = feld.querySelector(".ring"), knopf = ring.querySelector("i"), geht = null, sieht = null, sprung = null, x0, y0, x, y, unten = {};
  function taste(code, an) { if (!!unten[code] === !!an) return; unten[code] = an; dispatchEvent(new KeyboardEvent(an ? "keydown" : "keyup", { code: code, bubbles: true, cancelable: true })); }
  function kurz(code) { taste(code, true); setTimeout(function () { taste(code, false); }, 90); }
  function gehen(dx, dy) { taste("KeyW", dy < -.35); taste("KeyS", dy > .35); taste("KeyA", dx < -.35); taste("KeyD", dx > .35); }
  function stehen() { geht = null; gehen(0, 0); knopf.style.transform = ""; ring.style.cssText = ""; }
  function halten(k, an) { taste(k, an); feld.querySelector('[data-k="' + k + '"]').classList.toggle("an", !!an); }
  function zeigen(an) { feld.classList.toggle("weg", !an); stehen(); sieht = null; ["ShiftLeft", "KeyC", "Space"].forEach(function (k) { halten(k, false); }); }
  feld.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  feld.addEventListener("pointerdown", function (e) {
    e.preventDefault(); e.stopPropagation(); var b = e.target.closest("button");
    if (b) {
      var k = b.getAttribute("data-k"), t = b.getAttribute("data-t");
      if (t === "pause") document.exitPointerLock(); else if (t) kurz(t);
      else if (k === "Space") { sprung = e.pointerId; halten("Space", true); }
      else { var an = !unten[k]; halten(k === "KeyC" ? "ShiftLeft" : "KeyC", false); halten(k, an); }
      return;
    }
    if (e.clientX < innerWidth * .45 && geht === null) { geht = e.pointerId; x0 = e.clientX; y0 = e.clientY; ring.style.cssText = "left:" + x0 + "px;top:" + (y0 - 56) + "px;bottom:auto;opacity:1"; }
    else if (sieht === null) { sieht = e.pointerId; x = e.clientX; y = e.clientY; }
    try { feld.setPointerCapture(e.pointerId); } catch (f) { /* Finger schon wieder weg */ }
  });
  feld.addEventListener("pointermove", function (e) {
    e.stopPropagation();
    if (e.pointerId === geht) { var dx = (e.clientX - x0) / 56, dy = (e.clientY - y0) / 56, l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } knopf.style.transform = "translate(" + dx * 56 + "px," + dy * 56 + "px)"; gehen(dx, dy); }
    else if (e.pointerId === sieht) {
      var d = { movementX: (e.clientX - x) * 2.4, movementY: (e.clientY - y) * 2.4, bubbles: true, pointerType: "mouse" }; x = e.clientX; y = e.clientY;
      dispatchEvent(new MouseEvent("mousemove", d)); dispatchEvent(new PointerEvent("pointermove", d));
    }
  });
  function los(e) { e.stopPropagation(); if (e.pointerId === geht) stehen(); if (e.pointerId === sieht) sieht = null; if (e.pointerId === sprung) { sprung = null; halten("Space", false); } }
  feld.addEventListener("pointerup", los); feld.addEventListener("pointercancel", los);
  /* main.js leert beim Verlassen alle Tasten */
  addEventListener("blur", function () { unten = {}; zeigen(!!ziel); });
})();
