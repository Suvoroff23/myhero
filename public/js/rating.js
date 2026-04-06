document.querySelectorAll('.star-rating:not(.readonly) label').forEach(star => {
    star.addEventListener('click', function() {
        this.style.transform = 'scale(1.2)';
        setTimeout(() => {
            this.style.transform = 'scale(1)';
        }, 200);
    });
});

let radios = document.querySelectorAll("input[name=\"rating\"]");

// Use Array.forEach to add an event listener to each radio element.
radios.forEach(function(radio) {
  radio.addEventListener('change', function() {
    let valueName = document.querySelector('input[name="rating"]:checked').value;
    document.getElementById('rating_value').innerHTML = valueName;
  })
});

let init_rating_value = document.getElementById('rating_value').innerHTML;

if(init_rating_value != '0'){

    document.getElementById(`star${init_rating_value}`).click();

}