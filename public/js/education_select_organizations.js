document.getElementById('search_district').addEventListener("change", (event) => {

    const current_district = event.target.value;

    let search_organization_div = document.getElementById('search_organization_div');

    search_organization_div.innerHTML = `
        <div class="spinner-border" role="status">
            <span class="visually-hidden">Загрузка...</span>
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
            <label for="select_organization_id">Ваша школа:</label><br />                           
                                        <select
                                            class="form-select form-select-lg"
                                            name="organization_id"
                                            id="select_organization_id"
                                            required
                                        >`

            for (const fetchedOrganization of data) {

                // id, organization_name, district, settlement
                // fetchedOrganization

                let option = `<option value='${fetchedOrganization.id}'>${fetchedOrganization.settlement}/${fetchedOrganization.organization_name}</option>`;

                select_organizations += option;
            }

            select_organizations += `</select>`;

            search_organization_div.innerHTML = select_organizations;

    }).catch((err)=>{

        search_organization_div.innerHTML = `
        <div class="bg-danger text-white">
            <h5>Ошибка!</h5>
        </div>`;
      });

});