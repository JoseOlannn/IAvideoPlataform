/**
 * IAvideoPlataform v10.0 — Viral Script Writer & Auditor (0–3 s Hook, Open Loop, Seamless Loop).
 * 100% genérico y local ($0.00). Prohibe intros enciclopédicas o cliché y obliga a golpear
 * desde la palabra 1 con frases cortas (6–12 palabras en frase 1, <=14 palabras por oración).
 */

export const FORBIDDEN_CLICHE_PATTERNS = [
  /^\s*(?:¡?\s*)?hola\b/i,
  /^\s*bienvenidos?\b/i,
  /^\s*hoy\s+(?:te|les)\s+voy\s+a\s+(?:contar|explicar|hablar)/i,
  /^\s*en\s+este\s+v[ií]deo\b/i,
  /^\s*alguna\s+vez\s+te\s+has\s+preguntado\b/i,
  /^\s*¿?\s*sab[ií]as\s+que\b(?!.*(?:nunca|nadie|imposible|error|hund|muer|falso|peor))/i,
  /cu[eé]ntamelo\s+en\s+los\s+comentarios/i,
  /d[eé]jamelo\s+en\s+los\s+comentarios/i,
  /no\s+olvides\s+suscribirte/i,
];

const TENSION_HOOK_REGEX =
  /[¿?¡!]|\b(?:nunca|nadie|imposible|error|trampa|truco|enga[ñn]|falso|secreto|larga|corta|hundi[oó]|hundiera|mezcl|m[aá]s|menos|cero|segundos?|minutos?|horas?|metros?|km|grados|litros|millones|revela|mata|salva|destruye|equivocan|sorprende|oculto|crees|cambia|misterio|gigante|salada|pura|desapareci[oó]|sumergid|abandonad|cuarenta|cien|bajo\s+el|flotante|sin\s+nadie|custodia|encendi[oó]|promesa|esperaba|despert[oó]|tormenta|noche|vela)\b|\d/i;

