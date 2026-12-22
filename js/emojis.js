/* =========================================================
   emojis.js · Emojis de Apple en todos los ordenadores
   Windows y Android pintan los emojis con su propia fuente,
   así que cambiamos cada emoji del texto por su imagen PNG
   (exportada desde Figma) en assets/emojis/.

   Nombre de cada imagen: el código Unicode del emoji en
   hexadecimal, sin el selector FE0F. Ejemplo: 😂 → 1f602.png
   Para añadir un emoji nuevo: exportarlo desde la página
   "EMOJIS · export web" de Figma y guardarlo con ese nombre.
   Si falta la imagen, se queda el emoji de texto de siempre.

   Va ANTES de main.js: así SplitText ya encuentra las imágenes.
   ========================================================= */

(function () {

    const CARPETA = 'assets/emojis/';

    // Un emoji, o varios unidos con "pegamento" (U+200D), como 😵‍💫
    const EMOJI = /\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;

    // Etiquetas donde no tocamos el texto
    const IGNORAR = ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'OPTION'];


    /* ---------- 1 · De emoji a nombre de archivo ---------- */
    function nombreArchivo(emoji) {
        return Array.from(emoji)
            .map(function (letra) { return letra.codePointAt(0); })
            .filter(function (codigo) { return codigo !== 0xfe0f; })
            .map(function (codigo) { return codigo.toString(16); })
            .join('-') + '.png';
    }


    /* ---------- 2 · Crear la imagen ---------- */
    function crearImagen(emoji) {
        const img = document.createElement('img');
        img.className = 'emoji';
        img.src = CARPETA + nombreArchivo(emoji);
        img.alt = emoji;              // si copias el texto o falla la imagen, sigue el emoji
        img.draggable = false;
        img.decoding = 'async';

        // Si no existe la imagen, volvemos a poner el emoji como texto
        img.addEventListener('error', function () {
            img.replaceWith(document.createTextNode(emoji));
        });
        return img;
    }


    /* ---------- 3 · Recorrer el texto de un elemento ---------- */
    function cambiarEmojis(raiz) {
        const recorrido = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
            acceptNode: function (nodo) {
                const padre = nodo.parentElement;
                if (!padre || IGNORAR.includes(padre.tagName)) return NodeFilter.FILTER_REJECT;
                EMOJI.lastIndex = 0;
                return EMOJI.test(nodo.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
            }
        });

        // Primero los guardamos y después los cambiamos (si no, el recorrido se pierde)
        const nodos = [];
        while (recorrido.nextNode()) nodos.push(recorrido.currentNode);

        nodos.forEach(function (nodo) {
            const texto = nodo.nodeValue;
            const trozos = document.createDocumentFragment();
            let ultimo = 0;

            texto.replace(EMOJI, function (emoji, posicion) {
                trozos.append(texto.slice(ultimo, posicion), crearImagen(emoji));
                ultimo = posicion + emoji.length;
            });
            trozos.append(texto.slice(ultimo));
            nodo.replaceWith(trozos);
        });
    }

    cambiarEmojis(document.body);

    // Por si main.js escribe texto con emojis más tarde: emojisApple(elemento)
    window.emojisApple = cambiarEmojis;

})();
