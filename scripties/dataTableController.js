//Trait Table Tab
function populateDatatable(){
    for(var key in TraitList){
        addTraitToDatatable(document.getElementById('traitTableBody'), TraitList[key]);
    } 
}

function addTraitToDatatable(tableBody, trait){
    var row = document.createElement('tr');
    var name = document.createElement('td');
    name.appendChild(document.createTextNode(trait.Name));
    var image = document.createElement('td');
    var img = document.createElement('img');
    img.src = trait.ImageUrl
    image.appendChild(img);
    var cat = document.createElement('td');
    cat.appendChild(document.createTextNode(trait.Catagory));

    var norm = document.createElement('td');
    norm.style.backgroundColor = "lightgray";
    norm.appendChild(document.createTextNode(trait.TraitAbilityList));
    var imp = document.createElement('td');
    imp.style.backgroundColor = "lightgreen";
    imp.appendChild(document.createTextNode(trait.TraitAbilityList[1]));
    var exc = document.createElement('td');
    exc.style.backgroundColor = "lightblue";
    exc.appendChild(document.createTextNode(trait.TraitAbilityList[2]));
    var leg = document.createElement('td');
    leg.style.backgroundColor = "#8467D7";
    leg.appendChild(document.createTextNode(trait.TraitAbilityList[3]));


    row.appendChild(image);
    row.appendChild(name);
    row.appendChild(cat);
    row.appendChild(norm);
    row.appendChild(imp);
    row.appendChild(exc);
    row.appendChild(leg);

    tableBody.appendChild(row);
}