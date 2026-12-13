function sendSimResult(WebhookUrl = "https://discordapp.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN", optionalMessage = "") {
    var embed1 = {
        "image": {
            "url": (new URL(Champions['Arga'].Url, location.href).href)
        }
    };
    var embed2 = {
        "image": {
            "url": (new URL(Champions['Arga'].Url, location.href).href)
        }
    };
    var embed3 = {
        "image": {
            "url": (new URL(Champions['Arga'].Url, location.href).href)
        }
    };
    var embed4 = {
        "image": {
            "url": (new URL(Champions['Arga'].Url, location.href).href)
        }
    };
    var embed5 = {
        "image": {
            "url": (new URL(Champions['Arga'].Url, location.href).href)
        }
    };
    var embed6 = {
        "image": {
            "url": (new URL(Champions['Arga'].Url, location.href).href)
        }
    };
    var embed7 = {
        "image": {
            "url": (new URL(Champions['Arga'].Url, location.href).href)
        }
    };
    var embed8 = {
        "image": {
            "url": (new URL(Champions['Arga'].Url, location.href).href)
        }
    };
    var embed9 = {
        "image": {
            "url": (new URL(Champions['Arga'].Url, location.href).href)
        }
    };

    // var embed = new Discord.RichEmbed()
    var text = `${optionalMessage}`
    var params = {
        author: {
            "name": "Parrot6 App",
            "url": "https://www.parrot6.com/Images/Icons/parrot.png",
            "icon_url": "https://www.parrot6.com/km"
        },
        username: "Parrot6",
        avatar_url: "",
        embeds: [embed1, embed2, embed3, embed4, embed5, embed6, embed7, embed8, embed9],
        /* fields:
        {
            "name": "Current Titan",
            "value": "Lojak",
            "inline": true
        } */
        // {

        //   "author": {
        //     "name": "Clan Lobby",
        //     "url": "https://www.parrot6.com/Images/Icons/parrot.png",
        //     "icon_url": "https://www.parrot6.com/Images/Icons/parrot.png"
        //   },
        //   "title": "Simulation Result",
        //   "url": "https://parrot6.com/raids:z48ez",
        //   "fields": [
        //     {
        //       "name": "Current Titan",
        //       "value": "Lojak",
        //       "inline": true
        //     },
        //     {
        //       "name": "Zone",
        //       "value": "M-22",
        //       "inline": true
        //     },
        //     {
        //       "name": "Strategy: Head",
        //       "value": "Highest Damage 21,100,000 - Lowest Damage 18,800,000"
        //     }
        //   ],
        //   "image": {
        //         "url": "https://vignette.wikia.nocookie.net/tap-titans-2/images/9/92/Psychic_Shackles.png/revision/latest/scale-to-width-down/120?cb=20200222165348"
        //     },
        //     "image": {
        //         "url": "https://vignette.wikia.nocookie.net/tap-titans-2/images/0/00/Cosmic_Haymaker.png/revision/latest/scale-to-width-down/120?cb=20211118033620"
        //     },
        //     "image": {
        //         "url": "https://vignette.wikia.nocookie.net/tap-titans-2/images/a/a1/Fragmentize.png/revision/latest/scale-to-width-down/120?cb=20190506235443"
        //       },
        //   "footer": {
        //     "text": "Woah! So cool! :smirk:",
        //     "icon_url": "https://www.parrot6.com/Images/Icons/parrot.png"
        //   }
        // }
        content: text
    }
    var params = {
        embeds: [embed1, embed2, embed3, embed4, embed5, embed6, embed7, embed8, embed9]
    }
    WebhookUrl = "https://discordapp.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN";
    const request = new XMLHttpRequest();
    request.open("POST", WebhookUrl);
    // replace the url in the "open" method with yours
    request.setRequestHeader('Content-type', 'application/json');
    request.send(JSON.stringify(params));
}
async function sendArmyConfigurationImageToDiscord(imageUrl, WebhookUrl = "https://discordapp.com/api/webhooks/YOUR_WEBHOOK_ID/YOUR_WEBHOOK_TOKEN", optionalMessage = "", optionalTitle = "") {
    var embed1 = {
        "image": {
            "url": imageUrl
        },
        "description": optionalMessage,
        "title": optionalTitle,
        "footer": {
            "text": "Share yours @ Parrot6.com/km/#" + window.location.href.split("#")[1],
            "icon_url": "https://www.parrot6.com/Images/Icons/parrot.png"
        }
    };
    var params = {
        embeds: [embed1]
    }
    const request = new XMLHttpRequest();
    request.open("POST", WebhookUrl);
    // replace the url in the "open" method with yours
    request.setRequestHeader('Content-type', 'application/json');
    request.onreadystatechange = function () {
        if (request.readyState === 4) {
            if (request.status === 200 || request.status === 204 ) {
                alert("Shared Succesfully!");
            } else {
                alert("Share to discord failed.\nDouble check that your webhook url is correct.")
            }
        }
    }
    request.send(JSON.stringify(params));
}
function trySharesim(num = 0) {
    if (clanCurrentRaid.WebhookUrl == null || clanCurrentRaid.WebhookUrl.trim() == "") {
        alert('No webhook exists... On Discord > Server Properties > Integrations > Webhooks > Create WebHook > Then Update It Here After Loading In Clan!');
        return;
    }
    this.sendSimResult(lastSimResults[num], clanCurrentRaid.WebhookUrl);
}