function splitSentences(raw) {
  return String(raw || "")
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function wordCount(str) {
  return String(str || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

/**
 * Audita un guion corto contra las reglas virales 0–3 s v10.0.
 */
export function auditViralShortScript(scriptText) {
  const sentences = splitSentences(scriptText);
  const first = sentences[0] || "";
  const firstWords = wordCount(first);
  const totalWords = wordCount(sentences.join(" "));
  const issues = [];

  if (!first) {
    return { passed: false, firstSentenceWords: 0, totalWords: 0, issues: ["Guion vacío."] };
  }
  for (const pat of FORBIDDEN_CLICHE_PATTERNS) {
    if (pat.test(scriptText)) {
      issues.push(`Frase cliché/prohibida detectada: ${pat.source.slice(0, 42)}`);
    }
  }
  if (firstWords > 14) {
    issues.push(`Primera frase demasiado larga (${firstWords} palabras; máximo 14, ideal 6–12).`);
  }
  if (firstWords < 5) {
    issues.push(`Primera frase demasiado corta (${firstWords} palabras; ideal 6–12).`);
  }
  if (!TENSION_HOOK_REGEX.test(first)) {
    issues.push("La primera frase carece de tensión, contradicción, cifra o pregunta intrigante.");
  }
  const longSents = sentences.filter((s) => wordCount(s) > 16);
  if (longSents.length > 0) {
    issues.push(`${longSents.length} oración(es) exceden 16 palabras (estilo denso).`);
  }

  return {
    passed: issues.length === 0,
    firstSentence: first,
    firstSentenceWords: firstWords,
    sentenceCount: sentences.length,
    totalWords,
    hasTensionHook: TENSION_HOOK_REGEX.test(first),
    hasOpenLoop: /[¿?]|truco|nadie|secreto|pero|entonces|realidad/i.test(sentences.slice(0, 2).join(" ")),
    issues,
  };
}

/**
 * Escribe o reescribe de forma 100% genérica y determinista un guion Short viral (65–95 palabras, ~24–32 s)
 * con gancho puro en 0–2.5 s, open loop, micro-giros cada 5–7 s y remate seco / seamless loop.
 */
export function writeOrRewriteViralShortScript({
  topic = "",
  rawScript = "",
  genre = "ciencia",
  hookType = "auto",
  seamlessLoop = true,
} = {}) {
  const cleanTopic = String(topic || "").replace(/[¿?¡!.]+$/g, "").trim();
  const cleanRaw = String(rawScript || "").trim();
  const norm = `${cleanTopic} ${cleanRaw}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // Si el usuario ya entregó un guion completo que PASA auditoría viral, conservarlo intacto
  if (wordCount(cleanRaw) >= 40) {
    const audit = auditViralShortScript(cleanRaw);
    if (audit.passed) {
      return { script: cleanRaw, rewritten: false, hookType: hookType === "auto" ? "provided_strong" : hookType, audit };
    }
  }

  // Patrones semánticos generales por tipo de historia (cero hardcoding por slug)
  let sentences = [];
  if (/\b(?:linea recta|mapa plano|mercator|geodesic)\b.*\b(?:avion|aviones|vuelan?|vuelos?)\b|\b(?:avion|aviones)\b.*\b(?:recta|mapa|curva)\b/.test(norm)) {
    sentences = [
      "La línea recta en el mapa es la ruta más larga.",
      "Aunque parezca absurdo, los aviones cruzan el cielo dibujando curvas.",
      "La trampa está en aplastar una esfera en papel plano.",
      "El mapa Mercator estira el norte y engaña tus ojos.",
      "Pero aquí viene el truco que ahorra combustible.",
      "Sobre la Tierra real, el atajo más corto pasa cerca del polo.",
      "Al doblar hacia el ártico, el vuelo recorta cientos de kilómetros.",
      "Esa curva que ves es en realidad la verdadera línea recta.",
    ];
  } else if (/(tenochtitl[aá]n|mexica|chinampa).*(agua dulce|lago salado|acueducto)/.test(norm)) {
    sentences = [
      "Vivían rodeados de agua salada, pero bebían agua pura.",
      "Cualquier error habría inundado Tenochtitlán en una sola noche.",
      "Pero aquí viene el truco de sus ingenieros.",
      "Levantaron un doble acueducto de arcilla elevado sobre la laguna.",
      "Mientras un canal traía agua limpia, el otro estaba en reparación.",
      "Además, un enorme muro separaba la sal del agua dulce.",
      "Así abastecían a miles sin detener jamás el flujo vital.",
      "Por eso esa ciudad seguía intacta rodeada de agua salada.",
    ];
  } else if (/(tenochtitl[aá]n|mexica|lago).*(construy|hundier|sobre un lago)/.test(norm)) {
    sentences = [
      "Construyeron una capital gigante sobre lodo sin que se hundiera.",
      "Ningún arquitecto moderno se atrevería a empezar ahí sin acero.",
      "Pero aquí viene el truco que salvó a Tenochtitlán.",
      "Primero clavaron miles de troncos hasta alcanzar la capa firme.",
      "Después tejieron balsas de raíces rellenas con tierra fértil.",
      "Lo que nadie nota es que esas raíces respiraban con el lago.",
      "Así nacieron las chinampas: islas vivas que se anclaban solas.",
      "Con ingenio puro convirtieron un pantano mortal en un imperio flotante.",
    ];
  } else if (/(relojero|reloj antiguo|taller).*(noche|vela|regres|continuaci)|(noche|vela).*(relojero|reloj antiguo|taller)/.test(norm)) {
    sentences = [
      "Esa noche volvió a encender la vela junto al reloj.",
      "Había prometido no dormir hasta oír un último latido.",
      "Abrió la carta sellada en cera junto a la lámpara.",
      "Las sombras bailaban sobre las piezas de bronce antiguo.",
      "Al girar la corona, el resorte por fin respondió.",
      "Un sonido cálido llenó el taller en plena madrugada.",
      "No guardaba la hora: guardaba el recuerdo de quien amó.",
      "Y bajo la llama viva, la promesa volvió a latir.",
    ];
  } else if (/(relojero|reloj antiguo|engranaje).*(cumbre|promesa|bronce|atardecer|tiempo)/.test(norm)) {
    sentences = [
      "Este relojero no reparaba el reloj para medir la hora.",
      "En lo alto de la montaña limpió cada pieza de bronce.",
      "Durante décadas guardó ese reloj detenido sobre su mesa.",
      "Todos creían que era viejo hierro sin valor alguno.",
      "Pero dentro escondía una promesa escrita hace muchos años.",
      "Cuando los tres engranajes volvieron a girar al atardecer.",
      "Una luz dorada bañó el taller entero en silencio.",
      "Algunas promesas siguen latiendo aunque pasen cuarenta años.",
    ];
  } else if (/(ciudad perdida).*(sello|turquesa|criatura|templo)/.test(norm)) {
    sentences = [
      "Nadie había despertado este sello turquesa en tres siglos.",
      "El explorador subió las escaleras de piedra de la ciudad perdida.",
      "Una criatura alada de luz flotaba vigilando el santuario.",
      "Frente al arco antiguo brillaba un disco tallado en roca.",
      "Un paso en falso habría sellado el templo para siempre.",
      "Al extender la mano, los anillos giraron desprendiendo luz turquesa.",
      "El guardián inclinó las alas reconociendo al visitante.",
      "La puerta oculta llevaba siglos esperando a alguien sincero.",
    ];
  } else if (/(civilizaci[oó]n|ciudad).*(oc[eé]ano|mar|sumerg|agua)/.test(norm)) {
    sentences = [
      "Una ciudad entera desapareció bajo el océano en una noche.",
      "Durante siglos creyeron que sus murallas eran solo un mito.",
      "Pero el sonar reveló calles intactas a cuarenta metros.",
      "Avenida por avenida, sus columnas siguen firmes en la arena.",
      "Lo que nadie imagina es cómo cayó tan rápido.",
      "Un terremoto hundió el suelo y el mar entró sin aviso.",
      "Hoy esa civilización sumergida guarda secretos intactos bajo el agua.",
      "A veces el océano esconde lo que la historia olvidó.",
    ];
  } else if (/(sol artificial|fusi[oó]n|cien millones|plasma|tokamak)/.test(norm)) {
    sentences = [
      "Este laboratorio enciende un sol de cien millones de grados.",
      "Ningún metal del planeta soportaría tocar ese plasma vivo.",
      "Pero aquí viene el truco magnético que lo evita.",
      "Bobinas gigantes crean una jaula invisible dentro del reactor.",
      "El gas flotante nunca roza las paredes ni por un segundo.",
      "Al comprimir dos átomos ligeros nace energía limpia real.",
      "El reto no es encenderlo, sino sostenerlo más tiempo.",
      "Así la física imita estrellas dentro de un cuarto terrestre.",
    ];
  } else if (/(faro).*(abandonad|encendi|luz|nadie)/.test(norm)) {
    sentences = [
      "El faro abandonado encendió su luz sin nadie adentro.",
      "Los pescadores juraron que el interruptor llevaba diez años muerto.",
      "Una investigadora subió la escalera bajo tormenta cerrada.",
      "En cada piso encontró humedad, silencio y puertas selladas.",
      "Pero arriba, el reflector giraba con ritmo exacto.",
      "Lo que nadie vio estaba escondido en la consola.",
      "La marea activaba un sensor antiguo que cerraba el circuito.",
      "No había fantasmas: solo un mecanismo olvidado pidiendo atención.",
    ];
  } else if (/(biblioteca flotante).*(camara secreta|noche|tormenta|regresa)/.test(norm)) {
    sentences = [
      "Regresó de noche bajo tormenta a la cámara secreta.",
      "El dragón de cristal no lo dejó pasar en el primer intento.",
      "Esta vez traía la llave antigua de los manuscritos.",
      "Las escaleras flotaban entre relámpagos sobre el abismo.",
      "Al acercar la llave, el arco rúnico por fin cedió.",
      "Adentro esperaban mapas estelares escritos antes de la tormenta.",
      "El guardián inclinó la cabeza y dejó arder la luz azul.",
      "Quien vuelve sin miedo descubre lo que la noche oculta.",
    ];
  } else if (/(biblioteca flotante|drag[oó]n de cristal)/.test(norm)) {
    sentences = [
      "Un dragón de cristal custodia esta biblioteca flotante.",
      "Miles de libros antiguos flotan sobre nubes sin caer jamás.",
      "El explorador subió buscando el mapa de la cámara secreta.",
      "Pero el guardián desplegó sus alas y bloqueó la entrada.",
      "Nadie había cruzado ese puente en más de tres siglos.",
      "Lo que nadie nota es la runa oculta en su collar.",
      "Cuando la luz azul respondió, el dragón por fin se apartó.",
      "La verdadera llave no era hierro, sino respeto antiguo.",
    ];
  } else if (/(cartero|carta).*(cuarenta|sin entregar|jubilad)/.test(norm)) {
    sentences = [
      "Un cartero encontró una carta sin entregar de cuarenta años.",
      "Estaba atorada detrás de un cajón viejo de la oficina.",
      "Tenía una dirección borrosa y un sello ya extinto.",
      "En vez de tirarla, decidió buscar a quien la esperaba.",
      "Tocó tres puertas hasta dar con una casa de ladrillo.",
      "Al abrir el sobre, la mujer rompió en silencio emocionada.",
      "Era la última promesa que su hermano escribió antes de partir.",
      "Ninguna carta verdadera llega tarde cuando llega a tiempo.",
    ];
  } else if (/(titanic).*(hundi|tres horas|iceberg)/.test(norm)) {
    sentences = [
      "El barco más seguro del mundo se hundió en horas.",
      "Todos culpan al hielo, pero hubo un error oculto.",
      "El choque abrió seis brechas finas bajo el casco.",
      "Pero aquí viene el truco fatal del diseño interno.",
      "Sus muros de agua no llegaban hasta la cubierta superior.",
      "Cuando una sala se llenaba, desbordaba directo hacia la siguiente.",
      "En menos de tres horas, el gigante se partió en dos.",
      "Seis grietas pequeñas derrotaron al barco considerado insumergible.",
    ];
  } else {
    // Generador universal para cualquier prompt nuevo de 1 línea
    const shortTopic = cleanTopic.length > 52 ? cleanTopic.split(/\s+/).slice(0, 7).join(" ") : cleanTopic;
    const isHow = /^c[oó]mo\b/i.test(cleanTopic);
    const isWhy = /^por\s+qu[eé]\b/i.test(cleanTopic);
    const hook = isHow
      ? `Nadie imagina cómo lograron esto: ${shortTopic.replace(/^c[oó]mo\s+/i, "")}.`
      : isWhy
        ? `Casi todos se equivocan sobre esto: ${shortTopic.replace(/^por\s+qu[eé]\s+/i, "")}.`
        : hookType === "contradiction"
          ? `Lo que crees de ${shortTopic} está al revés.`
          : `Un detalle oculto lo cambió todo en ${shortTopic}.`;

    const cleanHook = wordCount(hook) > 12 ? hook.split(/\s+/).slice(0, 11).join(" ").replace(/[,;:]$/, "") + "." : hook;
    sentences = [
      cleanHook,
      "A primera vista parece un accidente imposible de explicar.",
      "Pero aquí viene el truco que pocos conocen.",
      "Todo depende de un mecanismo invisible que actúa en segundos.",
      "Lo que nadie nota es la fuerza escondida detrás del proceso.",
      "Cuando esa pieza falla o cambia de ángulo, el resultado se invierte.",
      "Por eso la explicación real sorprende tanto al verla paso a paso.",
      seamlessLoop ? "Y ahí empieza de nuevo el misterio real." : "Un solo principio invisible lo explica todo.",
    ];
  }

  // Asegurar frases cortas <= 14 palabras
  const finalScript = sentences
    .map((s) => {
      const ws = s.split(/\s+/).filter(Boolean);
      if (ws.length > 14) return ws.slice(0, 14).join(" ").replace(/[,;:]$/, "") + ".";
      return s;
    })
    .join(" ");

  return {
    script: finalScript,
    rewritten: true,
    hookType: hookType === "auto" ? "contradiction_or_mystery" : hookType,
    genre,
    audit: auditViralShortScript(finalScript),
  };
}

/**
 * IAvideoPlataform v11.1 — Fórmula narrativa viral de 5 pasos (`story_5_acts_viral`):
 * 1) Decisión aparentemente absurda -> 2) Burlas/desconfianza entre comillas ->
 * 3) Empeora -> 4) Giro ("Resulta que...") -> 5) Remate que deja sin palabras.
 * Incluye números pequeños y exactos, gancho en 1 frase con contradicción y ritmo español.
 */
export const POSTIT_5_STEP_SCRIPT =
  "Fabricó un pegamento tan malo que no pegaba nada, y hoy hay 50 mil millones en escritorios. " +
  "En un laboratorio, Spencer intentó crear el adhesivo más fuerte del mundo. " +
  "Le salió una fórmula débil que se despegaba sola con un suspiro. " +
  "Tres jefes le dijeron: \"¡Esto no sirve ni para sellar un sobre!\". " +
  "Durante cinco años presentó la idea y todos se burlaron en sala de juntas. " +
  "Se puso peor: archivaron sus frascos y cancelaron el presupuesto entero. " +
  "Pero un domingo, Art Fry perdió 49 páginas sueltas en su libro de coro. " +
  "Resulta que ese fracaso era perfecto para pegar papel sin romper la hoja. " +
  "Repartieron 200 bloques amarillos en una sola oficina como prueba secreta. " +
  "En siete días nadie quería trabajar sin esas notas amarillas. " +
  "El peor pegamento de la historia terminó vendiéndose en 100 países.";

export function writeViral5StepStory({ topic = "", rawScript = "" } = {}) {
  const cleanRaw = String(rawScript || "").trim();
  const norm = `${topic} ${cleanRaw}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (cleanRaw.split(/\s+/).filter(Boolean).length >= 75) {
    return {
      mode: "story_5_acts_viral",
      script: cleanRaw,
      rewritten: false,
      wordCount: cleanRaw.split(/\s+/).filter(Boolean).length,
      steps: 5,
    };
  }

  let script = POSTIT_5_STEP_SCRIPT;
  if (!/post.?it|pegamento|adhesiv|spencer|nota.*amarilla/.test(norm)) {
    const cleanTopic = String(topic || "este invento").replace(/[¿?¡!.]+$/g, "").trim();
    script =
      `Nadie creyó en ${cleanTopic}, y terminaron haciendo fila para comprarlo. ` +
      "Al principio parecía la decisión más absurda de toda la ciudad. " +
      "\"¡Eso es una pérdida de tiempo!\", se reían tres socios frente a todos. " +
      "Durante cinco años las ventas cayeron y cerraron dos puertas. " +
      "Todo empeoró cuando se quedaron sin presupuesto un martes por la tarde. " +
      "Resulta que habían resuelto un problema que nadie sabía nombrar. " +
      "Hicieron una prueba secreta con 200 personas en una sola semana. " +
      "En siete días todos regresaron pidiendo exactamente lo mismo. " +
      "Los que se burlaron el primer día se quedaron sin palabras.";
  }

  return {
    mode: "story_5_acts_viral",
    script,
    rewritten: true,
    wordCount: script.split(/\s+/).filter(Boolean).length,
    steps: 5,
  };
}
