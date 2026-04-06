
document.getElementById('update_nomination').addEventListener("change", (event) => {
    
    const nomination = event.target.value;

    const rowElement = document.getElementById('update_nomination_row');

    let second_col = document.getElementById('update_nomination_second_col');
    if(!second_col){
        
        const newColElement = document.createElement('div');
        newColElement.classList.add('col');
        
        const newMb3Element = document.createElement('div');
        newMb3Element.classList.add('mb-3');
        newMb3Element.setAttribute('id', 'update_nomination_second_col');

        newColElement.appendChild(newMb3Element);
        
        rowElement.appendChild(newColElement);

        second_col = newMb3Element;
    }

    let nomination_text;
    switch(nomination){
        case 'Семейная легенда: От сердца к сердцу':{
            nomination_text = `<strong>Формат</strong>: Рассказ или эссе (до 7000 знаков).<br /><br /> Расскажи историю человека из твоей семьи, чья жизнь стала маяком для тебя. Покажи, как его поступки, ценности и традиции повлияли на твой характер и выбор. Включи документы (письма, фото, дневники) и размышления о том, как ты продолжишь его дело. <br /><br /><strong>Акцент:</strong>Связь поколений, личный пример, диалог с родителями при создании работы.`;
        }break;
        case 'Исторический герой или современник: След в вечности':{
            nomination_text = `<strong>Формат</strong>: Исследование-эссе (до 7000 знаков).<br /><br /> Выбери героя прошлого (полководца, учёного, святого) или современника (врача, волонтёра, учителя). Раскрой, как их конкретные поступки меняют мир сегодня. Используй архивы, интервью, цитаты. <br /><br /><strong>Акцент:</strong>Анализ: «Что бы герой сделал на моём месте?». Связь подвига с твоими решениями.`;
        }break;
        case 'Герою будущего: Письмо через годы':{
            nomination_text = `<strong>Формат</strong>: Обращение-манифест (до 5000 знаков).<br /><br /> Опиши идеального героя, который нужен миру завтра. Это может быть письмо избраннику(це), детям, потомкам или самому себе через 50 лет. Какие ценности он защищает? Как избегает ошибок прошлого? <br /><br /><strong>Акцент:</strong>Традиции vs инновации. Роль семьи, веры, технологий.`
        }break;
        case 'Письмо на фронт: Спасибо за небо над головой':{
            nomination_text = `<strong>Формат</strong>: Письмо-благодарность (до 5000 знаков).<br /><br /> Напиши защитнику Отечества (из прошлого или настоящего). Расскажи, как его мужество вдохновляет тебя в учебе, дружбе, борьбе с трудностями. <br /><br /><strong>Акцент:</strong> Конкретные примеры: «Я тоже защищаю свой «фронт» — помогаю ближним, учусь, творю».`;
        }break;
        case 'Поэтические строки о герое: Ритм души':{
            nomination_text = `<strong>Формат</strong>: Стихотворение (16–32 строки).<br /><br /> Передай в рифмах внутренний свет героя — его мечты, страхи, победы. Пусть каждая строчка дышит любовью к людям, Родине, жизни. <br /><br /><strong>Акцент:</strong> Образы, эмоциональный резонанс, метафоры вместо клише. Пример: «Его доброта — как река, что точит камень равнодушия».`;
        }break;
        default: 
            nomination_text = `Выберите одну из предложенных номинаций!`;
            break;
    }

    second_col.innerHTML = `
    <h4 class='text-center'>${nomination}</h4>
    <p class='text-center'>
        ${nomination_text}
    </p>`;


});

document.getElementById('update_district').addEventListener("change", (event) => {

    const current_district = event.target.value;

    const rowElement = document.getElementById('update_district_row');

    let second_col = document.getElementById('update_district_second_col');
    if(!second_col){
        
        const newColElement = document.createElement('div');
        newColElement.classList.add('col');
        
        const newMb3Element = document.createElement('div');
        newMb3Element.classList.add('mb-3');
        newMb3Element.setAttribute('id', 'update_district_second_col');

        newColElement.appendChild(newMb3Element);
        
        rowElement.appendChild(newColElement);

        second_col = newMb3Element;
    }

    second_col.innerHTML = `
        <div class="spinner-border" role="status">
            <span class="visually-hidden">Loading...</span>
        </div>
    `;

    // to enable cookie with session id
    fetch(window.location.origin + '/json/organizations', {
        credentials: "same-origin",
        method: "POST",
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ district: current_district}),
      }).then((response) => response.json())
        .then((data) => {

            let select_organizations = `
                                    <form method="post" enctype="multipart/form-data" action="/accounts/participant/account/update/organization_id">
                                        <label for="update_organization_id">Ваша школа:</label><br />
                                        <select
                                            class="form-select form-select-lg"
                                            name="organization_id"
                                            id="update_organization_id"
                                            required
                                        >`

            for (const fetchedOrganization of data) {

                // id, organization_name, district, settlement
                // fetchedOrganization

                let option = `<option value='${fetchedOrganization.id}'>${fetchedOrganization.settlement}/${fetchedOrganization.organization_name}</option>`;

                select_organizations += option;
            }

            select_organizations += `</select>
                                    <button type="submit" class="btn btn-primary">Изменить школу(Если вы ошиблись при выборе школы ранее)</button>
                                    </form>`;

            second_col.innerHTML = select_organizations;

    }).catch((err)=>{

        second_col.innerHTML = `
        <div class="bg-danger text-white">
            <h5>Ошибка!</h5>
        </div>`;
      });

});