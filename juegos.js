"use strict";

(() => {
  const doors = [0, 1, 2];
  const coin = ["Cara", "Cruz"];
  const die = [1, 2, 3, 4, 5, 6];
  const events = {cara: ["Cara"], even: [2, 4, 6], greater: [5, 6], six: [6]};
  const diceGlyphs = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
  const percent = new Intl.NumberFormat("es-ES", {style: "percent", maximumFractionDigits: 1});
  const probabilityFormat = "Usa una fracción equivalente, un decimal con al menos tres cifras si redondeas, o un porcentaje con el signo % y al menos una cifra decimal si redondeas. Se admite coma o punto decimal.";
  const choose = (items, random = Math.random) => items[Math.floor(random() * items.length)];

  function revealedDoor(car, choice, random = Math.random) {
    return choose(doors.filter(door => door !== choice && door !== car), random);
  }

  function strategyWins(car, choice, opened) {
    const remaining = doors.find(door => door !== choice && door !== opened);
    return {keep: choice === car, change: remaining === car};
  }

  function numberFrom(input) {
    const clean = input.trim().replace(/\s+/g, "").replace(",", ".");
    const fraction = clean.match(/^(\d+)\/(\d+)$/);
    if (fraction) return Number(fraction[2]) ? Number(fraction[1]) / Number(fraction[2]) : NaN;
    if (!/^(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(clean)) return NaN;
    return clean.endsWith("%") ? Number(clean.slice(0, -1)) / 100 : Number(clean);
  }

  function checkAnswer(question, actual) {
    if (question.type === "number") {
      const value = numberFrom(actual);
      if (!question.probability && !/^\d+$/.test(actual.trim())) return null;
      if (!Number.isFinite(value) || (question.probability && (value < 0 || value > 1))) return null;
      return Math.abs(value - question.answer) <= (question.tolerance ?? 0);
    }
    if (question.type === "multiple") {
      if (!actual.length) return null;
      return actual.length === question.answer.length && actual.every(value => question.answer.includes(value));
    }
    return actual === null ? null : actual === question.answer;
  }

  const questions = [
    {topic: "Azar y sucesos", type: "choice", prompt: "Las tres fichas ya están sobre la mesa. Si las contamos dos veces sin tocar nada, ¿qué tipo de experimento es?",
      options: ["Determinista", "Aleatorio", "Imposible de repetir"], answer: 0,
      hint: "Piensa si puede cambiar el resultado al repetirlo en las mismas condiciones.",
      reason: "Es determinista. Siempre contamos tres si las fichas y las condiciones se mantienen."},
    {topic: "Azar y sucesos", type: "choice", prompt: "Verdadero o falso. Tras cuatro cruces, una moneda equilibrada tiene más probabilidad de dar cara en el siguiente lanzamiento independiente.",
      options: ["Verdadero", "Falso"], answer: 1,
      hint: "¿Guarda la moneda un registro de lo que acaba de ocurrir?",
      reason: "Falso. Una tirada independiente conserva la probabilidad 1/2 de cara, ocurra lo que ocurra antes."},
    {topic: "Regla de Laplace", type: "multiple", prompt: "En un dado de seis caras, marca todos los resultados que hacen ganar con la regla «sacar un número par».",
      options: ["1", "2", "3", "4", "5", "6"], answer: [1, 3, 5],
      hint: "Un número es par si se puede dividir exactamente entre dos.",
      reason: "El suceso es {2, 4, 6}. Son tres resultados favorables de los seis posibles."},
    {topic: "Regla de Laplace", type: "number", probability: true, prompt: "¿Qué probabilidad tiene sacar un número mayor que 4 en un dado equilibrado?",
      answer: 1 / 3, tolerance: .00055, hint: "Escribe las seis caras. ¿Cuáles son estrictamente mayores que cuatro?",
      reason: "Hay dos casos favorables, el 5 y el 6, entre seis equiprobables. 2/6 = 1/3, cerca del 33,33 %."},
    {topic: "Regla de Laplace", type: "choice", prompt: "Un dado del tornillo saca el 6 más a menudo que las demás caras. ¿Es razonable afirmar que P(6) = 1/6 porque el dado tiene seis caras?",
      options: ["Sí, cualquier dado de seis caras da 1/6 para cada cara", "No, el recuento directo exige resultados equiprobables", "Sí, siempre que lo lancemos cien veces"], answer: 1,
      hint: "Recuerda qué condición hace falta antes de dividir casos favorables entre posibles.",
      reason: "La regla de Laplace exige equiprobabilidad. Podemos estimar la probabilidad del seis en el dado trucado con la frecuencia relativa de muchas tiradas."},
    {topic: "El Gran Portazo", type: "choice", prompt: "Elegiste la puerta 1. El coche se puso detrás de la puerta 3. ¿Qué puerta tiene que abrir el presentador?",
      options: ["La 1", "La 2", "La 3", "Cualquiera de las tres"], answer: 1,
      hint: "Tacha la puerta elegida y la que esconde el coche.",
      reason: "Tiene que abrir la puerta 2. La 1 es tu elección y la 3 contiene el coche."},
    {topic: "El Gran Portazo", type: "number", probability: true, prompt: "Con las reglas del concurso, ¿qué probabilidad hay de ganar si cambias siempre?",
      justify: "Explica en cuántos repartos iniciales empezarías con cabra y qué hace el presentador.",
      answer: 2 / 3, tolerance: .00055, hint: "Cambiar gana cada vez que la elección inicial es una cabra. ¿Cuántas hay en el plató?",
      reason: "De tres ubicaciones iniciales equiprobables, dos dejan una cabra en la puerta que elegiste. El presentador elimina la otra cabra y cambiar gana en esos dos casos. La probabilidad es 2/3."},
    {topic: "Frecuencia relativa", type: "number", prompt: "En una tanda ficticia de 40 partidas se ganó 28 veces cambiando. ¿Cuántas veces no ganó esa estrategia?",
      answer: 12, hint: "Separa todas las partidas en dos grupos: ganar o no ganar.",
      reason: "40 − 28 = 12. Doce es la frecuencia absoluta de las derrotas."},
    {topic: "Frecuencia relativa", type: "number", probability: true, prompt: "El gráfico de una tanda ficticia muestra el total de partidas y las victorias al cambiar. ¿Cuál es la frecuencia relativa de victoria?",
      chart: [{label: "Partidas", count: 40}, {label: "Victorias", count: 28}],
      answer: .7, tolerance: .00055, hint: "Divide victorias entre partidas. Ese cociente también se puede expresar como porcentaje.",
      reason: "28/40 = 7/10 = 0,7 = 70 %. Es la frecuencia observada en esa tanda, no la probabilidad teórica del concurso."},
    {topic: "Frecuencia relativa", type: "number", probability: true, prompt: "Dos equipos juegan tandas distintas. Uno gana 4 de 10 y otro 12 de 20. ¿Cuál es la frecuencia relativa conjunta?",
      answer: 16 / 30, tolerance: .00055, justify: "Explica por qué hay que sumar los recuentos en vez de promediar directamente los dos porcentajes.",
      hint: "Suma victorias por una parte y número de partidas por otra.",
      reason: "Juntamos 4 + 12 = 16 victorias de 10 + 20 = 30 partidas. La frecuencia relativa es 16/30, aproximadamente 53,3 %. Los equipos jugaron cantidades distintas, así que promediar sus porcentajes con igual peso daría otro resultado."}
  ];

  if (typeof document === "undefined") {
    if (typeof module !== "undefined") module.exports = {revealedDoor, strategyWins, numberFrom, checkAnswer, questions};
    return;
  }

  const element = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  const image = (name, description) => {
    const node = element("img");
    node.src = `assets/${name}.webp`;
    node.alt = description;
    return node;
  };

  function setupTrials(section) {
    const isCoin = section.dataset.trials === "coin";
    const faces = isCoin ? coin : die;
    const get = name => section.querySelector(`[data-${name}]`);
    const token = get("token");
    const status = get("status");
    const selector = get("event");
    let tally = new Map(faces.map(face => [face, 0]));
    let total = 0;
    const favorable = () => events[isCoin ? "cara" : selector.value];

    function render() {
      const wins = favorable().reduce((sum, face) => sum + tally.get(face), 0);
      const theory = favorable().length / faces.length;
      const observed = total ? percent.format(wins / total) : "—";
      get("result").textContent = `${wins} éxitos de ${total} lanzamientos · Observada: ${observed} · Teórica: ${percent.format(theory)}`;
      get("fill").style.width = `${total ? wins * 100 / total : 0}%`;
      get("theory").style.left = `${theory * 100}%`;
      get("counts").replaceChildren(...faces.map(face => {
        const wins = favorable().includes(face);
        const node = element("li", `${face}: ${tally.get(face)}${wins ? " · favorable" : ""}`, wins ? "favorable" : "");
        return node;
      }));
    }

    for (const button of section.querySelectorAll("[data-roll]")) {
      button.addEventListener("click", () => {
        const count = Number(button.dataset.roll);
        let last;
        let successes = 0;
        for (let i = 0; i < count; i++) {
          last = choose(faces);
          tally.set(last, tally.get(last) + 1);
          if (favorable().includes(last)) successes++;
        }
        total += count;
        token.textContent = isCoin ? last === "Cara" ? "C" : "✕" : diceGlyphs[last - 1];
        token.classList.remove("roll");
        void token.offsetWidth;
        token.classList.add("roll");
        status.textContent = count === 1 ? `Ha salido ${typeof last === "string" ? last.toLowerCase() : last}.` : `Tanda de ${count}: ${successes} éxitos.`;
        render();
      });
    }
    selector?.addEventListener("change", () => {
      status.textContent = total ? "Recalculamos el suceso con los lanzamientos que ya hiciste." : "Suceso cambiado. Prueba una tirada.";
      render();
    });
    get("reset").addEventListener("click", () => {
      total = 0;
      tally = new Map(faces.map(face => [face, 0]));
      token.classList.remove("roll");
      token.textContent = isCoin ? "C" : "⚄";
      status.textContent = "Recuento a cero. Puedes volver a lanzar.";
      render();
    });
    render();
  }

  function setupMonty() {
    const buttons = [...document.querySelectorAll("[data-door]")];
    const byId = id => document.getElementById(id);
    const status = byId("host-status");
    const keep = byId("keep");
    const swap = byId("swap");
    const next = byId("next-round");
    let total = 0;
    let keepWins = 0;
    let swapWins = 0;
    let played = 0;
    let current;
    let timer;

    function register(car, choice, opened) {
      const result = strategyWins(car, choice, opened);
      total++;
      keepWins += Number(result.keep);
      swapWins += Number(result.change);
    }

    function score() {
      byId("monty-count").textContent = total ? `${total} repartos · ${played} ${played === 1 ? "partida jugada" : "partidas jugadas"} a mano.` : "Aún no hay partidas registradas.";
      for (const [prefix, wins] of [["keep", keepWins], ["swap", swapWins]]) {
        byId(`${prefix}-count`).textContent = total ? `${wins}/${total} · ${percent.format(wins / total)}` : "—";
        byId(`${prefix}-bar`).style.width = `${total ? wins * 100 / total : 0}%`;
      }
    }

    function fresh() {
      clearTimeout(timer);
      current = {car: choose(doors), choice: null, opened: null, waiting: false, over: false};
      for (const [i, button] of buttons.entries()) {
        button.disabled = false;
        button.classList.remove("revealed", "picked");
        button.querySelector(".door-prize").replaceChildren();
        button.setAttribute("aria-label", `Puerta ${i + 1}`);
        button.setAttribute("aria-pressed", "false");
      }
      keep.disabled = swap.disabled = true;
      status.textContent = "Elige una puerta para empezar.";
    }

    function reveal(i) {
      const button = buttons[i];
      const prize = i === current.car ? "coche" : "cabra";
      button.querySelector(".door-prize").replaceChildren(image(prize, ""), element("span", prize === "coche" ? "Coche" : "Cabra"));
      button.classList.add("revealed");
      button.setAttribute("aria-label", `Puerta ${i + 1} abierta: ${prize}`);
    }

    for (const [i, button] of buttons.entries()) {
      button.addEventListener("click", () => {
        if (current.choice !== null) return;
        current.choice = i;
        current.opened = revealedDoor(current.car, i);
        current.waiting = true;
        button.classList.add("picked");
        button.setAttribute("aria-pressed", "true");
        for (const door of buttons) door.disabled = true;
        status.textContent = `Eliges la puerta ${i + 1}. El presentador busca una cabra detrás de otra puerta…`;
        timer = setTimeout(() => {
          reveal(current.opened);
          current.waiting = false;
          status.textContent = `¡Cabra en la puerta ${current.opened + 1}! ¿Mantienes la ${i + 1} o cambias a la otra puerta cerrada?`;
          keep.disabled = swap.disabled = false;
          keep.focus();
        }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 560);
      });
    }

    function decide(change) {
      if (current.choice === null || current.waiting || current.over) return;
      const destination = change ? doors.find(i => i !== current.choice && i !== current.opened) : current.choice;
      current.over = true;
      keep.disabled = swap.disabled = true;
      register(current.car, current.choice, current.opened);
      played++;
      for (const [i, button] of buttons.entries()) {
        reveal(i);
        button.classList.toggle("picked", i === destination);
        button.setAttribute("aria-pressed", String(i === destination));
      }
      status.textContent = destination === current.car
        ? `¡Coche en la puerta ${destination + 1}! Culebron: «Nene, ¿me dejas elegir la música?»`
        : `Cabra en la puerta ${destination + 1}. Culebron: «Nene, ya tienes quien se coma el mapa».`;
      score();
      next.focus();
    }

    keep.addEventListener("click", () => decide(false));
    swap.addEventListener("click", () => decide(true));
    next.addEventListener("click", () => {fresh(); buttons[0].focus();});
    for (const batch of document.querySelectorAll("[data-monty-batch]")) {
      batch.addEventListener("click", () => {
        for (let i = 0; i < Number(batch.dataset.montyBatch); i++) {
          const car = choose(doors);
          const choice = choose(doors);
          register(car, choice, revealedDoor(car, choice));
        }
        score();
      });
    }
    byId("monty-reset").addEventListener("click", () => {
      total = keepWins = swapWins = played = 0;
      fresh();
      score();
    });
    fresh();
    score();
  }

  function setupQuiz(panel) {
    let index = 0;
    let score = 0;

    function chart(rows) {
      const chart = element("div", "", "quiz-chart");
      const max = Math.max(...rows.map(row => row.count));
      for (const row of rows) {
        const entry = element("div", "", "bar-row");
        const bar = element("span", "", "quiz-bar");
        bar.style.setProperty("--bar", `${row.count * 100 / max}%`);
        entry.append(element("span", row.label), bar, element("b", String(row.count)));
        chart.append(entry);
      }
      return chart;
    }

    function finish() {
      const title = element("h2", `${score} de ${questions.length} al primer intento`);
      title.tabIndex = -1;
      const graduated = score >= 7;
      const reward = graduated ? "celebracion" : score >= 4 ? "risa" : "sorpresa";
      const message = graduated ? "¡Belligooooool! La cabra se quita el sombrero." : score >= 4
        ? "¡Nene, qué remontada! Revisa las que te hicieron pensar." : "Hasta la cabra necesitó un borrador. Repasa las pistas y prueba otra vez.";
      const artwork = image(reward, graduated ? "Davicin celebra con los brazos abiertos" : "Culebron anima al estudiante");
      artwork.className = "quiz-reward";
      const all = element("details");
      all.append(element("summary", "Revisar las diez respuestas razonadas"));
      const list = element("ol");
      for (const question of questions) {
        const item = element("li");
        item.append(element("strong", question.prompt), element("p", question.reason));
        list.append(item);
      }
      all.append(list);
      const again = element("button", "Volver a empezar");
      again.addEventListener("click", () => {index = score = 0; renderQuestion(true);});
      panel.replaceChildren(title, artwork, element("p", message), all, again);
      title.focus();
    }

    function renderQuestion(focus = false) {
      const question = questions[index];
      let attempts = 0;
      const progress = element("p", `Pregunta ${index + 1} de ${questions.length} · ${question.topic}`, "game-kicker");
      const title = element("h2", question.prompt);
      title.tabIndex = -1;
      const form = element("form", "", "quiz-form");
      const fields = element("fieldset", "", "quiz-options");
      fields.append(element("legend", question.type === "multiple" ? "Marca todas las que encajen" : "Tu respuesta"));
      if (question.type === "number") {
        const input = element("input");
        input.name = "answer";
        input.id = "quiz-answer";
        input.autocomplete = "off";
        input.placeholder = question.probability ? "Ej. 1/2 o 50 %" : "Ej. 12";
        const label = element("label", question.probability ? "Fracción, decimal o porcentaje" : "Escribe un número");
        label.htmlFor = input.id;
        const format = element("p", question.probability ? probabilityFormat : "Escribe un número entero, sin unidades ni símbolo %.");
        format.id = "quiz-answer-format";
        input.setAttribute("aria-describedby", format.id);
        fields.append(label, input, format);
      } else {
        for (const [i, option] of question.options.entries()) {
          const label = element("label", "", "quiz-option");
          const input = element("input");
          input.type = question.type === "multiple" ? "checkbox" : "radio";
          input.name = "answer";
          input.value = i;
          label.append(input, element("span", option));
          fields.append(label);
        }
      }
      if (question.justify) {
        const label = element("label", question.justify, "reasoning");
        label.htmlFor = "quiz-reason";
        const response = element("textarea");
        response.id = "quiz-reason";
        response.name = "reason";
        response.rows = 3;
        response.required = true;
        fields.append(label, response);
        fields.append(element("p", "Compara tu razonamiento con la explicación de referencia. La puntuación automática comprueba el resultado."));
      }
      const status = element("p", "", "quiz-status");
      status.setAttribute("role", "status");
      const actions = element("div", "", "game-actions");
      const submit = element("button", "Comprobar");
      submit.type = "submit";
      const next = element("button", index + 1 === questions.length ? "Ver resultado" : "Siguiente pregunta");
      next.type = "button";
      next.hidden = true;
      next.addEventListener("click", () => {
        index++;
        if (index === questions.length) finish();
        else renderQuestion(true);
      });
      const solution = element("button", "Ver explicación", "game-quiet");
      solution.type = "button";
      solution.hidden = true;
      const hint = element("details");
      hint.append(element("summary", "Pedir una pista"));
      const hintBody = element("div", "", "quiz-hint");
      hintBody.append(image("sorpresa", ""), element("p", question.hint));
      hint.append(hintBody);

      function resolve(correct) {
        fields.disabled = submit.disabled = true;
        solution.hidden = true;
        next.hidden = false;
        status.dataset.state = correct ? "correct" : "solution";
        status.textContent = `${correct ? "¡Bien visto! " : ""}${question.reason}`;
        next.focus();
      }

      solution.addEventListener("click", () => resolve(false));
      form.addEventListener("submit", event => {
        event.preventDefault();
        const selected = [...fields.querySelectorAll("input:checked")].map(input => Number(input.value));
        const actual = question.type === "number" ? form.elements.answer.value : question.type === "multiple" ? selected : selected[0] ?? null;
        if (question.justify && !form.elements.reason.value.trim()) {
          status.textContent = "Escribe cómo llegaste a tu respuesta.";
          return;
        }
        const result = checkAnswer(question, actual);
        if (result === null) {
          status.textContent = question.type === "number" ? "Introduce una respuesta válida antes de comprobar." : "Selecciona una respuesta.";
          return;
        }
        attempts++;
        if (result) {
          if (attempts === 1) score++;
          resolve(true);
        } else {
          status.dataset.state = "retry";
          status.textContent = "¡Nene, dale otra vuelta! Usa la pista y prueba otra vez.";
          hint.open = true;
          solution.hidden = false;
        }
      });
      actions.append(submit, solution, next);
      form.append(fields, status, actions, hint);
      panel.replaceChildren(progress, title);
      if (question.chart) panel.append(chart(question.chart));
      panel.append(form);
      if (focus) title.focus();
    }

    renderQuestion();
  }

  function setupPortazoChallenge(form) {
    const feedback = document.getElementById("portazo-feedback");
    const reward = document.getElementById("portazo-reward");
    form.addEventListener("submit", event => {
      event.preventDefault();
      const question = {type: "number", probability: true, tolerance: .00055, answer: 2 / 3};
      const result = checkAnswer(question, form.elements.answer.value);
      feedback.hidden = false;
      reward.hidden = result !== true;
      feedback.dataset.state = result ? "correct" : "retry";
      if (result === null) feedback.textContent = "Escribe la probabilidad como fracción, decimal o porcentaje.";
      else if (result) feedback.textContent = "¡Belligooooool! Cambiar gana en los dos repartos de tres donde tu primera elección era una cabra.";
      else feedback.textContent = "¡Nene, otra vuelta! Mira la tabla de los tres repartos y cuenta en cuántos gana el cambio.";
    });
  }

  document.querySelectorAll("[data-trials]").forEach(setupTrials);
  if (document.getElementById("host-status")) setupMonty();
  const portazo = document.getElementById("portazo-reto");
  if (portazo) setupPortazoChallenge(portazo);
  const quiz = document.getElementById("quiz-panel");
  if (quiz) setupQuiz(quiz);
})();
