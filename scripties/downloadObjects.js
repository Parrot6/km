function serialize(instance) {
    // WE STILL NEED TITAN STATE FOR AI
    var fileName = '';
    fileName = instance[0][0].Deck[0].Name;
    for(var i = 0; i < instance.length; i++){
        for(var row = 0; row < instance[i].length; row++){
          instance[i][row].Card1 = instance[i][row].Deck[0].Name;
          instance[i][row].Card2 = instance[i][row].Deck[1].Name;
          instance[i][row].Card3 = instance[i][row].Deck[2].Name;
          instance[i][row].Card1Level = instance[i][row].Deck[0].Level;
          instance[i][row].Card2Level = instance[i][row].Deck[1].Level;
          instance[i][row].Card3Level = instance[i][row].Deck[2].Level;
          instance[i][row].Deck = null;
          }
    };
    var str = JSON.stringify(instance);
    // save str or whatever
    const items = instance;
    const replacer = (key, value) => value === null ? '' : value // specify how you want to handle null values here
    const header = Object.keys(items[0][0]).filter(item => {return !(item == 'Deck' || item == 'SlotImages' || item == 'HitsToPart')})
      var csv = '';
      csv += header.join(',') + '\r\n';
      
      for(var i = 0; i < instance.length; i++){
          for(var row = 0; row < instance[i].length; row++){
            var colVals = [];
            for(var col = 0; col < header.length; col++){
                var result = JSON.stringify(instance[i][row][header[col]]);
                instance[i][row][header[col]] == undefined ? colVals.push("undefined") : colVals.push(result.toString().replaceAll(',','-').replaceAll('"', '').replaceAll(' ', ''));
            }
            csv += colVals.join(',') + '\r\n';
            }
      };
      download(csv, fileName);
}

/* You can use JSON.stringify, but be aware that it only serialize properties, not methods. So to unserialize an 
object, just create a dummy instance and use Object.assign to update the properties using the retrieved object:*/
function unserialize(str, theClass) {
    var instance = new theClass(); // NOTE: if your constructor checks for unpassed arguments, then just pass dummy ones to prevent throwing an error
    var serializedObject = JSON.parse(str);
    Object.assign(instance, serializedObject);
    return instance;
}

function download(fileContent, filename){
    var bb = new Blob([fileContent ], { type: 'text/plain' });
    var a = document.createElement('a');
    a.download = filename + '.csv';
    a.href = window.URL.createObjectURL(bb);
    a.click();
    a.remove();
}