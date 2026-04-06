

document.getElementById('select_uploaded_file_mime_type').addEventListener("change", (event) => {

    const current_file_mime_type = event.target.value;

    const appendElement = document.getElementById('file_select_path'); // change me

    appendElement.innerHTML = `
        <div class="spinner-border" role="status">
            <span class="visually-hidden">Loading...</span>
        </div>
    `;

    // to enable cookie with session id
    fetch(window.location.origin + '/accounts/admin/json/uploaded', {
        credentials: "same-origin",
        method: "POST",
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ mime_type: current_file_mime_type}),
      }).then((response) => response.json())
        .then((data) => {

            if(data.length == 0){
                appendElement.innerHTML = `
                <div class="bg-danger text-white">
                    <h5>Не найдено пока ни одного файла</h5>
                </div>`;
                return;
            }

            let select_files = `
            <ul>`;
            for (const fetchedFile of data) {

                let type_str = (fetchedFile.mimeType == 'image') ? 'изображение' : ((fetchedFile.mimeType == 'video') ? 'видео' : 'документы и/или другие типы');
                let media_str = '';
                if(fetchedFile.mimeType == 'image'){
                    media_str = `<img src="${fetchedFile.path}" style="max-height: 40vh; max-width: 100%; object-fit: contain;" />`
                } else if(fetchedFile.mimeType == "video"){
                    media_str = `<video src="${fetchedFile.path}" muted controls autoplay style="max-height: 40vh; max-width: 100%; object-fit: contain;"></video>`
                } else{
                    media_str = `<a href="${fetchedFile.path}">скачать по ссылке</a>`
                }

                select_files += `
                <li>
                    <h5>тип: "${type_str}"</h5>
                    <h5>url: "${fetchedFile.path}"</h5>
                    <br />
                    ${media_str}
                    <br /> 
                </li>
                `;
            }

            select_files += `</ul>`;

            appendElement.innerHTML = select_files;

    }).catch((err)=>{

        appendElement.innerHTML = `
        <div class="bg-danger text-white">
            <h5>Ошибка!</h5>
        </div>`;
      });

});
