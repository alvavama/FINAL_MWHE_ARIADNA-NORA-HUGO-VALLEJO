(function () {

    const CARPETA = 'assets/emojis/';

    const EMOJI = /\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;

    const IGNORAR = ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'OPTION'];

    function nombreArchivo(emoji) {
        return Array.from(emoji)
            .map(function (letra) { return letra.codePointAt(0); })
            .filter(function (codigo) { return codigo !== 0xfe0f; })
            .map(function (codigo) { return codigo.toString(16); })
            .join('-') + '.png';
    }

    function crearImagen(emoji) {
        const img = document.createElement('img');
        img.className = 'emoji';
        img.src = CARPETA + nombreArchivo(emoji);
        img.alt = emoji;
        img.draggable = false;
        img.decoding = 'async';

        img.addEventListener('error', function () {
            img.replaceWith(document.createTextNode(emoji));
        });
        return img;
    }

    function cambiarEmojis(raiz) {
        const recorrido = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
            acceptNode: function (nodo) {
                const padre = nodo.parentElement;
                if (!padre || IGNORAR.includes(padre.tagName)) return NodeFilter.FILTER_REJECT;
                EMOJI.lastIndex = 0;
                return EMOJI.test(nodo.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
            }
        });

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

    window.emojisApple = cambiarEmojis;

})();
