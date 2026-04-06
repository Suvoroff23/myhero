
const main_text_element = document.getElementById("codex_main_text_id");

const full_html_text = main_text_element.innerHTML;
const full_text = main_text_element.innerText;

const shorten_codex_length = 150;

if(full_text.length > shorten_codex_length){

    const shorten_text = full_text.substring(0, shorten_codex_length) + ' ... <a id="read_more_codex_main_text" href="#">Читать далее</a>';

    main_text_element.innerHTML = shorten_text;

    document.getElementById("read_more_codex_main_text").addEventListener('click', (ev)=>{
        main_text_element.innerHTML = full_html_text;
    });

}





