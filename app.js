"use strict";

function normalized(value) {
  return value.trim().toLocaleLowerCase("es").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
}

function numberValue(value) {
  const text = value.replace(/\s+/g, "").replace(",", ".").replace("−", "-");
  if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(text)) {
    return text.endsWith("%") ? Number(text.slice(0, -1)) / 100 : Number(text);
  }
  const fraction = /^([+-]?\d+)\/([+-]?\d+)$/.exec(text);
  if (fraction && Number(fraction[2]) !== 0) return Number(fraction[1]) / Number(fraction[2]);
  return NaN;
}

function equivalent(value, expected) {
  if (normalized(value) === normalized(expected)) return true;
  const target = numberValue(expected);
  let result = numberValue(value);
  if (/^\d+$/.test(expected)) return /^\d+$/.test(value.trim()) && result === target;
  if (expected.endsWith("%") && !value.includes("/") && !value.includes("%") && result > 1) result /= 100;
  return Number.isFinite(result) && Number.isFinite(target) && result >= 0 && result <= 1
    && Math.abs(result - target) <= 0.00055;
}

function feedback(form, correct) {
  const target = form.querySelector(".feedback");
  target.className = "feedback " + (correct ? "good" : "hint");
  target.replaceChildren();
  const line = document.createElement("p");
  line.textContent = correct ? form.dataset.explanation : "¡Nene! Dale otra vuelta. " + form.dataset.hint;
  const art = new Image();
  art.src = correct ? "assets/celebracion.webp" : "assets/sorpresa.webp";
  art.alt = correct ? "Davicin celebra el Belligol" : "Culebron se lleva las manos a la cabeza";
  target.append(line, art);
}

if (typeof module !== "undefined") module.exports = {numberValue, equivalent};

for (const form of typeof document === "undefined" ? [] : document.querySelectorAll(".problem")) {
  const numeric = form.querySelector('input');
  if (numeric) {
    const format = document.createElement('p');
    const expected = form.dataset.answer;
    format.id = numeric.id + '-formato';
    format.className = 'quiet';
    if (/^\d+$/.test(expected)) {
      format.textContent = 'Escribe un número entero, sin unidades ni símbolo %.';
    } else {
      format.textContent = 'Se admite una fracción equivalente, un decimal con al menos tres cifras si redondeas, o un porcentaje con el signo % y al menos una cifra decimal si redondeas. Puedes usar coma o punto decimal.';
      if (expected.endsWith('%')) format.textContent += ' En esta pregunta se admite también el porcentaje sin el signo %.';
    }
    if (expected === '65.8%') format.textContent += ' Indica el porcentaje redondeado a una cifra decimal en tu razonamiento.';
    if (expected === '1/6') format.textContent += ' Escribe la fracción exacta y el porcentaje a una cifra decimal entre tus pasos.';
    numeric.setAttribute('aria-describedby',format.id);
    numeric.closest('.answer-row').after(format);
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const entered = form.querySelector("input,select").value;
    const reason = form.querySelector("textarea");
    if (reason && !reason.value.trim()) {
      reason.setCustomValidity("Escribe tu razonamiento antes de comprobar.");
      reason.reportValidity();
      return;
    }
    if (entered.trim()) feedback(form, equivalent(entered, form.dataset.answer));
  });
  form.querySelector("[data-hint-button]").addEventListener("click", () => feedback(form, false));
  form.querySelector("textarea")?.addEventListener("input", (event) => event.target.setCustomValidity(""));
}
