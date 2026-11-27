function initializeContactMe(){
    var linkHolder = document.getElementById('contactMeLinksHolder');
    linkHolder.innerHTML = "";
    for(var contact in contactMeLinks){
        var row = document.createElement('div');
        row.classList = "row contactLinkRow g-0";
        var a = document.createElement('a');
        a.href = contactMeLinks[contact];
        a.innerText = contact;
        if(contactMeImageLinks[contact] != undefined){
            var img = document.createElement('img');
            img.classList = "contactMeLinkImageLeft";
            img.src = contactMeImageLinks[contact];
            row.appendChild(img);
            var img2 = document.createElement('img');
            img2.classList = "contactMeLinkImageRight";
            img2.src = contactMeImageLinks[contact];
            row.appendChild(img2);
        }
        row.appendChild(a);
        linkHolder.appendChild(row);
    }
}

var contactMeLinks = {
    "Parrot6.com": "https://Parrot6.com",
    "Buy Paintings!": "https://parrot6.com/shop",
    "New Paintings on Reddit!": "https://www.reddit.com/user/killerparrot6/submitted/",
    "Parrot6 on Instagram": "https://www.instagram.com/parrot6pours/",
    "Parrot6 on Venmo": "https://account.venmo.com/u/parrot6",
    "killerparrot6@gmail.com": "mailto:killerparrot6@gmail.com"
}
var contactMeImageLinks = {
    "Parrot6.com": "parrot.ico",
    "New Paintings on Reddit!": "assets/Icons/reddit.png",
    "Parrot6 on Instagram": "assets/Icons/instagram.png",
    "Parrot6 on Venmo": "assets/Icons/venmo.png",
    "killerparrot6@gmail.com": "assets/Icons/gmail.png",
    "Buy Paintings!": "assets/Icons/paint.png"
}