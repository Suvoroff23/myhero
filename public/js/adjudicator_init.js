document.getElementById('init_expert_check').addEventListener('change', (event)=>{

    if(event.target.checked){

        document.getElementById('init_district').required = true;
        document.getElementById("init_expert_info").setAttribute('class', 'mb-3');

        const org_id_el = document.getElementById('init_organization_id');
        
        if(org_id_el){
            org_id_el.required = true;
        }

    } else{
        
        document.getElementById('init_district').required = false;
        document.getElementById("init_expert_info").setAttribute('class', 'mb-3 d-none');
        
        const org_id_el = document.getElementById('init_organization_id');
        
        if(org_id_el){
            org_id_el.required = false;
        }

    }

});

document.getElementById('init_district').addEventListener("change", (event) => {

    const current_district = event.target.value;

    const appendElement = document.getElementById('init_org_id');

    let second_col = document.getElementById('init_district_second_col');
    if(!second_col){
        
        const newColElement = document.createElement('div');
        
        const newMb3Element = document.createElement('div');
        newMb3Element.setAttribute('id', 'init_district_second_col');
        newMb3Element.setAttribute('class', 'text-center');

        newColElement.appendChild(newMb3Element);
        
        appendElement.appendChild(newColElement);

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

            if(data.length == 0){
                second_col.innerHTML = `
                <div class="bg-danger text-white">
                    <h5>Не найдено ни одной зарегистрированной образовательной организации в этом районе/округе!</h5>
                </div>`;
                return;
            }

            let select_organizations = `
            <label for="init_organization_id">Ваша школа:</label><br />                           
                                        <select
                                            class="form-select form-select-lg"
                                            name="organization_id"
                                            id="init_organization_id"
                                            required
                                        >`

            for (const fetchedOrganization of data) {

                // id, organization_name, district, settlement
                // fetchedOrganization

                let option = `<option value='${fetchedOrganization.id}'>${fetchedOrganization.settlement}/${fetchedOrganization.organization_name}</option>`;

                select_organizations += option;
            }

            select_organizations += `</select>`;

            second_col.innerHTML = select_organizations;

    }).catch((err)=>{

        second_col.innerHTML = `
        <div class="bg-danger text-white">
            <h5>Ошибка!</h5>
        </div>`;
      });

});
